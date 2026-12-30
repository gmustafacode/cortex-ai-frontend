import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Loader2,
  Sparkles,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  Upload,
  X,
  FileUp,
  Video,
  Image as ImageIcon,
  FileText,
  Link as LinkIcon,
  Layers,
  Globe,
  Search,
  Copy,
  PauseCircle,
  FileSignature,
  Tag,
  Plus,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import PlatformIcon from '@/components/PlatformIcon'
import ComposerPlatformPreview from '@/components/ComposerPlatformPreview'
import ComposerSeoPanel from '@/components/ComposerSeoPanel'
import {
  CORE_COMPOSER_PLATFORMS,
  TIKTOK_PRIVACY_OPTIONS,
  YOUTUBE_CATEGORIES,
  formatBytes,
  getPlatformLabel,
  getPlatformMeta,
  normalizePlatformId,
} from '@/lib/platforms'
import {
  detectBrowserTimeZone,
  formatInTimeZone,
  formatTimeZoneOptionLabel,
  getStoredPreferredTimeZone,
  getSupportedTimeZones,
  getUtcOffsetLabel,
  isValidTimeZone,
  setStoredPreferredTimeZone,
  zonedLocalToUtcIso,
} from '@/lib/timezone'
import { uploadMediaDirectToCloudinary, uploadVideoResumable, type UploadProgress } from '@/lib/resumableUpload'

interface Account {
  _id: string
  platform: string
  platformUsername: string
  name?: string
  picture?: string
}

interface FacebookPage {
  id: string
  name: string
  category?: string
}

interface YouTubePlaylist {
  id: string
  title: string
  itemCount: number
}

interface ContentSet {
  _id: string
  name: string
  content: string
}

interface SignatureItem {
  _id: string
  name: string
  content: string
}

interface TagItem {
  _id: string
  name: string
}

interface LibraryAsset {
  _id: string
  url: string
  title?: string
  resourceType: string
}

interface MediaItem {
  id: string
  file?: File
  url: string
  remoteUrl?: string
  kind: 'image' | 'video' | 'document'
  name: string
  size?: number
}

interface PlatformDraft {
  format: string
  text: string
  title: string
  description: string
  hashtags: string
  tags: string
  linkUrl: string
  targetId: string
  socialAccountId: string
  privacyStatus: string
  categoryId: string
  playlistId: string
  selfDeclaredMadeForKids: boolean
  shareToFeed: boolean
  coverUrl: string
  coverFile: File | null
  coverPreview: string | null
  coverTimestampMs: number
  disableComment: boolean
  disableDuet: boolean
  disableStitch: boolean
  media: MediaItem[]
}

interface PlatformResult {
  platform: string
  status: 'published' | 'scheduled' | 'queued' | 'draft' | 'failed'
  message: string
  url?: string | null
  id?: string | null
}

function createEmptyDraft(platform: string): PlatformDraft {
  const plt = normalizePlatformId(platform)
  const defaultFormat =
    plt === 'youtube' ? 'video'
      : plt === 'instagram' ? 'image'
        : plt === 'tiktok' ? 'video'
          : 'text'
  return {
    format: defaultFormat,
    text: '',
    title: '',
    description: '',
    hashtags: '',
    tags: '',
    linkUrl: '',
    targetId: '',
    socialAccountId: '',
    privacyStatus: plt === 'tiktok' ? 'PUBLIC_TO_EVERYONE' : 'public',
    categoryId: '22',
    playlistId: '',
    selfDeclaredMadeForKids: false,
    shareToFeed: true,
    coverUrl: '',
    coverFile: null,
    coverPreview: null,
    coverTimestampMs: 0,
    disableComment: false,
    disableDuet: false,
    disableStitch: false,
    media: [],
  }
}

function mergeWithHashtags(body: string, hashtags: string): string {
  const cleanBody = (body || '').trim()
  const cleanTags = (hashtags || '').trim()
  if (!cleanTags) return cleanBody
  if (cleanBody.toLowerCase().includes(cleanTags.toLowerCase())) return cleanBody
  return cleanBody ? `${cleanBody}\n\n${cleanTags}` : cleanTags
}

function formatLabel(fmt: string): { label: string; icon: React.ElementType } {
  switch (fmt) {
    case 'image': return { label: 'Image', icon: ImageIcon }
    case 'video': return { label: 'Video', icon: Video }
    case 'short': return { label: 'Short', icon: Video }
    case 'reel': return { label: 'Reel', icon: Video }
    case 'carousel': return { label: 'Carousel', icon: Layers }
    case 'article': return { label: 'Link / Article', icon: LinkIcon }
    case 'document': return { label: 'Document (PDF)', icon: FileUp }
    default: return { label: 'Text', icon: FileText }
  }
}

function validateDraft(platform: string, draft: PlatformDraft): string[] {
  const meta = getPlatformMeta(platform)
  const errs: string[] = []
  const bodyText = platform === 'youtube' ? (draft.description || draft.text) : draft.text
  const merged = mergeWithHashtags(bodyText, draft.hashtags)

  if (merged.length > meta.maxTextChars) {
    errs.push(`${meta.label} text exceeds ${meta.maxTextChars.toLocaleString()} characters (${merged.length.toLocaleString()}).`)
  }
  if (meta.maxTitleChars && draft.title.length > meta.maxTitleChars) {
    errs.push(`${meta.label} title exceeds ${meta.maxTitleChars} characters (${draft.title.length}).`)
  }
  if (platform === 'youtube') {
    if (!draft.title.trim() && !draft.text.trim()) errs.push('YouTube requires a video title.')
    if (draft.media.filter((m) => m.kind === 'video').length === 0) errs.push('YouTube requires a video file or video URL.')
    if (draft.coverFile && draft.coverFile.size > 2 * 1024 * 1024) errs.push('YouTube thumbnail must be 2 MB or smaller.')
  } else if (platform === 'instagram') {
    if (draft.media.length === 0) errs.push('Instagram requires at least one image or video.')
    if (draft.format === 'carousel' && (draft.media.length < 2 || draft.media.length > 10)) {
      errs.push('Instagram Carousel requires between 2 and 10 images/videos.')
    }
    if ((draft.format === 'reel' || draft.format === 'video') && !draft.media.some((m) => m.kind === 'video')) {
      errs.push(`Instagram ${draft.format === 'reel' ? 'Reel' : 'Video'} requires a video file or video URL.`)
    }
  } else if (platform === 'tiktok') {
    if (draft.media.length === 0) errs.push('TikTok requires a video or image.')
    if (draft.format === 'video' && !draft.media.some((m) => m.kind === 'video')) {
      errs.push('TikTok video format requires a video file or URL.')
    }
  } else if (platform === 'linkedin' && draft.format === 'document') {
    if (!draft.media.some((m) => m.kind === 'document')) errs.push('LinkedIn Document post requires a PDF file or document URL.')
  } else if (draft.format === 'article' && !draft.linkUrl.trim()) {
    errs.push(`${meta.label} link/article post requires a valid URL.`)
  } else if (!merged.trim() && draft.media.length === 0 && !draft.linkUrl.trim()) {
    errs.push(`${meta.label} post requires text, media, or a link.`)
  }

  // Soft size validation against catalog cap
  for (const m of draft.media) {
    if (m.size && meta.maxMediaBytes && m.size > meta.maxMediaBytes) {
      errs.push(`"${m.name}" (${formatBytes(m.size)}) exceeds ${meta.label}'s limit (${formatBytes(meta.maxMediaBytes)}).`)
    }
    if (m.kind === 'image' && m.size && meta.maxImageBytes && m.size > meta.maxImageBytes) {
      errs.push(`Image "${m.name}" (${formatBytes(m.size)}) exceeds ${meta.label}'s image limit (${formatBytes(meta.maxImageBytes)}).`)
    }
  }

  return errs
}

export default function Composer() {
  const [searchParams] = useSearchParams()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [facebookPages, setFacebookPages] = useState<FacebookPage[]>([])
  const [youtubePlaylists, setYoutubePlaylists] = useState<YouTubePlaylist[]>([])

  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [activePlatform, setActivePlatform] = useState<string>('facebook')
  const [drafts, setDrafts] = useState<Record<string, PlatformDraft>>(() => {
    const initial: Record<string, PlatformDraft> = {}
    for (const p of CORE_COMPOSER_PLATFORMS) initial[p] = createEmptyDraft(p)
    return initial
  })

  // Shared helpers (sets, signatures, tags, library)
  const [sets, setSets] = useState<ContentSet[]>([])
  const [signatures, setSignatures] = useState<SignatureItem[]>([])
  const [allTags, setAllTags] = useState<TagItem[]>([])
  const [selectedCampaignTags, setSelectedCampaignTags] = useState<string[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[]>([])

  // Media URL input & modal
  const [externalMediaUrl, setExternalMediaUrl] = useState('')
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [activeMediaTab, setActiveMediaTab] = useState<'library' | 'unsplash' | 'pexels'>('library')
  const [mediaSearchQuery, setMediaSearchQuery] = useState('')
  const [searchingMedia, setSearchingMedia] = useState(false)
  const [unsplashResults, setUnsplashResults] = useState<{ id: string; url: string; thumb: string; alt: string }[]>([])
  const [pexelsResults, setPexelsResults] = useState<{ id: number; url: string; thumb: string; alt: string }[]>([])

  // Inline AI generator
  const [aiTopic, setAiTopic] = useState('')
  const [aiTone, setAiTone] = useState('Professional')
  const [generatingAi, setGeneratingAi] = useState(false)

  // Timezone & Scheduling
  const detectedTz = useMemo(() => detectBrowserTimeZone(), [])
  const initialSchedule = searchParams.get('scheduledFor') || ''
  const initialTzParam = searchParams.get('tz')
  const [timeZone, setTimeZone] = useState<string>(() =>
    initialTzParam && isValidTimeZone(initialTzParam) ? initialTzParam : getStoredPreferredTimeZone()
  )
  const [publishMode, setPublishMode] = useState<'now' | 'schedule' | 'queue' | 'draft'>(
    initialSchedule ? 'schedule' : 'now'
  )
  const [scheduledFor, setScheduledFor] = useState(initialSchedule)

  // Upload & publish status
  const [publishing, setPublishing] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<{ platform: string; fileName: string; progress: UploadProgress } | null>(null)
  const [publishResults, setPublishResults] = useState<PlatformResult[]>([])
  const [validationBanner, setValidationBanner] = useState<string[]>([])
  const abortControllerRef = useRef<AbortController | null>(null)
  const mediaInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const supportedZones = useMemo(() => {
    const pinned = ['UTC', 'Asia/Karachi', 'Asia/Dubai', 'Asia/Kolkata', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Australia/Sydney']
    return Array.from(new Set([...pinned, detectedTz, timeZone, ...getSupportedTimeZones()]))
  }, [detectedTz, timeZone])

  useEffect(() => {
    api.get('/social/accounts')
      .then((res) => {
        const list: Account[] = Array.isArray(res.data) ? res.data : []
        setAccounts(list)
        if (list.length > 0) {
          const connectedSet = Array.from(new Set(list.map((a) => normalizePlatformId(a.platform))))
          const firstCore = CORE_COMPOSER_PLATFORMS.find((p) => connectedSet.includes(p)) || connectedSet[0]
          setActivePlatform(firstCore)
          setSelectedPlatforms([firstCore])
          setDrafts((prev) => {
            const next = { ...prev }
            for (const acc of list) {
              const p = normalizePlatformId(acc.platform)
              if (!next[p]) next[p] = createEmptyDraft(p)
              if (!next[p].socialAccountId) next[p] = { ...next[p], socialAccountId: acc._id }
            }
            return next
          })
          if (connectedSet.includes('facebook')) {
            api.get('/social/facebook/pages').then((r) => {
              const pages: FacebookPage[] = r.data?.pages || []
              setFacebookPages(pages)
              if (pages.length > 0) {
                setDrafts((prev) => ({
                  ...prev,
                  facebook: { ...prev.facebook, targetId: prev.facebook.targetId || pages[0].id },
                }))
              }
            }).catch(() => {})
          }
          if (connectedSet.includes('youtube')) {
            api.get('/uploads/youtube/playlists').then((r) => {
              setYoutubePlaylists(r.data?.playlists || [])
            }).catch(() => {})
          }
        }
      })
      .catch(() => {})

    if (!initialTzParam) {
      api.get('/preferences')
        .then((res) => {
          const d = res.data || {}
          const resolved = d.timezoneConfigured && isValidTimeZone(d.timezone) ? d.timezone : detectBrowserTimeZone()
          setTimeZone(resolved)
          setStoredPreferredTimeZone(resolved)
        })
        .catch(() => {})
    }

    api.get('/content-tools/sets').then((r) => setSets(r.data?.sets || [])).catch(() => {})
    api.get('/content-tools/signatures').then((r) => setSignatures(r.data?.signatures || [])).catch(() => {})
    api.get('/posts/tags').then((r) => setAllTags(r.data?.tags || [])).catch(() => {})
    api.get('/media-library').then((r) => setLibraryAssets(r.data?.assets || [])).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const allPlatformTabs = useMemo(() => {
    const connectedExtra = accounts
      .map((a) => normalizePlatformId(a.platform))
      .filter((p) => !CORE_COMPOSER_PLATFORMS.includes(p as any))
    return Array.from(new Set([...CORE_COMPOSER_PLATFORMS, ...connectedExtra]))
  }, [accounts])

  const activeDraft = drafts[activePlatform] || createEmptyDraft(activePlatform)
  const activeMeta = getPlatformMeta(activePlatform)
  const activeAccounts = accounts.filter((a) => normalizePlatformId(a.platform) === activePlatform)
  const activeAccount = activeAccounts.find((a) => a._id === activeDraft.socialAccountId) || activeAccounts[0]

  const updateDraft = (platform: string, patch: Partial<PlatformDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [platform]: { ...(prev[platform] || createEmptyDraft(platform)), ...patch },
    }))
    setValidationBanner([])
  }

  const togglePublishTarget = (platform: string) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(platform)) return prev.filter((p) => p !== platform)
      return [...prev, platform]
    })
  }

  const selectActivePlatform = (platform: string) => {
    setActivePlatform(platform)
    if (!selectedPlatforms.includes(platform)) {
      setSelectedPlatforms((prev) => [...prev, platform])
    }
    setExternalMediaUrl('')
    setValidationBanner([])
  }

  const copyTextToSelected = () => {
    const sourceText = activePlatform === 'youtube' ? (activeDraft.description || activeDraft.text) : activeDraft.text
    if (!sourceText.trim()) {
      toast.error('Write some text in the active platform first.')
      return
    }
    setDrafts((prev) => {
      const next = { ...prev }
      for (const plt of selectedPlatforms) {
        if (plt === activePlatform) continue
        const target = next[plt] || createEmptyDraft(plt)
        next[plt] = plt === 'youtube'
          ? { ...target, description: sourceText, text: sourceText }
          : { ...target, text: sourceText }
      }
      return next
    })
    toast.success(`Copied copy to ${selectedPlatforms.length} selected platform(s). Each draft stays independent!`)
  }

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const incoming: MediaItem[] = []
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(file.name)
      const isDoc = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
      const kind: MediaItem['kind'] = isVideo ? 'video' : isDoc ? 'document' : 'image'

      if (activePlatform === 'youtube' && kind !== 'video') {
        toast.error(`YouTube only accepts video files (skipped "${file.name}").`)
        continue
      }
      if (activeMeta.maxMediaBytes && file.size > activeMeta.maxMediaBytes) {
        toast.error(`"${file.name}" (${formatBytes(file.size)}) exceeds ${activeMeta.label}'s limit (${formatBytes(activeMeta.maxMediaBytes)}).`)
        continue
      }

      incoming.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        url: URL.createObjectURL(file),
        kind,
        name: file.name,
        size: file.size,
      })
    }

    if (incoming.length === 0) return
    const allowMulti = activePlatform === 'instagram' && activeDraft.format === 'carousel'
    const nextMedia = allowMulti ? [...activeDraft.media, ...incoming].slice(0, 10) : [incoming[0]]
    const patch: Partial<PlatformDraft> = { media: nextMedia }
    if (!allowMulti && incoming[0].kind === 'video' && activeDraft.format === 'text') {
      patch.format = 'video'
    } else if (!allowMulti && incoming[0].kind === 'image' && activeDraft.format === 'text') {
      patch.format = 'image'
    } else if (!allowMulti && incoming[0].kind === 'document') {
      patch.format = 'document'
    }
    updateDraft(activePlatform, patch)
  }

  const addMediaUrl = () => {
    const clean = externalMediaUrl.trim()
    if (!clean) return
    if (!/^https?:\/\//i.test(clean)) {
      toast.error('Enter a valid http:// or https:// media URL.')
      return
    }
    const isVideo = /\.(mp4|mov|webm|mkv|avi)(\?|$)/i.test(clean)
    const isDoc = /\.pdf(\?|$)/i.test(clean)
    const kind: MediaItem['kind'] = isVideo ? 'video' : isDoc ? 'document' : 'image'
    const item: MediaItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      url: clean,
      remoteUrl: clean,
      kind,
      name: clean.split('/').pop()?.split('?')[0] || 'media',
    }
    const allowMulti = activePlatform === 'instagram' && activeDraft.format === 'carousel'
    updateDraft(activePlatform, { media: allowMulti ? [...activeDraft.media, item].slice(0, 10) : [item] })
    setExternalMediaUrl('')
  }

  const removeMediaItem = (id: string) => {
    updateDraft(activePlatform, { media: activeDraft.media.filter((m) => m.id !== id) })
  }

  const handleCoverFile = (file: File | null) => {
    if (!file) return
    if (activePlatform === 'youtube' && file.size > 2 * 1024 * 1024) {
      toast.error('YouTube custom thumbnail must be 2 MB or smaller.')
      return
    }
    updateDraft(activePlatform, { coverFile: file, coverPreview: URL.createObjectURL(file) })
  }

  const generateAiDraft = async () => {
    if (!aiTopic.trim()) {
      toast.error('Enter a topic or idea for AI drafting.')
      return
    }
    setGeneratingAi(true)
    try {
      const res = await api.post('/ai/generate', {
        topic: aiTopic.trim(),
        platform: activePlatform,
        tone: aiTone,
      })
      const generated = res.data?.content || res.data?.post || res.data?.text || ''
      if (!generated) throw new Error('AI returned an empty draft.')
      if (activePlatform === 'youtube') {
        updateDraft('youtube', { description: generated, text: generated, title: activeDraft.title || aiTopic.trim().slice(0, 80) })
      } else {
        updateDraft(activePlatform, { text: generated })
      }
      toast.success(`Generated ${activeMeta.label} draft`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'AI draft generation failed.')
    } finally {
      setGeneratingAi(false)
    }
  }

  const searchStock = async () => {
    if (!mediaSearchQuery.trim()) return
    setSearchingMedia(true)
    try {
      if (activeMediaTab === 'unsplash') {
        const res = await api.get(`/media/unsplash?query=${encodeURIComponent(mediaSearchQuery)}`)
        setUnsplashResults((res.data?.photos || res.data?.results || []).map((p: any) => ({
          id: p.id, url: p.fullUrl || p.url, thumb: p.previewUrl || p.thumbUrl, alt: p.description || 'Photo',
        })))
      } else if (activeMediaTab === 'pexels') {
        const res = await api.get(`/media/pexels?query=${encodeURIComponent(mediaSearchQuery)}`)
        setPexelsResults((res.data?.photos || res.data?.results || []).map((p: any) => ({
          id: p.id, url: p.fullUrl || p.url, thumb: p.previewUrl || p.thumbUrl, alt: p.description || 'Photo',
        })))
      }
    } catch {
      toast.error('Stock search failed')
    } finally {
      setSearchingMedia(false)
    }
  }

  const createTag = async () => {
    if (!newTagName.trim()) return
    try {
      const res = await api.post('/posts/tags', { name: newTagName.trim(), color: '#612bd3' })
      if (res.data?.tag) {
        setAllTags((prev) => [...prev.filter((t) => t._id !== res.data.tag._id), res.data.tag])
        setSelectedCampaignTags((prev) => Array.from(new Set([...prev, res.data.tag.name])))
        setNewTagName('')
      }
    } catch {
      toast.error('Failed to add tag')
    }
  }

  const scheduledUtcPreview = useMemo(() => {
    if (publishMode !== 'schedule' || !scheduledFor) return null
    return zonedLocalToUtcIso(scheduledFor, timeZone)
  }, [publishMode, scheduledFor, timeZone])

  const submitAll = async () => {
    const targets = selectedPlatforms.length > 0 ? selectedPlatforms : [activePlatform]
    setPublishResults([])

    // 1. Validate EVERY selected platform first (unless saving as draft)
    if (publishMode !== 'draft') {
      const allErrors: string[] = []
      for (const plt of targets) {
        const d = drafts[plt] || createEmptyDraft(plt)
        allErrors.push(...validateDraft(plt, d))
      }
      if (publishMode === 'schedule') {
        if (!scheduledFor || !scheduledUtcPreview) {
          allErrors.push('Select a valid local date and time for scheduling.')
        } else if (new Date(scheduledUtcPreview).getTime() <= Date.now()) {
          allErrors.push(`Scheduled time must be in the future (${timeZone}).`)
        }
      }
      if (allErrors.length > 0) {
        setValidationBanner(allErrors)
        toast.error(allErrors[0], { description: allErrors.length > 1 ? `+${allErrors.length - 1} more issue(s)` : undefined })
        return
      }
    }

    setValidationBanner([])
    setPublishing(true)
    const controller = new AbortController()
    abortControllerRef.current = controller

    const results: PlatformResult[] = []

    try {
      for (const plt of targets) {
        const draft = drafts[plt] || createEmptyDraft(plt)
        const label = getPlatformLabel(plt)

        try {
          const mergedBody = mergeWithHashtags(plt === 'youtube' ? (draft.description || draft.text) : draft.text, draft.hashtags)
          const tagList = Array.from(new Set([
            ...draft.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
            ...selectedCampaignTags,
          ]))

          // Upload cover image if local file provided
          let resolvedCoverUrl = draft.coverUrl.trim() || null
          if (draft.coverFile) {
            setUploadStatus({
              platform: plt,
              fileName: draft.coverFile.name,
              progress: { uploadedBytes: 0, totalBytes: draft.coverFile.size, percent: 0, phase: 'preparing' },
            })
            const coverUp = await uploadMediaDirectToCloudinary(draft.coverFile, {
              signal: controller.signal,
              onProgress: (p) => setUploadStatus({ platform: plt, fileName: draft.coverFile!.name, progress: p }),
            })
            resolvedCoverUrl = coverUp.url
          }

          // Special direct chunked resumable upload for YouTube Publish Now with a local video file
          const localVideo = draft.media.find((m) => m.file && m.kind === 'video')
          if (plt === 'youtube' && publishMode === 'now' && localVideo?.file) {
            setUploadStatus({
              platform: 'youtube',
              fileName: localVideo.file.name,
              progress: { uploadedBytes: 0, totalBytes: localVideo.file.size, percent: 0, phase: 'preparing' },
            })
            const ytRes = await uploadVideoResumable(
              localVideo.file,
              'youtube',
              {
                title: draft.title.trim() || localVideo.name.replace(/\.[^.]+$/, ''),
                description: mergedBody,
                tags: tagList,
                categoryId: draft.categoryId || '22',
                playlistId: draft.playlistId || undefined,
                privacyStatus: draft.privacyStatus || 'public',
                selfDeclaredMadeForKids: draft.selfDeclaredMadeForKids,
                isShort: draft.format === 'short',
                thumbnailUrl: resolvedCoverUrl || undefined,
                timezone: timeZone,
                recordPost: true,
              },
              {
                signal: controller.signal,
                onProgress: (p) => setUploadStatus({ platform: 'youtube', fileName: localVideo.file!.name, progress: p }),
              }
            )
            results.push({
              platform: 'youtube',
              status: 'published',
              id: ytRes.externalId,
              url: ytRes.url,
              message: ytRes.duplicateFound
                ? 'Already uploaded (duplicate prevented — existing YouTube video linked).'
                : `Uploaded to YouTube${ytRes.thumbnailSet ? ' with custom thumbnail' : ''}${ytRes.thumbnailError ? ` (thumbnail warning: ${ytRes.thumbnailError})` : ''}.`,
            })
            setDrafts((prev) => ({ ...prev, youtube: { ...createEmptyDraft('youtube'), socialAccountId: prev.youtube?.socialAccountId || '' } }))
            continue
          }

          // Upload any local media files directly to Cloudinary (signed upload — bypasses 4.5 MB cap)
          const resolvedMediaUrls: string[] = []
          for (const item of draft.media) {
            if (item.remoteUrl) {
              resolvedMediaUrls.push(item.remoteUrl)
            } else if (item.file) {
              setUploadStatus({
                platform: plt,
                fileName: item.file.name,
                progress: { uploadedBytes: 0, totalBytes: item.file.size, percent: 0, phase: 'preparing' },
              })
              const uploaded = await uploadMediaDirectToCloudinary(item.file, {
                signal: controller.signal,
                onProgress: (p) => setUploadStatus({ platform: plt, fileName: item.file!.name, progress: p }),
              })
              resolvedMediaUrls.push(uploaded.url)
            }
          }

          setUploadStatus(null)

          const pltPayload = {
            platform: plt,
            platforms: [plt],
            content: mergedBody || draft.title || '(Media post)',
            postType: draft.format,
            isShort: plt === 'youtube' && draft.format === 'short',
            title: draft.title.trim() || null,
            description: plt === 'youtube' ? mergedBody : null,
            tags: tagList,
            privacyStatus: draft.privacyStatus,
            categoryId: plt === 'youtube' ? draft.categoryId : null,
            playlistId: plt === 'youtube' && draft.playlistId ? draft.playlistId : null,
            selfDeclaredMadeForKids: plt === 'youtube' ? draft.selfDeclaredMadeForKids : false,
            shareToFeed: plt === 'instagram' ? draft.shareToFeed : true,
            coverUrl: resolvedCoverUrl,
            coverTimestampMs: plt === 'tiktok' ? draft.coverTimestampMs : 0,
            disableComment: plt === 'tiktok' ? draft.disableComment : false,
            disableDuet: plt === 'tiktok' ? draft.disableDuet : false,
            disableStitch: plt === 'tiktok' ? draft.disableStitch : false,
            linkUrl: draft.linkUrl.trim() || null,
            targetId: draft.targetId.trim() || null,
            socialAccountId: draft.socialAccountId || undefined,
            mediaUrl: resolvedMediaUrls[0] || null,
            mediaUrls: resolvedMediaUrls,
            timezone: timeZone,
            scheduledFor: publishMode === 'schedule' ? scheduledUtcPreview : undefined,
            status: publishMode === 'schedule' ? 'scheduled' : publishMode === 'draft' ? 'draft' : 'queued',
            platformConfigs: {
              [plt]: {
                postType: draft.format,
                contentText: mergedBody,
                title: draft.title.trim() || null,
                description: plt === 'youtube' ? mergedBody : null,
                tags: tagList,
                privacyStatus: draft.privacyStatus,
                categoryId: draft.categoryId,
                playlistId: draft.playlistId || null,
                selfDeclaredMadeForKids: draft.selfDeclaredMadeForKids,
                shareToFeed: draft.shareToFeed,
                coverUrl: resolvedCoverUrl,
                coverTimestampMs: draft.coverTimestampMs,
                disableComment: draft.disableComment,
                disableDuet: draft.disableDuet,
                disableStitch: draft.disableStitch,
                linkUrl: draft.linkUrl.trim() || null,
                targetId: draft.targetId.trim() || null,
                socialAccountId: draft.socialAccountId || undefined,
                mediaUrls: resolvedMediaUrls,
                mediaUrl: resolvedMediaUrls[0] || null,
              },
            },
          }

          const createRes = await api.post('/posts', pltPayload)
          const createdPostId = createRes.data?.post?._id

          if (publishMode === 'now' && createdPostId) {
            const pubRes = await api.post(`/posts/${createdPostId}/publish`)
            results.push({
              platform: plt,
              status: 'published',
              id: pubRes.data?.postId || null,
              url: pubRes.data?.url || null,
              message: pubRes.data?.message || `Published to ${label}.`,
            })
          } else if (publishMode === 'schedule') {
            results.push({
              platform: plt,
              status: 'scheduled',
              id: createdPostId,
              message: `Scheduled for ${formatInTimeZone(scheduledUtcPreview, timeZone)} (${timeZone}).`,
            })
          } else if (publishMode === 'draft') {
            results.push({ platform: plt, status: 'draft', id: createdPostId, message: `Saved as ${label} draft.` })
          } else {
            results.push({ platform: plt, status: 'queued', id: createdPostId, message: `Added to ${label} queue.` })
          }

          // Clear ONLY the draft that succeeded (preserve failed platform drafts!)
          setDrafts((prev) => ({
            ...prev,
            [plt]: {
              ...createEmptyDraft(plt),
              socialAccountId: prev[plt]?.socialAccountId || '',
              targetId: plt === 'facebook' ? (prev.facebook?.targetId || '') : '',
            },
          }))
        } catch (err: any) {
          results.push({
            platform: plt,
            status: 'failed',
            message: err?.response?.data?.message || err?.message || `Failed to submit to ${label}.`,
          })
        }
      }

      setPublishResults(results)
      const okCount = results.filter((r) => r.status !== 'failed').length
      const failCount = results.filter((r) => r.status === 'failed').length
      if (okCount > 0 && failCount === 0) {
        toast.success(`Completed for ${okCount} platform${okCount > 1 ? 's' : ''}!`)
      } else if (okCount > 0 && failCount > 0) {
        toast.warning(`${okCount} succeeded, ${failCount} failed. Failed drafts were preserved.`)
      } else {
        toast.error(results[0]?.message || 'Publishing failed. Your drafts were preserved.')
      }
    } finally {
      setUploadStatus(null)
      abortControllerRef.current = null
      setPublishing(false)
    }
  }

  const bodyForCounter = activePlatform === 'youtube' ? (activeDraft.description || activeDraft.text) : activeDraft.text
  const mergedCounterLen = mergeWithHashtags(bodyForCounter, activeDraft.hashtags).length
  const overLimit = mergedCounterLen > activeMeta.maxTextChars

  return (
    <div className="p-5 sm:p-6 max-w-[1440px] mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Content Composer</h1>
          <p className="text-sm text-muted-foreground">
            Create tailored content, SEO metadata, and media independently for Facebook, Instagram, YouTube, TikTok &amp; LinkedIn.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 text-xs font-normal">
            <Globe className="h-3.5 w-3.5 text-primary" />
            {timeZone} ({getUtcOffsetLabel(timeZone)})
          </Badge>
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/queue">View Queue &amp; History</Link>
          </Button>
        </div>
      </div>

      {/* Step 1: Unified Platform Selector (Radio active tab + multi-publish checkboxes) */}
      <Card className="border bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">1. Select Platform &amp; Configure Destinations</CardTitle>
              <CardDescription className="text-xs">
                Click a platform card to edit its dedicated fields &amp; preview. Use the checkbox to include/exclude it from publishing.
              </CardDescription>
            </div>
            {selectedPlatforms.length > 1 && (
              <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={copyTextToSelected}>
                <Copy className="h-3 w-3" />
                Copy Text to All Selected ({selectedPlatforms.length})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {allPlatformTabs.map((plt) => {
              const meta = getPlatformMeta(plt)
              const isActive = activePlatform === plt
              const isSelected = selectedPlatforms.includes(plt)
              const isConnected = accounts.some((a) => normalizePlatformId(a.platform) === plt)
              const hasDraftData = Boolean(
                drafts[plt]?.text?.trim() ||
                drafts[plt]?.title?.trim() ||
                drafts[plt]?.description?.trim() ||
                (drafts[plt]?.media?.length || 0) > 0
              )
              return (
                <div
                  key={plt}
                  role="radio"
                  aria-checked={isActive}
                  tabIndex={0}
                  onClick={() => selectActivePlatform(plt)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') selectActivePlatform(plt) }}
                  className={cn(
                    'rounded-xl border p-3 cursor-pointer transition-all select-none flex flex-col gap-2',
                    isActive
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/25'
                      : 'border-border bg-background hover:border-primary/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          'h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center shrink-0',
                          isActive ? 'border-primary' : 'border-muted-foreground/50'
                        )}
                      >
                        {isActive && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                      </span>
                      <PlatformIcon platform={plt} className={cn('h-4 w-4 shrink-0', meta.accentClass)} />
                      <span className="font-semibold text-xs text-foreground truncate">{meta.label}</span>
                    </div>
                    <Checkbox
                      checked={isSelected}
                      onClick={(e) => e.stopPropagation()}
                      onCheckedChange={() => togglePublishTarget(plt)}
                      aria-label={`Include ${meta.label}`}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className={cn(isConnected ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400')}>
                      {isConnected ? '● Connected' : '○ Not linked'}
                    </span>
                    {hasDraftData && (
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">Draft</Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Validation Errors Banner */}
      {validationBanner.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50/90 dark:border-red-500/40 dark:bg-red-950/35 p-3.5 space-y-1">
          <p className="text-xs font-semibold text-red-800 dark:text-red-300 flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4" />
            Please fix these issues before publishing:
          </p>
          <ul className="list-disc pl-5 text-xs text-red-700 dark:text-red-300 space-y-0.5">
            {validationBanner.map((e, idx) => <li key={idx}>{e}</li>)}
          </ul>
        </div>
      )}

      {/* Per-Platform Results Banner */}
      {publishResults.length > 0 && (
        <Card className="border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Publishing Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {publishResults.map((r) => (
              <div
                key={r.platform}
                className={cn(
                  'rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2',
                  r.status === 'failed'
                    ? 'border-red-300 bg-red-50/80 text-red-800 dark:border-red-500/40 dark:bg-red-950/35 dark:text-red-300'
                    : 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PlatformIcon platform={r.platform} className="h-4 w-4 shrink-0" />
                  <span className="font-semibold">{getPlatformLabel(r.platform)}:</span>
                  <span className="truncate">{r.message}</span>
                </div>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline font-medium shrink-0">
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Main 2-column Studio Grid */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,1fr)] items-start">
        {/* LEFT COLUMN: Active Platform Editor + Scheduling */}
        <div className="space-y-4">
          <Card className="border bg-card">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={cn('p-2 rounded-lg border', activeMeta.badgeClass)}>
                    <PlatformIcon platform={activePlatform} className="h-4 w-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{activeMeta.label} Configuration</CardTitle>
                    <CardDescription className="text-xs">{activeMeta.description}</CardDescription>
                  </div>
                </div>
                {!accounts.some((a) => normalizePlatformId(a.platform) === activePlatform) && (
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                    <Link to="/dashboard/connect">Connect {activeMeta.label}</Link>
                  </Button>
                )}
              </div>

              {/* Format Switcher for Active Platform */}
              <div className="flex flex-wrap gap-1.5 pt-3">
                {activeMeta.formats.map((fmt) => {
                  const info = formatLabel(fmt)
                  const FmtIcon = info.icon
                  const selected = activeDraft.format === fmt
                  return (
                    <Button
                      key={fmt}
                      type="button"
                      size="sm"
                      variant={selected ? 'default' : 'outline'}
                      className="h-7 text-xs gap-1.5 rounded-full"
                      onClick={() => updateDraft(activePlatform, { format: fmt })}
                    >
                      <FmtIcon className="h-3.5 w-3.5" />
                      {info.label}
                    </Button>
                  )
                })}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Target Account / Page / Organization Selector */}
              {activePlatform === 'facebook' && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Facebook Page</Label>
                  {facebookPages.length > 0 ? (
                    <Select value={activeDraft.targetId || facebookPages[0].id} onValueChange={(v) => updateDraft('facebook', { targetId: v })}>
                      <SelectTrigger className="h-9 text-xs bg-background"><SelectValue placeholder="Select Page" /></SelectTrigger>
                      <SelectContent>
                        {facebookPages.map((pg) => (
                          <SelectItem key={pg.id} value={pg.id}>{pg.name} ({pg.id})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 rounded-md border border-amber-300/60 bg-amber-50/70 dark:bg-amber-950/30 px-2.5 py-2">
                      No Facebook Pages synced yet. Connect or sync a Page in <Link to="/dashboard/connect" className="underline">Connect Platforms</Link> before publishing.
                    </p>
                  )}
                </div>
              )}

              {activePlatform === 'instagram' && activeAccounts.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Instagram Account</Label>
                  <Select value={activeDraft.socialAccountId || activeAccounts[0]._id} onValueChange={(v) => updateDraft('instagram', { socialAccountId: v })}>
                    <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {activeAccounts.map((acc) => (
                        <SelectItem key={acc._id} value={acc._id}>{acc.name || acc.platformUsername}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {activePlatform === 'linkedin' && (
                <div className="space-y-1.5">
                  <Label className="text-xs">LinkedIn Author (optional Organization URN)</Label>
                  <Input
                    value={activeDraft.targetId}
                    onChange={(e) => updateDraft('linkedin', { targetId: e.target.value })}
                    placeholder="Leave blank for personal profile, or e.g. urn:li:organization:123456"
                    className="h-9 text-xs bg-background"
                  />
                </div>
              )}

              {/* Inline AI Draft Generator */}
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    AI Draft Assistant ({activeMeta.label})
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {sets.length > 0 && (
                      <Select onValueChange={(id) => {
                        const found = sets.find((s) => s._id === id)
                        if (found) updateDraft(activePlatform, { text: found.content, description: found.content })
                      }}>
                        <SelectTrigger className="h-6 text-[10px] w-28 bg-background"><SelectValue placeholder="Insert Set" /></SelectTrigger>
                        <SelectContent>
                          {sets.map((s) => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )}
                    {signatures.length > 0 && (
                      <Select onValueChange={(id) => {
                        const sig = signatures.find((s) => s._id === id)
                        if (sig) {
                          const cur = activePlatform === 'youtube' ? (activeDraft.description || activeDraft.text) : activeDraft.text
                          const next = cur ? `${cur}\n\n${sig.content}` : sig.content
                          updateDraft(activePlatform, activePlatform === 'youtube' ? { description: next, text: next } : { text: next })
                        }
                      }}>
                        <SelectTrigger className="h-6 text-[10px] w-28 bg-background"><FileSignature className="h-3 w-3 mr-1" /><SelectValue placeholder="Signature" /></SelectTrigger>
                        <SelectContent>
                          {signatures.map((s) => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder={`Describe your ${activeMeta.label} post topic…`}
                    className="h-8 text-xs bg-background flex-1"
                  />
                  <Select value={aiTone} onValueChange={setAiTone}>
                    <SelectTrigger className="h-8 text-xs w-full sm:w-32 bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Educational">Educational</SelectItem>
                      <SelectItem value="Conversational">Conversational</SelectItem>
                      <SelectItem value="Persuasive">Persuasive</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="button" size="sm" className="h-8 text-xs gap-1 shrink-0" onClick={generateAiDraft} disabled={generatingAi}>
                    {generatingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    Draft
                  </Button>
                </div>
              </div>

              {/* Title Field (YouTube, TikTok Photo, LinkedIn Document/Article) */}
              {(activePlatform === 'youtube' || (activePlatform === 'linkedin' && ['document', 'article', 'video'].includes(activeDraft.format)) || activeDraft.format === 'article' || (activePlatform === 'tiktok' && activeDraft.format === 'image')) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">
                      {activePlatform === 'youtube' ? 'Video Title (Required, SEO-friendly)' : 'Title'}
                    </Label>
                    {activeMeta.maxTitleChars && (
                      <span className={cn('text-[11px] font-mono', activeDraft.title.length > activeMeta.maxTitleChars ? 'text-destructive font-semibold' : 'text-muted-foreground')}>
                        {activeDraft.title.length}/{activeMeta.maxTitleChars}
                      </span>
                    )}
                  </div>
                  <Input
                    value={activeDraft.title}
                    onChange={(e) => updateDraft(activePlatform, { title: e.target.value })}
                    placeholder={activePlatform === 'youtube' ? 'e.g. How to Automate Social Media Workflows in 2026' : 'Enter a clear, compelling title…'}
                    className="h-9 text-sm bg-background"
                  />
                </div>
              )}

              {/* Primary Caption / Description / Commentary */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">
                    {activePlatform === 'youtube'
                      ? 'SEO Description'
                      : activePlatform === 'instagram' || activePlatform === 'tiktok'
                        ? 'Caption'
                        : 'Post Text'}
                  </Label>
                  <span className={cn('text-[11px] font-mono', overLimit ? 'text-destructive font-semibold' : 'text-muted-foreground')}>
                    {mergedCounterLen.toLocaleString()} / {activeMeta.maxTextChars.toLocaleString()} chars
                  </span>
                </div>
                <Textarea
                  rows={activePlatform === 'youtube' ? 6 : 5}
                  value={activePlatform === 'youtube' ? (activeDraft.description || activeDraft.text) : activeDraft.text}
                  onChange={(e) => updateDraft(
                    activePlatform,
                    activePlatform === 'youtube' ? { description: e.target.value, text: e.target.value } : { text: e.target.value }
                  )}
                  placeholder={
                    activePlatform === 'youtube'
                      ? 'Include target keywords in the first 2 lines, summary, timestamps, and links…'
                      : `Write your tailored ${activeMeta.label} ${activePlatform === 'instagram' || activePlatform === 'tiktok' ? 'caption' : 'post'}…`
                  }
                  className="text-sm bg-background resize-y"
                />
              </div>

              {/* Hashtags */}
              <div className="space-y-1.5">
                <Label className="text-xs">Hashtags (kept separate so copy stays clean)</Label>
                <Input
                  value={activeDraft.hashtags}
                  onChange={(e) => updateDraft(activePlatform, { hashtags: e.target.value })}
                  placeholder="#marketing #automation #contentcreator"
                  className="h-9 text-xs bg-background"
                />
              </div>

              {/* Link / Article URL */}
              {(activeDraft.format === 'article' || ['facebook', 'linkedin'].includes(activePlatform)) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Link / Article URL {activeDraft.format === 'article' ? '(Required)' : '(Optional)'}</Label>
                  <Input
                    value={activeDraft.linkUrl}
                    onChange={(e) => updateDraft(activePlatform, { linkUrl: e.target.value })}
                    placeholder="https://example.com/article"
                    className="h-9 text-xs bg-background"
                  />
                </div>
              )}

              {/* Media Upload / URL / Stock Library */}
              <div className="space-y-2.5 rounded-lg border border-dashed border-border bg-muted/20 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Media {activeMeta.requiresMedia ? '(Required)' : '(Optional)'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {activePlatform === 'youtube'
                        ? 'Uses chunked resumable YouTube upload (2 MB chunks with auto-resume & exponential backoff, up to 2 GB).'
                        : `Direct signed upload bypasses server limits (up to ${formatBytes(activeMeta.maxMediaBytes)}).`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => mediaInputRef.current?.click()}>
                      <Upload className="h-3.5 w-3.5" />
                      Upload File
                    </Button>
                    {activePlatform !== 'youtube' && (
                      <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setMediaDialogOpen(true)}>
                        <Search className="h-3.5 w-3.5" />
                        Library / Stock
                      </Button>
                    )}
                  </div>
                </div>

                <input
                  ref={mediaInputRef}
                  type="file"
                  className="hidden"
                  multiple={activePlatform === 'instagram' && activeDraft.format === 'carousel'}
                  accept={
                    activePlatform === 'youtube'
                      ? 'video/*'
                      : activePlatform === 'linkedin' && activeDraft.format === 'document'
                        ? 'application/pdf'
                        : 'image/*,video/*,application/pdf'
                  }
                  onChange={(e) => {
                    handleFilesSelected(e.target.files)
                    e.target.value = ''
                  }}
                />

                <div className="flex gap-2">
                  <Input
                    value={externalMediaUrl}
                    onChange={(e) => setExternalMediaUrl(e.target.value)}
                    placeholder="Or paste public https:// media URL…"
                    className="h-8 text-xs bg-background"
                  />
                  <Button type="button" variant="secondary" size="sm" className="h-8 text-xs shrink-0" onClick={addMediaUrl}>
                    Add URL
                  </Button>
                </div>

                {activeDraft.media.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2 pt-1">
                    {activeDraft.media.map((item) => (
                      <div key={item.id} className="relative flex items-center gap-2.5 rounded-lg border bg-background p-2 text-xs">
                        {item.kind === 'image' ? (
                          <img src={item.url} alt={item.name} className="h-12 w-12 rounded object-cover shrink-0 border" />
                        ) : item.kind === 'video' ? (
                          <div className="h-12 w-12 rounded bg-black flex items-center justify-center shrink-0 text-white">
                            <Video className="h-5 w-5" />
                          </div>
                        ) : (
                          <div className="h-12 w-12 rounded bg-sky-500/15 flex items-center justify-center shrink-0 text-sky-600">
                            <FileText className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{item.name}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">
                            {item.kind}{item.size ? ` · ${formatBytes(item.size)}` : ''}
                          </p>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => removeMediaItem(item.id)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* YOUTUBE-SPECIFIC METADATA */}
              {activePlatform === 'youtube' && (
                <div className="space-y-3 rounded-lg border border-red-200/70 bg-red-50/40 dark:border-red-500/30 dark:bg-red-950/20 p-3.5">
                  <p className="text-xs font-semibold text-foreground">YouTube Publishing Settings</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Tags (comma-separated, up to 30)</Label>
                      <Input
                        value={activeDraft.tags}
                        onChange={(e) => updateDraft('youtube', { tags: e.target.value })}
                        placeholder="ai tools, marketing tutorial, productivity"
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Category</Label>
                      <Select value={activeDraft.categoryId} onValueChange={(v) => updateDraft('youtube', { categoryId: v })}>
                        <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {YOUTUBE_CATEGORIES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Privacy Status</Label>
                      <Select value={activeDraft.privacyStatus} onValueChange={(v) => updateDraft('youtube', { privacyStatus: v })}>
                        <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">Public</SelectItem>
                          <SelectItem value="unlisted">Unlisted</SelectItem>
                          <SelectItem value="private">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Playlist (Optional)</Label>
                      <Select value={activeDraft.playlistId || 'none'} onValueChange={(v) => updateDraft('youtube', { playlistId: v === 'none' ? '' : v })}>
                        <SelectTrigger className="h-8 text-xs bg-background"><SelectValue placeholder="No playlist" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No playlist</SelectItem>
                          {youtubePlaylists.map((pl) => (
                            <SelectItem key={pl.id} value={pl.id}>{pl.title} ({pl.itemCount})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <Label className="text-xs">Audience: Made for Kids?</Label>
                      <p className="text-[10px] text-muted-foreground">Required by YouTube Data API v3 (`selfDeclaredMadeForKids`).</p>
                    </div>
                    <Switch
                      checked={activeDraft.selfDeclaredMadeForKids}
                      onCheckedChange={(v) => updateDraft('youtube', { selfDeclaredMadeForKids: v })}
                    />
                  </div>
                  <div className="space-y-1.5 pt-1 border-t border-border/50">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs">Custom Thumbnail (JPG/PNG/WebP, max 2 MB)</Label>
                      <Button type="button" size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => coverInputRef.current?.click()}>
                        Upload Thumbnail
                      </Button>
                    </div>
                    <input
                      ref={coverInputRef}
                      type="file"
                      className="hidden"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleCoverFile(e.target.files?.[0] || null)}
                    />
                    <Input
                      value={activeDraft.coverUrl}
                      onChange={(e) => updateDraft('youtube', { coverUrl: e.target.value })}
                      placeholder="Or paste thumbnail https:// URL"
                      className="h-8 text-xs bg-background"
                    />
                    {(activeDraft.coverPreview || activeDraft.coverUrl) && (
                      <div className="flex items-center gap-2">
                        <img src={activeDraft.coverPreview || activeDraft.coverUrl} alt="Thumbnail" className="h-12 w-20 object-cover rounded border" />
                        <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => updateDraft('youtube', { coverFile: null, coverPreview: null, coverUrl: '' })}>
                          Remove
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TIKTOK-SPECIFIC SETTINGS */}
              {activePlatform === 'tiktok' && (
                <div className="space-y-3 rounded-lg border border-zinc-300/80 bg-zinc-50/70 dark:border-zinc-700 dark:bg-zinc-900/40 p-3.5">
                  <p className="text-xs font-semibold text-foreground">TikTok Publishing Settings</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Privacy Level</Label>
                      <Select value={activeDraft.privacyStatus} onValueChange={(v) => updateDraft('tiktok', { privacyStatus: v })}>
                        <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {TIKTOK_PRIVACY_OPTIONS.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Cover Frame Timestamp (ms)</Label>
                      <Input
                        type="number"
                        min={0}
                        value={activeDraft.coverTimestampMs}
                        onChange={(e) => updateDraft('tiktok', { coverTimestampMs: Math.max(0, Number(e.target.value) || 0) })}
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2 pt-1">
                    <label className="flex items-center justify-between gap-2 rounded border bg-background px-2.5 py-2 text-xs">
                      <span>Comments</span>
                      <Switch checked={!activeDraft.disableComment} onCheckedChange={(v) => updateDraft('tiktok', { disableComment: !v })} />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded border bg-background px-2.5 py-2 text-xs">
                      <span>Duet</span>
                      <Switch checked={!activeDraft.disableDuet} onCheckedChange={(v) => updateDraft('tiktok', { disableDuet: !v })} />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded border bg-background px-2.5 py-2 text-xs">
                      <span>Stitch</span>
                      <Switch checked={!activeDraft.disableStitch} onCheckedChange={(v) => updateDraft('tiktok', { disableStitch: !v })} />
                    </label>
                  </div>
                </div>
              )}

              {/* INSTAGRAM REEL SETTINGS */}
              {activePlatform === 'instagram' && (activeDraft.format === 'reel' || activeDraft.format === 'video') && (
                <div className="space-y-3 rounded-lg border border-pink-200/70 bg-pink-50/40 dark:border-pink-500/30 dark:bg-pink-950/20 p-3.5">
                  <p className="text-xs font-semibold text-foreground">Instagram Reel Options</p>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Share Reel to Main Feed</Label>
                    <Switch checked={activeDraft.shareToFeed} onCheckedChange={(v) => updateDraft('instagram', { shareToFeed: v })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Cover Image URL (Optional)</Label>
                    <Input
                      value={activeDraft.coverUrl}
                      onChange={(e) => updateDraft('instagram', { coverUrl: e.target.value })}
                      placeholder="https://…/reel-cover.jpg"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
              )}

              {/* Campaign Tags */}
              <div className="space-y-1.5 pt-2 border-t border-border/60">
                <Label className="text-xs flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Campaign Labels (Internal)</Label>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {allTags.map((t) => {
                    const active = selectedCampaignTags.includes(t.name)
                    return (
                      <Badge
                        key={t._id}
                        variant={active ? 'default' : 'outline'}
                        className="cursor-pointer text-[10px]"
                        onClick={() => setSelectedCampaignTags((prev) => prev.includes(t.name) ? prev.filter((x) => x !== t.name) : [...prev, t.name])}
                      >
                        {t.name}
                      </Badge>
                    )
                  })}
                  <div className="flex gap-1 items-center">
                    <Input
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      placeholder="New label"
                      className="h-6 w-24 text-[10px] bg-background"
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); createTag() } }}
                    />
                    <Button type="button" size="icon" variant="outline" className="h-6 w-6" onClick={createTag}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Scheduling & Publishing Controls */}
          <Card className="border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">2. Schedule &amp; Publish ({selectedPlatforms.length || 1} destination{(selectedPlatforms.length || 1) > 1 ? 's' : ''})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { id: 'now', label: 'Publish Now', icon: Send },
                  { id: 'schedule', label: 'Schedule', icon: Clock },
                  { id: 'queue', label: 'Add to Queue', icon: Layers },
                  { id: 'draft', label: 'Save Draft', icon: FileText },
                ] as const).map((m) => (
                  <Button
                    key={m.id}
                    type="button"
                    size="sm"
                    variant={publishMode === m.id ? 'default' : 'outline'}
                    className="h-9 text-xs gap-1.5"
                    onClick={() => setPublishMode(m.id)}
                  >
                    <m.icon className="h-3.5 w-3.5" />
                    {m.label}
                  </Button>
                ))}
              </div>

              {publishMode === 'schedule' && (
                <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Local Date &amp; Time ({timeZone})</Label>
                      <Input
                        type="datetime-local"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Timezone (IANA)</Label>
                      <Select value={timeZone} onValueChange={(v) => { setTimeZone(v); setStoredPreferredTimeZone(v) }}>
                        <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-60">
                          {supportedZones.slice(0, 120).map((tz) => (
                            <SelectItem key={tz} value={tz}>{formatTimeZoneOptionLabel(tz)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {scheduledUtcPreview && (
                    <p className="text-[11px] text-muted-foreground">
                      Will publish at <strong className="text-foreground">{formatInTimeZone(scheduledUtcPreview, timeZone)}</strong> ({timeZone}) · Stored UTC: <span className="font-mono">{scheduledUtcPreview}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Live Upload Progress Bar */}
              {uploadStatus && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium truncate">
                      {uploadStatus.progress.phase === 'resuming' ? 'Resuming' : 'Uploading'} to {getPlatformLabel(uploadStatus.platform)}: {uploadStatus.fileName}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-semibold">{uploadStatus.progress.percent}%</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-6 px-1.5 text-[11px] gap-1"
                        onClick={() => abortControllerRef.current?.abort()}
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        Pause
                      </Button>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-200" style={{ width: `${uploadStatus.progress.percent}%` }} />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {formatBytes(uploadStatus.progress.uploadedBytes)} / {formatBytes(uploadStatus.progress.totalBytes)}
                  </p>
                </div>
              )}

              <Button type="button" className="w-full h-10 text-sm font-semibold gap-2" onClick={submitAll} disabled={publishing}>
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    {publishMode === 'now'
                      ? `Publish Now to ${(selectedPlatforms.length ? selectedPlatforms : [activePlatform]).map(getPlatformLabel).join(', ')}`
                      : publishMode === 'schedule'
                        ? `Schedule for ${(selectedPlatforms.length ? selectedPlatforms : [activePlatform]).map(getPlatformLabel).join(', ')}`
                        : publishMode === 'draft'
                          ? 'Save Draft(s)'
                          : 'Add to Publishing Queue'}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Live Platform-Specific Preview + SEO Panel */}
        <div className="space-y-4 lg:sticky lg:top-4">
          <ComposerPlatformPreview
            platform={activePlatform}
            accountName={activeAccount?.name || activeAccount?.platformUsername}
            accountHandle={activeAccount?.platformUsername ? `@${activeAccount.platformUsername.replace(/^@/, '')}` : undefined}
            postType={activeDraft.format}
            text={activeDraft.text}
            title={activeDraft.title}
            description={activeDraft.description}
            hashtags={activeDraft.hashtags}
            linkUrl={activeDraft.linkUrl}
            mediaPreviewUrls={activeDraft.media.map((m) => ({ url: m.url, kind: m.kind, name: m.name }))}
            coverPreviewUrl={activeDraft.coverPreview || activeDraft.coverUrl || null}
            privacyStatus={activeDraft.privacyStatus}
            isShort={activePlatform === 'youtube' && activeDraft.format === 'short'}
          />

          <ComposerSeoPanel
            platform={activePlatform}
            title={activeDraft.title}
            text={activeDraft.text}
            description={activeDraft.description}
            hashtags={activeDraft.hashtags}
            tags={activeDraft.tags}
            onApplyTitle={(t) => updateDraft(activePlatform, { title: t })}
            onApplyText={(txt) => updateDraft(
              activePlatform,
              activePlatform === 'youtube' ? { description: txt, text: txt } : { text: txt }
            )}
            onApplyHashtags={(h) => updateDraft(activePlatform, { hashtags: h })}
            onApplyTags={(t) => updateDraft(activePlatform, { tags: t })}
          />
        </div>
      </div>

      {/* Media Library & Stock Photos Dialog */}
      <Dialog open={mediaDialogOpen} onOpenChange={setMediaDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select Media</DialogTitle>
            <DialogDescription>Choose from your workspace library or search Unsplash / Pexels.</DialogDescription>
          </DialogHeader>
          <Tabs value={activeMediaTab} onValueChange={(v) => setActiveMediaTab(v as any)}>
            <TabsList className="grid grid-cols-3">
              <TabsTrigger value="library">My Library ({libraryAssets.length})</TabsTrigger>
              <TabsTrigger value="unsplash">Unsplash</TabsTrigger>
              <TabsTrigger value="pexels">Pexels</TabsTrigger>
            </TabsList>
            <TabsContent value="library" className="max-h-72 overflow-y-auto pt-3">
              {libraryAssets.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8">No saved media library assets yet.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {libraryAssets.map((a) => (
                    <button
                      key={a._id}
                      type="button"
                      className="rounded-lg border overflow-hidden hover:ring-2 hover:ring-primary text-left"
                      onClick={() => {
                        const kind: MediaItem['kind'] = a.resourceType === 'video' ? 'video' : 'image'
                        const item: MediaItem = { id: a._id, url: a.url, remoteUrl: a.url, kind, name: a.title || 'Library asset' }
                        const allowMulti = activePlatform === 'instagram' && activeDraft.format === 'carousel'
                        updateDraft(activePlatform, { media: allowMulti ? [...activeDraft.media, item].slice(0, 10) : [item] })
                        setMediaDialogOpen(false)
                      }}
                    >
                      <img src={a.url} alt={a.title || 'Asset'} className="w-full h-24 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </TabsContent>
            <TabsContent value="unsplash" className="space-y-3 pt-3">
              <div className="flex gap-2">
                <Input value={mediaSearchQuery} onChange={(e) => setMediaSearchQuery(e.target.value)} placeholder="Search Unsplash photos…" className="h-8 text-xs" />
                <Button size="sm" className="h-8 text-xs" onClick={searchStock} disabled={searchingMedia}>Search</Button>
              </div>
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {unsplashResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="rounded-lg border overflow-hidden hover:ring-2 hover:ring-primary"
                    onClick={() => {
                      const item: MediaItem = { id: p.id, url: p.url, remoteUrl: p.url, kind: 'image', name: p.alt }
                      const allowMulti = activePlatform === 'instagram' && activeDraft.format === 'carousel'
                      updateDraft(activePlatform, { media: allowMulti ? [...activeDraft.media, item].slice(0, 10) : [item] })
                      setMediaDialogOpen(false)
                    }}
                  >
                    <img src={p.thumb} alt={p.alt} className="w-full h-24 object-cover" />
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="pexels" className="space-y-3 pt-3">
              <div className="flex gap-2">
                <Input value={mediaSearchQuery} onChange={(e) => setMediaSearchQuery(e.target.value)} placeholder="Search Pexels photos…" className="h-8 text-xs" />
                <Button size="sm" className="h-8 text-xs" onClick={searchStock} disabled={searchingMedia}>Search</Button>
              </div>
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {pexelsResults.map((p) => (
                  <button
                    key={String(p.id)}
                    type="button"
                    className="rounded-lg border overflow-hidden hover:ring-2 hover:ring-primary"
                    onClick={() => {
                      const item: MediaItem = { id: String(p.id), url: p.url, remoteUrl: p.url, kind: 'image', name: p.alt }
                      const allowMulti = activePlatform === 'instagram' && activeDraft.format === 'carousel'
                      updateDraft(activePlatform, { media: allowMulti ? [...activeDraft.media, item].slice(0, 10) : [item] })
                      setMediaDialogOpen(false)
                    }}
                  >
                    <img src={p.thumb} alt={p.alt} className="w-full h-24 object-cover" />
                  </button>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}
