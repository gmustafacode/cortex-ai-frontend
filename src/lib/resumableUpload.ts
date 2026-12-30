import api, { API_URL } from './api'

export interface UploadProgress {
    uploadedBytes: number
    totalBytes: number
    percent: number
    phase: 'preparing' | 'uploading' | 'resuming' | 'finalizing' | 'completed'
}

export interface DirectUploadResult {
    url: string
    publicId: string
    resourceType: 'image' | 'video' | 'raw'
    bytes: number
    sessionId?: string
}

export interface ResumableVideoResult {
    sessionId: string
    externalId: string | null
    url: string | null
    duplicateFound?: boolean
    thumbnailSet?: boolean
    thumbnailError?: string
    playlistAdded?: boolean
    playlistError?: string
}

const RESUME_KEY_PREFIX = 'cortex_upload_session_'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Generates a fast deterministic fingerprint for deduplication & resumable state lookup
 * without reading gigabytes into memory.
 */
export async function computeFileFingerprint(file: File): Promise<string> {
    const sampleSize = 64 * 1024
    const head = await file.slice(0, Math.min(sampleSize, file.size)).arrayBuffer()
    const tailStart = Math.max(0, file.size - sampleSize)
    const tail = await file.slice(tailStart, file.size).arrayBuffer()
    const meta = new TextEncoder().encode(`${file.name}|${file.size}|${file.lastModified}|${file.type}|`)

    const combined = new Uint8Array(meta.byteLength + head.byteLength + tail.byteLength)
    combined.set(meta, 0)
    combined.set(new Uint8Array(head), meta.byteLength)
    combined.set(new Uint8Array(tail), meta.byteLength + head.byteLength)

    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const hashBuf = await crypto.subtle.digest('SHA-256', combined)
        return Array.from(new Uint8Array(hashBuf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('')
    }
    return `${file.name}:${file.size}:${file.lastModified}`
}

function getSavedSessionId(platform: string, fingerprint: string): string | null {
    try {
        return localStorage.getItem(`${RESUME_KEY_PREFIX}${platform}_${fingerprint}`)
    } catch {
        return null
    }
}

function saveSessionId(platform: string, fingerprint: string, sessionId: string) {
    try {
        localStorage.setItem(`${RESUME_KEY_PREFIX}${platform}_${fingerprint}`, sessionId)
    } catch {
        // ignore storage quota errors
    }
}

function clearSessionId(platform: string, fingerprint: string) {
    try {
        localStorage.removeItem(`${RESUME_KEY_PREFIX}${platform}_${fingerprint}`)
    } catch {
        // ignore
    }
}

/**
 * Direct browser-to-Cloudinary signed upload. Bypasses backend/Vercel 4.5 MB request body limit
 * while reporting real XHR byte progress and retrying transient network failures with backoff.
 */
export async function uploadMediaDirectToCloudinary(
    file: File,
    options: {
        onProgress?: (p: UploadProgress) => void
        signal?: AbortSignal
        maxRetries?: number
    } = {}
): Promise<DirectUploadResult> {
    const resourceType: 'image' | 'video' | 'raw' = file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('image/')
            ? 'image'
            : 'raw'

    options.onProgress?.({ uploadedBytes: 0, totalBytes: file.size, percent: 0, phase: 'preparing' })

    const signRes = await api.post('/uploads/cloudinary/sign', { resourceType })
    const { apiKey, timestamp, signature, folder, uploadUrl } = signRes.data || {}
    if (!uploadUrl || !signature) {
        throw new Error('Could not initialize direct media upload signature.')
    }

    const maxRetries = options.maxRetries ?? 3
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const result = await new Promise<DirectUploadResult>((resolve, reject) => {
                const xhr = new XMLHttpRequest()
                const formData = new FormData()
                formData.append('file', file)
                formData.append('api_key', apiKey)
                formData.append('timestamp', String(timestamp))
                formData.append('signature', signature)
                formData.append('folder', folder)

                if (options.signal) {
                    const onAbort = () => xhr.abort()
                    if (options.signal.aborted) {
                        reject(new Error('Upload cancelled by user.'))
                        return
                    }
                    options.signal.addEventListener('abort', onAbort, { once: true })
                    xhr.addEventListener('loadend', () => options.signal?.removeEventListener('abort', onAbort), { once: true })
                }

                xhr.upload.onprogress = (ev) => {
                    if (ev.lengthComputable) {
                        const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100))
                        options.onProgress?.({
                            uploadedBytes: ev.loaded,
                            totalBytes: ev.total,
                            percent: pct,
                            phase: 'uploading',
                        })
                    }
                }

                xhr.onload = () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        try {
                            const data = JSON.parse(xhr.responseText)
                            resolve({
                                url: data.secure_url,
                                publicId: data.public_id,
                                resourceType: data.resource_type || resourceType,
                                bytes: data.bytes || file.size,
                            })
                        } catch {
                            reject(new Error('Invalid response received from media storage.'))
                        }
                    } else {
                        let msg = `Media storage upload failed (${xhr.status})`
                        try {
                            const errJson = JSON.parse(xhr.responseText)
                            if (errJson?.error?.message) msg = errJson.error.message
                        } catch {
                            // keep default message
                        }
                        reject(new Error(msg))
                    }
                }
                xhr.onerror = () => reject(new Error('Network error while uploading media. Check your connection and try again.'))
                xhr.onabort = () => reject(new Error('Upload cancelled by user.'))
                xhr.open('POST', uploadUrl, true)
                xhr.send(formData)
            })

            options.onProgress?.({ uploadedBytes: file.size, totalBytes: file.size, percent: 100, phase: 'completed' })
            return result
        } catch (err: any) {
            lastError = err
            if (options.signal?.aborted || /cancelled/i.test(err?.message || '')) throw err
            if (attempt < maxRetries) {
                await wait(1000 * Math.pow(2, attempt - 1))
            }
        }
    }

    throw lastError || new Error('Direct media upload failed after retries.')
}

/**
 * Chunked resumable video upload for YouTube (and TikTok FILE_UPLOAD).
 * Sends 2 MB chunks (exact multiple of 256 KB, safely under Vercel's 4.5 MB payload cap),
 * persists sessionId locally for resume across network interruptions/reloads,
 * and retries transient chunk failures with exponential backoff + server offset probe.
 */
export async function uploadVideoResumable(
    file: File,
    platform: 'youtube' | 'tiktok',
    metadata: Record<string, any>,
    options: {
        onProgress?: (p: UploadProgress) => void
        signal?: AbortSignal
        forceNew?: boolean
    } = {}
): Promise<ResumableVideoResult> {
    options.onProgress?.({ uploadedBytes: 0, totalBytes: file.size, percent: 0, phase: 'preparing' })

    const fingerprint = await computeFileFingerprint(file)
    const token = localStorage.getItem('token') || ''
    let sessionId = !options.forceNew ? getSavedSessionId(platform, fingerprint) : null
    let uploadedBytes = 0
    let chunkSize = platform === 'youtube' ? 2 * 1024 * 1024 : 5 * 1024 * 1024

    // Attempt to resume existing session by querying real provider offset
    if (sessionId) {
        try {
            const probeRes = await api.get(`/uploads/sessions/${sessionId}`)
            const st = probeRes.data
            if (st.status === 'completed' && st.externalId) {
                clearSessionId(platform, fingerprint)
                options.onProgress?.({ uploadedBytes: file.size, totalBytes: file.size, percent: 100, phase: 'completed' })
                return {
                    sessionId,
                    externalId: st.externalId,
                    url: st.assetUrl || null,
                    duplicateFound: true,
                }
            }
            if (st.status === 'uploading') {
                uploadedBytes = Number(st.uploadedBytes || 0)
                chunkSize = Number(st.chunkSize || chunkSize)
                options.onProgress?.({
                    uploadedBytes,
                    totalBytes: file.size,
                    percent: Math.round((uploadedBytes / file.size) * 100),
                    phase: 'resuming',
                })
            } else {
                sessionId = null
            }
        } catch {
            sessionId = null
        }
    }

    if (!sessionId) {
        const initRes = await api.post('/uploads/sessions', {
            platform,
            fileName: file.name,
            mimeType: file.type || 'video/mp4',
            totalBytes: file.size,
            fingerprint,
            forceNew: options.forceNew,
            metadata,
        })
        const data = initRes.data
        sessionId = data.sessionId
        uploadedBytes = Number(data.uploadedBytes || 0)
        chunkSize = Number(data.chunkSize || chunkSize)
        if (data.status === 'completed' && data.externalId) {
            options.onProgress?.({ uploadedBytes: file.size, totalBytes: file.size, percent: 100, phase: 'completed' })
            return {
                sessionId: sessionId!,
                externalId: data.externalId,
                url: data.resultUrl || data.assetUrl || null,
                duplicateFound: Boolean(data.duplicateFound),
            }
        }
        saveSessionId(platform, fingerprint, sessionId!)
    }

    const totalBytes = file.size
    let finalResult: ResumableVideoResult = {
        sessionId: sessionId!,
        externalId: null,
        url: null,
    }

    while (uploadedBytes < totalBytes) {
        if (options.signal?.aborted) {
            throw new Error('Upload paused/cancelled. You can resume this upload without restarting.')
        }

        const end = Math.min(totalBytes - 1, uploadedBytes + chunkSize - 1)
        const slice = file.slice(uploadedBytes, end + 1)
        let chunkSucceeded = false
        let attempt = 0
        const maxRetries = 4

        while (!chunkSucceeded) {
            try {
                const resp = await fetch(`${API_URL}/uploads/sessions/${sessionId}/chunk`, {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/octet-stream',
                        'Content-Range': `bytes ${uploadedBytes}-${end}/${totalBytes}`,
                    },
                    body: slice,
                    signal: options.signal,
                })

                const payload = await resp.json().catch(() => ({}))
                if (!resp.ok || payload?.success === false) {
                    const err: any = new Error(payload?.message || `Chunk upload failed (HTTP ${resp.status})`)
                    err.status = resp.status
                    throw err
                }

                uploadedBytes = Number(payload.uploadedBytes ?? end + 1)
                const pct = Math.min(99, Math.round((uploadedBytes / totalBytes) * 100))
                options.onProgress?.({
                    uploadedBytes,
                    totalBytes,
                    percent: payload.completed ? 100 : pct,
                    phase: payload.completed ? 'completed' : 'uploading',
                })

                if (payload.completed) {
                    clearSessionId(platform, fingerprint)
                    finalResult = {
                        sessionId: sessionId!,
                        externalId: payload.externalId || null,
                        url: payload.url || null,
                        thumbnailSet: payload.thumbnailSet,
                        thumbnailError: payload.thumbnailError,
                        playlistAdded: payload.playlistAdded,
                        playlistError: payload.playlistError,
                    }
                    return finalResult
                }
                chunkSucceeded = true
            } catch (err: any) {
                if (options.signal?.aborted) {
                    throw new Error('Upload paused/cancelled. Click Upload again to resume from where it stopped.')
                }
                attempt += 1
                const status = err?.status
                const nonRetryable = status === 400 || status === 401 || status === 403 || status === 404 || status === 410
                if (nonRetryable || attempt > maxRetries) {
                    if (status === 410) clearSessionId(platform, fingerprint)
                    throw err
                }
                await wait(Math.min(12_000, 1000 * Math.pow(2, attempt - 1)))
                // Re-sync byte offset from backend before retrying chunk
                try {
                    const probe = await api.get(`/uploads/sessions/${sessionId}`)
                    if (probe.data?.status === 'completed' && probe.data?.externalId) {
                        clearSessionId(platform, fingerprint)
                        return {
                            sessionId: sessionId!,
                            externalId: probe.data.externalId,
                            url: probe.data.assetUrl || null,
                        }
                    }
                    if (Number(probe.data?.uploadedBytes || 0) > uploadedBytes) {
                        uploadedBytes = Number(probe.data.uploadedBytes)
                        chunkSucceeded = true
                    }
                } catch {
                    // continue retry loop
                }
            }
        }
    }

    clearSessionId(platform, fingerprint)
    return finalResult
}
