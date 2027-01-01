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
  RefreshCw,
  Wand2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import PlatformIcon from '@/components/PlatformIcon'
import ComposerPlatformPreview from '@/components/ComposerPlatformPreview'
import ComposerSeoPanel from '@/components/ComposerSeoPanel'
import {
  CORE_COMPOSER_PLATFORMS,
  UNIVERSAL_PLATFORM_IDS,
  PLATFORM_CAPABILITY_MATRIX_INFO,
  TIKTOK_PRIVACY_OPTIONS,
  YOUTUBE_CATEGORIES,
  formatBytes,
  getPlatformLabel,
  getPlatformMeta,
  hydrateDynamicPlatformMeta,
  normalizePlatformId,
  validateFormatCompatibility,
  type ServerCapabilityItem,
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
import { computeFileFingerprint, uploadMediaDirectToCloudinary, uploadVideoResumable, type UploadProgress } from '@/lib/resumableUpload'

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

type VariantOrigin = 'manual' | 'ai_generated' | 'user_edited' | 'stale' | 'approved'

interface AiOptionModel {
  id: string
  providerId: string
  displayName: string
  taskTypes?: string[]
  isDefault?: boolean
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
  variantOrigin?: VariantOrigin
  qualityScore?: number
  qualityWarnings?: string[]
  qualityRecommendations?: string[]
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
  const meta = getPlatformMeta(plt)
  const defaultFormat =
    plt === 'youtube' ? 'video'
      : plt === 'instagram' ? 'image'
        : plt === 'tiktok' ? 'video'
          : meta.formats[0] || 'text'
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
  } else if (platform === 'reddit') {
    if (!draft.title.trim()) errs.push('Reddit requires a post title (max 300 chars).')
    if (!draft.targetId.trim()) errs.push('Reddit requires a target Subreddit (without r/).')
  } else if (platform === 'pinterest') {
    if (draft.media.length === 0) errs.push('Pinterest requires an image or video Pin asset.')
    if (!draft.targetId.trim()) errs.push('Pinterest requires a Board ID.')
  } else if (platform === 'dribbble') {
    if (draft.media.length === 0) errs.push('Dribbble requires an image asset.')
    if (!draft.title.trim()) errs.push('Dribbble requires a shot title.')
  } else if (['wordpress', 'medium', 'devto', 'hashnode', 'listmonk'].includes(platform)) {
    if (!draft.title.trim()) errs.push(`${meta.label} requires a headline / email subject.`)
    if (!merged.trim()) errs.push(`${meta.label} requires article or campaign body content.`)
  } else if (meta.targetIdRequired && !draft.targetId.trim()) {
    errs.push(`${meta.label} requires ${meta.targetIdLabel || 'Target ID'}.`)
  } else if (draft.format === 'article' && !draft.linkUrl.trim() && ['facebook', 'linkedin', 'vk', 'lemmy', 'reddit'].includes(platform)) {
    errs.push(`${meta.label} link/article post requires a valid URL.`)
  } else if (meta.requiresMedia && draft.media.length === 0) {
    errs.push(`${meta.label} requires media.`)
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
  const [serverPlatforms, setServerPlatforms] = useState<ServerCapabilityItem[]>([])
  const [showAllPlatforms, setShowAllPlatforms] = useState(false)
  const [platformPickerSearch, setPlatformPickerSearch] = useState('')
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

  // Master Content, Shared Media & One-Click Multi-Platform AI State
  const [masterContent, setMasterContent] = useState('')
  const [sharedContentType, setSharedContentType] = useState<string>('auto')
  const [masterLinkUrl, setMasterLinkUrl] = useState('')
  const [aiKeywords, setAiKeywords] = useState('')
  const [aiCta, setAiCta] = useState('')
  const [aiObjective, setAiObjective] = useState('engagement')
  const [aiLanguage, setAiLanguage] = useState('English')
  const [preferredAiModel, setPreferredAiModel] = useState('auto')
  const [includeWebResearch, setIncludeWebResearch] = useState(false)
  const [aiOptions, setAiOptions] = useState<AiOptionModel[]>([])
  const [aiVariants, setAiVariants] = useState<Record<string, any>>({})
  const [aiCitations, setAiCitations] = useState<Array<{ title?: string; url: string; snippet?: string }>>([])
  const [aiStatusMessage, setAiStatusMessage] = useState<string | null>(null)
  const [generatingAll, setGeneratingAll] = useState(false)
  const [regeneratingPlatform, setRegeneratingPlatform] = useState<string | null>(null)
  const [formatCompatWarnings, setFormatCompatWarnings] = useState<string[]>([])
  const [validSubmissionOverride, setValidSubmissionOverride] = useState<string[] | null>(null)
  const [sharedMedia, setSharedMedia] = useState<MediaItem[]>([])
  const [mediaAssetId, setMediaAssetId] = useState<string | null>(null)
  const sharedMediaInputRef = useRef<HTMLInputElement>(null)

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
    api.get('/social/capabilities')
      .then((res) => {
        const list: ServerCapabilityItem[] = res.data?.platforms || res.data?.corePlatforms || []
        hydrateDynamicPlatformMeta(list)
        setServerPlatforms(list)
      })
      .catch(() => {})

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
    api.get('/ai/options')
      .then((r) => {
        if (Array.isArray(r.data?.models)) setAiOptions(r.data.models)
        const prefs = r.data?.preferences
        if (prefs?.aiLanguage) setAiLanguage(prefs.aiLanguage)
        if (prefs?.contentTone) setAiTone(prefs.contentTone)
        if (prefs?.preferredAiModel) setPreferredAiModel(prefs.preferredAiModel)
      })
      .catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const availablePlatformUniverse = useMemo(() => {
    const fromServer = serverPlatforms.map((s) => normalizePlatformId(s.platform))
    const fromAccounts = accounts.map((a) => normalizePlatformId(a.platform))
    return Array.from(new Set([...CORE_COMPOSER_PLATFORMS, ...fromAccounts, ...fromServer, ...UNIVERSAL_PLATFORM_IDS]))
  }, [serverPlatforms, accounts])

  const allPlatformTabs = useMemo(() => {
    const connectedIds = accounts.map((a) => normalizePlatformId(a.platform))
    const base = showAllPlatforms
      ? availablePlatformUniverse
      : Array.from(new Set([...CORE_COMPOSER_PLATFORMS, ...connectedIds, ...selectedPlatforms, activePlatform]))
    const q = platformPickerSearch.trim().toLowerCase()
    if (!q) return base
    return availablePlatformUniverse.filter((p) => {
      const m = getPlatformMeta(p)
      return p.includes(q) || m.label.toLowerCase().includes(q) || (m.category || '').toLowerCase().includes(q)
    })
  }, [accounts, selectedPlatforms, activePlatform, showAllPlatforms, availablePlatformUniverse, platformPickerSearch])

  const activeDraft = drafts[activePlatform] || createEmptyDraft(activePlatform)
  const activeMeta = getPlatformMeta(activePlatform)
  const activeAccounts = accounts.filter((a) => normalizePlatformId(a.platform) === activePlatform)
  const activeAccount = activeAccounts.find((a) => a._id === activeDraft.socialAccountId) || activeAccounts[0]

  const updateDraft = (
    platform: string,
    patch: Partial<PlatformDraft>,
    opts?: { variantOrigin?: VariantOrigin }
  ) => {
    setDrafts((prev) => {
      const cur = prev[platform] || createEmptyDraft(platform)
      const isContentEdit =
        patch.text !== undefined ||
        patch.description !== undefined ||
        patch.title !== undefined ||
        patch.hashtags !== undefined ||
        patch.tags !== undefined ||
        patch.linkUrl !== undefined ||
        patch.format !== undefined
      const resolvedOrigin: VariantOrigin =
        opts?.variantOrigin ??
        (isContentEdit ? 'user_edited' : cur.variantOrigin || 'manual')
      return {
        ...prev,
        [platform]: { ...cur, ...patch, variantOrigin: resolvedOrigin },
      }
    })
    setValidationBanner([])
    setValidSubmissionOverride(null)
  }

  const handleMasterContentChange = (value: string) => {
    setMasterContent(value)
    setAiTopic(value)
    setDrafts((prev) => {
      const next = { ...prev }
      for (const plt of Object.keys(next)) {
        if (next[plt]?.variantOrigin === 'ai_generated' || next[plt]?.variantOrigin === 'approved') {
          next[plt] = { ...next[plt], variantOrigin: 'stale' }
        }
      }
      return next
    })
  }

  const applySharedContentType = (fmt: string) => {
    setSharedContentType(fmt)
    if (fmt === 'auto') {
      setFormatCompatWarnings([])
      return
    }
    const targets = selectedPlatforms.length > 0 ? selectedPlatforms : [activePlatform]
    const warnings: string[] = []
    setDrafts((prev) => {
      const next = { ...prev }
      for (const plt of targets) {
        const compat = validateFormatCompatibility(plt, fmt)
        if (compat.supported) {
          next[plt] = { ...(next[plt] || createEmptyDraft(plt)), format: fmt }
        } else if (compat.reason) {
          warnings.push(compat.reason)
        }
      }
      return next
    })
    setFormatCompatWarnings(warnings)
    if (warnings.length > 0) {
      toast.warning(`${warnings.length} platform(s) cannot use "${fmt}" — their existing format was kept.`)
    }
  }

  const handleSharedMediaSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const incoming: MediaItem[] = []
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(file.name)
      const isDoc = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
      const kind: MediaItem['kind'] = isVideo ? 'video' : isDoc ? 'document' : 'image'
      incoming.push({
        id: `shared-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        url: URL.createObjectURL(file),
        kind,
        name: file.name,
        size: file.size,
      })
    }
    if (incoming.length === 0) return

    setSharedMedia(incoming)
    setMediaAssetId(null)

    const primaryKind = incoming[0].kind
    const targets = selectedPlatforms.length > 0 ? selectedPlatforms : [activePlatform]
    const warnings: string[] = []
    let appliedCount = 0

    setDrafts((prev) => {
      const next = { ...prev }
      for (const plt of targets) {
        const meta = getPlatformMeta(plt)
        const cur = next[plt] || createEmptyDraft(plt)
        if (plt === 'youtube' && primaryKind !== 'video') {
          warnings.push(`YouTube only accepts video files via API ("${incoming[0].name}" was skipped for YouTube).`)
          continue
        }
        if (primaryKind === 'document' && !meta.formats.includes('document')) {
          warnings.push(`${meta.label} does not support PDF document posts (Supported formats: ${meta.formats.join(', ')}).`)
          continue
        }
        if (primaryKind === 'image' && !meta.formats.some((f) => ['image', 'carousel', 'article'].includes(f))) {
          warnings.push(`${meta.label} does not support standalone image uploads (Supported: ${meta.formats.join(', ')}).`)
          continue
        }
        const maxSize = primaryKind === 'image' && meta.maxImageBytes ? meta.maxImageBytes : meta.maxMediaBytes
        if (incoming[0].size && maxSize && incoming[0].size > maxSize) {
          warnings.push(`"${incoming[0].name}" (${formatBytes(incoming[0].size)}) exceeds ${meta.label}'s limit (${formatBytes(maxSize)}).`)
          continue
        }
        const allowMulti = plt === 'instagram' && (cur.format === 'carousel' || incoming.length > 1)
        const nextMedia = allowMulti ? incoming.slice(0, 10) : [incoming[0]]
        let nextFormat = cur.format
        if (incoming.length > 1 && plt === 'instagram') nextFormat = 'carousel'
        else if (primaryKind === 'video' && (cur.format === 'text' || cur.format === 'image')) nextFormat = 'video'
        else if (primaryKind === 'image' && cur.format === 'text') nextFormat = 'image'
        else if (primaryKind === 'document') nextFormat = 'document'
        next[plt] = { ...cur, media: nextMedia, format: nextFormat }
        appliedCount++
      }
      return next
    })

    setFormatCompatWarnings(warnings)
    if (appliedCount > 0) {
      toast.success(`Shared asset attached to ${appliedCount} compatible platform(s) — uploaded once at publish time.`)
    }
    if (warnings.length > 0) {
      toast.warning(warnings[0])
    }
  }

  const applyAiVariantToPlatform = (plt: string, v: any, forceReplace = false): boolean => {
    if (!v) return false
    const meta = getPlatformMeta(plt)
    const existing = drafts[plt] || createEmptyDraft(plt)
    const hasManualContent = Boolean(existing.text?.trim() || existing.title?.trim() || existing.description?.trim())
    if (!forceReplace && existing.variantOrigin === 'user_edited' && hasManualContent) {
      return false
    }
    const resolvedBody = plt === 'youtube'
      ? (v.description || v.caption || v.text || '')
      : (v.caption || v.text || v.description || '')
    const supportsHash = (meta.maxHashtags ?? 0) > 0
    const resolvedHashtags = supportsHash
      ? (v.hashtagsText || (Array.isArray(v.hashtags) ? v.hashtags.map((h: string) => `#${String(h).replace(/^#/, '')}`).join(' ') : ''))
      : ''
    const supportsTags = Boolean(meta.supports?.tags || meta.maxTagCount)
    const resolvedTags = supportsTags
      ? (v.tagsText || (Array.isArray(v.tags) ? v.tags.join(', ') : Array.isArray(v.keywords) ? v.keywords.join(', ') : ''))
      : ''
    const supportsLinks = Boolean(meta.supports?.links || existing.format === 'article')

    updateDraft(
      plt,
      {
        text: resolvedBody,
        ...(plt === 'youtube' ? { description: resolvedBody } : {}),
        ...(v.title ? { title: v.title } : {}),
        ...(resolvedHashtags ? { hashtags: resolvedHashtags } : {}),
        ...(resolvedTags ? { tags: resolvedTags } : {}),
        ...(masterLinkUrl.trim() && supportsLinks && !existing.linkUrl ? { linkUrl: masterLinkUrl.trim() } : {}),
        qualityScore: typeof v.validation?.qualityScore === 'number' ? v.validation.qualityScore : undefined,
        qualityWarnings: Array.isArray(v.validation?.warnings) ? v.validation.warnings : [],
        qualityRecommendations: Array.isArray(v.validation?.recommendations) ? v.validation.recommendations : [],
      },
      { variantOrigin: 'ai_generated' }
    )
    return true
  }

  const generateAllPlatformsAi = async () => {
    const promptText = (masterContent || aiTopic).trim()
    if (!promptText) {
      toast.error('Enter Master Content / Brief before generating all platform variants.')
      return
    }
    const targets = selectedPlatforms.length > 0 ? selectedPlatforms : [activePlatform]
    setGeneratingAll(true)
    setAiStatusMessage('Orchestrating Research, SEO & Platform Formatting via centralized AI router…')
    try {
      const firstMedia = sharedMedia[0] || drafts[activePlatform]?.media?.[0]
      const res = await api.post('/ai/generate-all', {
        masterContent: promptText,
        platforms: targets,
        contentType: sharedContentType !== 'auto' ? sharedContentType : drafts[activePlatform]?.format,
        mediaMeta: firstMedia ? { kind: firstMedia.kind, name: firstMedia.name, size: firstMedia.size } : undefined,
        keywords: aiKeywords.split(',').map((s) => s.trim()).filter(Boolean),
        language: aiLanguage,
        tone: aiTone,
        objective: aiObjective,
        cta: aiCta.trim() || undefined,
        linkUrl: masterLinkUrl.trim() || undefined,
        includeWebResearch,
        preferredModel: preferredAiModel !== 'auto' ? preferredAiModel : undefined,
      })

      const data = res.data || {}
      const variants = data.variants || {}
      setAiVariants(variants)
      setAiCitations(Array.isArray(data.citations) ? data.citations : [])
      setAiStatusMessage(
        data.statusMessage ||
        `Generated via ${data.provider || 'AI router'} (${data.model || 'auto'})${data.fallbackUsed ? ' — automatic fallback used' : ''}`
      )

      let applied = 0
      const preserved: string[] = []
      for (const plt of Object.keys(variants)) {
        const ok = applyAiVariantToPlatform(plt, variants[plt], false)
        if (ok) applied++
        else preserved.push(getPlatformLabel(plt))
      }

      if (preserved.length > 0) {
        toast.info(`Generated ${applied} variant(s). Preserved manual edits on: ${preserved.join(', ')} (click "Apply AI" per tab to overwrite).`)
      } else {
        toast.success(`Generated tailored content for ${applied} platform(s)!`)
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Multi-platform AI generation failed.'
      setAiStatusMessage(msg)
      toast.error(msg)
    } finally {
      setGeneratingAll(false)
    }
  }

  const regenerateOnePlatform = async (plt: string) => {
    const promptText = (masterContent || aiTopic || drafts[plt]?.text || '').trim()
    if (!promptText) {
      toast.error('Enter Master Content or a post topic first.')
      return
    }
    setRegeneratingPlatform(plt)
    try {
      const res = await api.post('/ai/regenerate-platform', {
        platform: plt,
        masterContent: promptText,
        contentType: drafts[plt]?.format,
        keywords: aiKeywords.split(',').map((s) => s.trim()).filter(Boolean),
        language: aiLanguage,
        tone: aiTone,
        cta: aiCta.trim() || undefined,
        linkUrl: (drafts[plt]?.linkUrl || masterLinkUrl || '').trim() || undefined,
        includeWebResearch,
        preferredModel: preferredAiModel !== 'auto' ? preferredAiModel : undefined,
      })
      const variant = res.data?.variant
      if (!variant) throw new Error('Empty variant returned')
      setAiVariants((prev) => ({ ...prev, [plt]: variant }))
      applyAiVariantToPlatform(plt, variant, true)
      setAiStatusMessage(res.data?.statusMessage || `${getPlatformLabel(plt)} regenerated via ${res.data?.model || 'router'}.`)
      toast.success(`Regenerated ${getPlatformLabel(plt)} variant!`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to regenerate ${getPlatformLabel(plt)}.`)
    } finally {
      setRegeneratingPlatform(null)
    }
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
    setValidSubmissionOverride(null)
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
          ? { ...target, description: sourceText, text: sourceText, variantOrigin: 'user_edited' }
          : { ...target, text: sourceText, variantOrigin: 'user_edited' }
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
    await runSubmit(targets)
  }

  const runSubmit = async (targets: string[]) => {
    if (targets.length === 0) return
    setPublishResults([])

    // 1. Validate EVERY selected platform & format compatibility (unless saving as draft)
    if (publishMode !== 'draft') {
      const allErrors: string[] = []
      const validTargets: string[] = []
      for (const plt of targets) {
        const d = drafts[plt] || createEmptyDraft(plt)
        const pltErrs: string[] = []
        const compat = validateFormatCompatibility(plt, d.format)
        if (!compat.supported && compat.reason) {
          pltErrs.push(compat.reason)
        }
        pltErrs.push(...validateDraft(plt, d))
        if (pltErrs.length > 0) {
          allErrors.push(...pltErrs)
        } else {
          validTargets.push(plt)
        }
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
        setValidSubmissionOverride(validTargets.length > 0 && validTargets.length < targets.length ? validTargets : null)
        toast.error(allErrors[0], { description: allErrors.length > 1 ? `+${allErrors.length - 1} more issue(s)` : undefined })
        return
      }
    }

    setValidationBanner([])
    setValidSubmissionOverride(null)
    setPublishing(true)
    const controller = new AbortController()
    abortControllerRef.current = controller

    const results: PlatformResult[] = []
    const uploadedFileCache = new Map<File, { url: string; publicId?: string; fingerprint?: string; kind: MediaItem['kind']; mimeType: string; bytes: number; name: string }>()
    const uploadedCoverCache = new Map<File, string>()

    try {
      // Single-target YouTube Publish Now with a local video keeps the direct resumable endpoint with recordPost=true (1 post credit)
      if (targets.length === 1 && targets[0] === 'youtube' && publishMode === 'now') {
        const draft = drafts.youtube || createEmptyDraft('youtube')
        const localVideo = draft.media.find((m) => m.file && m.kind === 'video')
        if (localVideo?.file) {
          const mergedBody = mergeWithHashtags(draft.description || draft.text, draft.hashtags)
          const tagList = Array.from(new Set([
            ...draft.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
            ...selectedCampaignTags,
          ]))
          let resolvedCoverUrl = draft.coverUrl.trim() || null
          if (draft.coverFile) {
            setUploadStatus({
              platform: 'youtube',
              fileName: draft.coverFile.name,
              progress: { uploadedBytes: 0, totalBytes: draft.coverFile.size, percent: 0, phase: 'preparing' },
            })
            const coverUp = await uploadMediaDirectToCloudinary(draft.coverFile, {
              signal: controller.signal,
              onProgress: (p) => setUploadStatus({ platform: 'youtube', fileName: draft.coverFile!.name, progress: p }),
            })
            resolvedCoverUrl = coverUp.url
          }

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
          const singleRes: PlatformResult = {
            platform: 'youtube',
            status: 'published',
            id: ytRes.externalId,
            url: ytRes.url,
            message: ytRes.duplicateFound
              ? 'Already uploaded (duplicate prevented — existing YouTube video linked).'
              : `Uploaded to YouTube${ytRes.thumbnailSet ? ' with custom thumbnail' : ''}${ytRes.thumbnailError ? ` (thumbnail warning: ${ytRes.thumbnailError})` : ''}.`,
          }
          setPublishResults([singleRes])
          setDrafts((prev) => ({
            ...prev,
            youtube: { ...createEmptyDraft('youtube'), socialAccountId: prev.youtube?.socialAccountId || '' },
          }))
          toast.success('Uploaded to YouTube!')
          return
        }
      }

      // Multi-platform OR scheduled/queue/draft OR non-YouTube:
      // Upload shared files ONCE, register MediaAsset ONCE, build ONE master Post (1 credit total!)
      const preparedTargets: string[] = []
      const platformConfigs: Record<string, any> = {}
      const userEditedVariants: Record<string, any> = {}
      const approvedPayloads: Record<string, any> = {}
      let registeredMediaAssetId: string | null = mediaAssetId

      const ensureFileUploadedOnce = async (file: File, kind: MediaItem['kind'], plt: string) => {
        const cached = uploadedFileCache.get(file)
        if (cached) return cached
        setUploadStatus({
          platform: plt,
          fileName: file.name,
          progress: { uploadedBytes: 0, totalBytes: file.size, percent: 0, phase: 'preparing' },
        })
        const uploaded = await uploadMediaDirectToCloudinary(file, {
          signal: controller.signal,
          onProgress: (p) => setUploadStatus({ platform: plt, fileName: file.name, progress: p }),
        })
        const fp = await computeFileFingerprint(file).catch(() => `${file.name}:${file.size}:${file.lastModified}`)
        const meta = {
          url: uploaded.url,
          publicId: uploaded.publicId,
          fingerprint: fp,
          kind,
          mimeType: file.type || (kind === 'video' ? 'video/mp4' : kind === 'document' ? 'application/pdf' : 'image/jpeg'),
          bytes: uploaded.bytes || file.size,
          name: file.name,
        }
        uploadedFileCache.set(file, meta)
        if (!registeredMediaAssetId) {
          const assetRes = await api.post('/media/register-asset', {
            fingerprint: fp,
            fileName: file.name,
            mimeType: meta.mimeType,
            kind,
            bytes: meta.bytes,
            masterUrl: uploaded.url,
            cloudinaryPublicId: uploaded.publicId,
          }).catch(() => null)
          if (assetRes?.data?.asset?._id) {
            registeredMediaAssetId = assetRes.data.asset._id
            setMediaAssetId(registeredMediaAssetId)
          }
        }
        return meta
      }

      for (const plt of targets) {
        const draft = drafts[plt] || createEmptyDraft(plt)
        const label = getPlatformLabel(plt)
        try {
          const mergedBody = mergeWithHashtags(plt === 'youtube' ? (draft.description || draft.text) : draft.text, draft.hashtags)
          const tagList = Array.from(new Set([
            ...draft.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
            ...selectedCampaignTags,
          ]))

          // Upload cover file once if provided
          let resolvedCoverUrl = draft.coverUrl.trim() || null
          if (draft.coverFile) {
            const cachedCover = uploadedCoverCache.get(draft.coverFile)
            if (cachedCover) {
              resolvedCoverUrl = cachedCover
            } else {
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
              uploadedCoverCache.set(draft.coverFile, coverUp.url)
            }
          }

          // Multi-platform immediate YouTube video: upload via resumable endpoint with recordPost:false so master Post still uses only 1 credit
          const localVideo = draft.media.find((m) => m.file && m.kind === 'video')
          let preUploadedFields: Record<string, any> = {}
          const resolvedMediaUrls: string[] = []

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
                recordPost: false,
              },
              {
                signal: controller.signal,
                onProgress: (p) => setUploadStatus({ platform: 'youtube', fileName: localVideo.file!.name, progress: p }),
              }
            )
            preUploadedFields = {
              preUploadedVideoId: ytRes.externalId,
              preUploadedVideoUrl: ytRes.url,
              preUploadedThumbnailSet: ytRes.thumbnailSet,
              preUploadedDuplicateFound: ytRes.duplicateFound,
            }
            if (ytRes.url) resolvedMediaUrls.push(ytRes.url)
          } else {
            for (const item of draft.media) {
              if (item.remoteUrl) {
                resolvedMediaUrls.push(item.remoteUrl)
              } else if (item.file) {
                const up = await ensureFileUploadedOnce(item.file, item.kind, plt)
                resolvedMediaUrls.push(up.url)
              }
            }
          }

          const configObj = {
            platform: plt,
            postType: draft.format,
            isShort: plt === 'youtube' && draft.format === 'short',
            contentText: mergedBody || draft.title || '(Media post)',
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
            mediaUrls: resolvedMediaUrls,
            mediaUrl: resolvedMediaUrls[0] || null,
            variantSource: draft.variantOrigin || 'manual',
            ...preUploadedFields,
          }

          platformConfigs[plt] = configObj
          if (draft.variantOrigin === 'user_edited') {
            userEditedVariants[plt] = {
              text: draft.text,
              description: draft.description,
              title: draft.title,
              hashtags: draft.hashtags,
              tags: draft.tags,
              linkUrl: draft.linkUrl,
            }
          }
          approvedPayloads[plt] = {
            ...configObj,
            approvedAt: new Date().toISOString(),
          }
          preparedTargets.push(plt)
        } catch (prepErr: any) {
          results.push({
            platform: plt,
            status: 'failed',
            message: prepErr?.response?.data?.message || prepErr?.message || `Media preparation failed for ${label}.`,
          })
        }
      }

      setUploadStatus(null)

      if (preparedTargets.length === 0) {
        setPublishResults(results)
        toast.error(results[0]?.message || 'Could not prepare any destination.')
        return
      }

      const primaryPlt = preparedTargets[0]
      const primaryCfg = platformConfigs[primaryPlt]
      const allMediaUrls = Array.from(new Set(preparedTargets.flatMap((p) => platformConfigs[p]?.mediaUrls || [])))

      const masterPayload = {
        platform: primaryPlt,
        platforms: preparedTargets,
        content: masterContent.trim() || primaryCfg.contentText || primaryCfg.title || '(Media post)',
        masterContent: masterContent.trim() || undefined,
        postType: primaryCfg.postType,
        isShort: primaryCfg.isShort,
        title: primaryCfg.title,
        description: primaryCfg.description,
        tags: primaryCfg.tags,
        privacyStatus: primaryCfg.privacyStatus,
        categoryId: primaryCfg.categoryId,
        playlistId: primaryCfg.playlistId,
        selfDeclaredMadeForKids: primaryCfg.selfDeclaredMadeForKids,
        shareToFeed: primaryCfg.shareToFeed,
        coverUrl: primaryCfg.coverUrl,
        coverTimestampMs: primaryCfg.coverTimestampMs,
        disableComment: primaryCfg.disableComment,
        disableDuet: primaryCfg.disableDuet,
        disableStitch: primaryCfg.disableStitch,
        linkUrl: primaryCfg.linkUrl,
        targetId: primaryCfg.targetId,
        socialAccountId: primaryCfg.socialAccountId,
        mediaUrl: allMediaUrls[0] || null,
        mediaUrls: allMediaUrls,
        mediaAssetId: registeredMediaAssetId || undefined,
        aiVariants: Object.keys(aiVariants).length > 0 ? aiVariants : undefined,
        userEditedVariants: Object.keys(userEditedVariants).length > 0 ? userEditedVariants : undefined,
        approvedPayloads,
        platformConfigs,
        timezone: timeZone,
        scheduledFor: publishMode === 'schedule' ? scheduledUtcPreview : undefined,
        status: publishMode === 'schedule' ? 'scheduled' : publishMode === 'draft' ? 'draft' : 'queued',
      }

      const createRes = await api.post('/posts', masterPayload)
      const createdPostId = createRes.data?.post?._id
      const succeededPlatforms: string[] = []

      if (publishMode === 'now' && createdPostId) {
        const pubRes = await api.post(`/posts/${createdPostId}/publish`)
        const perPlatform: Array<{ platform: string; status: string; postId?: string; externalId?: string; url?: string; error?: string; message?: string }> =
          Array.isArray(pubRes.data?.platformResults) ? pubRes.data.platformResults : []

        for (const plt of preparedTargets) {
          const label = getPlatformLabel(plt)
          const match = perPlatform.find((r) => normalizePlatformId(r.platform) === plt)
          if (match) {
            const ok = match.status === 'published' || match.status === 'accepted' || match.status === 'processing'
            if (ok) succeededPlatforms.push(plt)
            results.push({
              platform: plt,
              status: ok ? 'published' : 'failed',
              id: match.postId || match.externalId || null,
              url: match.url || null,
              message: match.message || match.error || (ok ? `Published to ${label}.` : `Failed on ${label}.`),
            })
          } else {
            succeededPlatforms.push(plt)
            results.push({
              platform: plt,
              status: 'published',
              id: pubRes.data?.postId || null,
              url: pubRes.data?.url || null,
              message: pubRes.data?.message || `Published to ${label}.`,
            })
          }
        }
      } else {
        for (const plt of preparedTargets) {
          const label = getPlatformLabel(plt)
          succeededPlatforms.push(plt)
          if (publishMode === 'schedule') {
            results.push({
              platform: plt,
              status: 'scheduled',
              id: createdPostId,
              message: `Scheduled for ${formatInTimeZone(scheduledUtcPreview, timeZone)} (${timeZone}).`,
            })
          } else if (publishMode === 'draft') {
            results.push({ platform: plt, status: 'draft', id: createdPostId, message: `Saved in master draft (${label}).` })
          } else {
            results.push({ platform: plt, status: 'queued', id: createdPostId, message: `Added to ${label} queue (1 post credit).` })
          }
        }
      }

      if (succeededPlatforms.length > 0) {
        setDrafts((prev) => {
          const next = { ...prev }
          for (const plt of succeededPlatforms) {
            next[plt] = {
              ...createEmptyDraft(plt),
              socialAccountId: prev[plt]?.socialAccountId || '',
              targetId: plt === 'facebook' ? (prev.facebook?.targetId || '') : '',
            }
          }
          return next
        })
      }

      setPublishResults(results)
      const okCount = results.filter((r) => r.status !== 'failed').length
      const failCount = results.filter((r) => r.status === 'failed').length
      if (okCount > 0 && failCount === 0) {
        toast.success(`Completed for ${okCount} platform${okCount > 1 ? 's' : ''} (1 master post credit used)!`)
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

      {/* Unified Master Studio Hub: Write Once, Upload Once, Generate All Platforms */}
      <Card className="border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Wand2 className="h-4 w-4 text-primary" />
                Unified Master Brief &amp; Shared Media Hub
              </CardTitle>
              <CardDescription className="text-xs">
                Write your core idea once and attach shared media once. Click Generate All Platform Content to create tailored SEO variants — manual edits per platform are never overwritten silently.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {aiOptions && aiOptions.length > 0 && (
                <Select value={preferredAiModel} onValueChange={setPreferredAiModel}>
                  <SelectTrigger className="h-8 text-xs w-44 bg-background">
                    <SelectValue placeholder="Model: Auto Router" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto Router (Free-first)</SelectItem>
                    {aiOptions.slice(0, 20).map((m) => (
                      <SelectItem key={`${m.providerId}:${m.id}`} value={m.id}>
                        {m.displayName || m.id} ({m.providerId})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs gap-1.5 font-semibold"
                onClick={generateAllPlatformsAi}
                disabled={generatingAll}
              >
                {generatingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                Generate All Platform Content
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs">Master Content / Core Idea (Source Brief)</Label>
                <Textarea
                  rows={3}
                  value={masterContent}
                  onChange={(e) => handleMasterContentChange(e.target.value)}
                  placeholder="Describe your announcement, product update, story, or key message once…"
                  className="text-sm bg-background resize-y"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <Label className="text-[11px]">Content Type</Label>
                  <Select value={sharedContentType} onValueChange={applySharedContentType}>
                    <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Platform Default</SelectItem>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="reel">Reel</SelectItem>
                      <SelectItem value="short">YouTube Short</SelectItem>
                      <SelectItem value="carousel">Carousel</SelectItem>
                      <SelectItem value="document">Document (PDF)</SelectItem>
                      <SelectItem value="article">Article / Link</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Target Keywords</Label>
                  <Input
                    value={aiKeywords}
                    onChange={(e) => setAiKeywords(e.target.value)}
                    placeholder="saas, ai workflow, marketing"
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Tone &amp; Language</Label>
                  <div className="flex gap-1.5">
                    <Select value={aiTone} onValueChange={setAiTone}>
                      <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Professional">Professional</SelectItem>
                        <SelectItem value="Educational">Educational</SelectItem>
                        <SelectItem value="Conversational">Conversational</SelectItem>
                        <SelectItem value="Persuasive">Persuasive</SelectItem>
                        <SelectItem value="Storytelling">Storytelling</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={aiLanguage}
                      onChange={(e) => setAiLanguage(e.target.value)}
                      placeholder="English"
                      className="h-8 text-xs w-24 bg-background"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">CTA / Objective</Label>
                  <Input
                    value={aiCta}
                    onChange={(e) => setAiCta(e.target.value)}
                    placeholder="e.g. Try Cortex AI free"
                    className="h-8 text-xs bg-background"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <LinkIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <Input
                    value={masterLinkUrl}
                    onChange={(e) => setMasterLinkUrl(e.target.value)}
                    placeholder="Optional shared link URL (applied to link-capable platforms)"
                    className="h-7 text-xs bg-background"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <Checkbox
                    checked={includeWebResearch}
                    onCheckedChange={(v) => setIncludeWebResearch(Boolean(v))}
                  />
                  Include live web research (Tavily)
                </label>
              </div>
            </div>

            {/* Shared One-Click Asset Dropzone */}
            <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-foreground">Shared Master Media</p>
                  <p className="text-[11px] text-muted-foreground">
                    Upload once to distribute across all compatible selected platforms.
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1 shrink-0" onClick={() => sharedMediaInputRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" />
                  Select Asset
                </Button>
                <input
                  ref={sharedMediaInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  accept="image/*,video/*,application/pdf"
                  onChange={(e) => {
                    handleSharedMediaSelected(e.target.files)
                    e.target.value = ''
                  }}
                />
              </div>

              {sharedMedia.length > 0 ? (
                <div className="space-y-1.5">
                  {sharedMedia.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5 text-xs">
                      {item.kind === 'image' ? (
                        <img src={item.url} alt={item.name} className="h-8 w-8 rounded object-cover shrink-0 border" />
                      ) : item.kind === 'video' ? (
                        <div className="h-8 w-8 rounded bg-black text-white flex items-center justify-center shrink-0"><Video className="h-4 w-4" /></div>
                      ) : (
                        <div className="h-8 w-8 rounded bg-sky-500/15 text-sky-600 flex items-center justify-center shrink-0"><FileText className="h-4 w-4" /></div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{item.name}</p>
                        <p className="text-[10px] text-muted-foreground capitalize">{item.kind}{item.size ? ` · ${formatBytes(item.size)}` : ''}</p>
                      </div>
                    </div>
                  ))}
                  {sharedMedia.length > 3 && (
                    <p className="text-[10px] text-muted-foreground">+{sharedMedia.length - 3} more file(s) attached</p>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-muted-foreground rounded-md border border-border/50 bg-background/60 px-2.5 py-3 text-center">
                  No shared asset yet — or attach platform-specific media below.
                </div>
              )}

              {aiStatusMessage && (
                <p className="text-[11px] text-muted-foreground bg-muted/60 rounded px-2 py-1.5 border border-border/50">
                  {aiStatusMessage}
                </p>
              )}
              {aiCitations.length > 0 && (
                <div className="text-[10px] text-muted-foreground space-y-0.5">
                  <span className="font-semibold">Research Sources:</span>
                  {aiCitations.slice(0, 3).map((c, idx) => (
                    <a key={idx} href={c.url} target="_blank" rel="noreferrer" className="block truncate underline text-primary">
                      {c.title || c.url}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {formatCompatWarnings.length > 0 && (
            <div className="rounded-lg border border-amber-300/70 bg-amber-50/80 dark:border-amber-500/30 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Platform Capability Notice
              </p>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {formatCompatWarnings.map((w, idx) => <li key={idx}>{w}</li>)}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 1: Unified Platform Selector (Radio active tab + multi-publish checkboxes) */}
      <Card className="border bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">
                1. Select Platform &amp; Configure Destinations ({availablePlatformUniverse.length} Registered Adapters)
              </CardTitle>
              <CardDescription className="text-xs">
                All connected platforms appear automatically. Click a card to edit fields &amp; preview; check destinations to include in this 1-credit post.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={platformPickerSearch}
                onChange={(e) => setPlatformPickerSearch(e.target.value)}
                placeholder="Search 32+ platforms…"
                className="h-7 w-40 text-xs bg-background"
              />
              <Button
                type="button"
                variant={showAllPlatforms ? 'default' : 'outline'}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setShowAllPlatforms((s) => !s)}
              >
                {showAllPlatforms ? 'Show Connected + Core' : `Show All (${availablePlatformUniverse.length})`}
              </Button>
              {selectedPlatforms.length > 1 && (
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={copyTextToSelected}>
                  <Copy className="h-3 w-3" />
                  Copy Text to Selected ({selectedPlatforms.length})
                </Button>
              )}
            </div>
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
        <div className="rounded-xl border border-red-300 bg-red-50/90 dark:border-red-500/40 dark:bg-red-950/35 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-red-800 dark:text-red-300 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4" />
              Please fix these issues before publishing:
            </p>
            {validSubmissionOverride && validSubmissionOverride.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs border-red-400 bg-background hover:bg-red-100/60 dark:hover:bg-red-900/30"
                onClick={() => runSubmit(validSubmissionOverride)}
              >
                Skip Invalid &amp; Submit {validSubmissionOverride.map(getPlatformLabel).join(', ')}
              </Button>
            )}
          </div>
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CardTitle className="text-base">{activeMeta.label} Configuration</CardTitle>
                      {activeDraft.variantOrigin && activeDraft.variantOrigin !== 'manual' && (
                        <Badge
                          variant={activeDraft.variantOrigin === 'stale' ? 'destructive' : 'secondary'}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {activeDraft.variantOrigin === 'ai_generated'
                            ? 'AI Variant'
                            : activeDraft.variantOrigin === 'user_edited'
                              ? 'User Edited'
                              : activeDraft.variantOrigin === 'approved'
                                ? 'Approved'
                                : 'Outdated'}
                        </Badge>
                      )}
                      {typeof activeDraft.qualityScore === 'number' && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 gap-1">
                          <ShieldCheck className="h-3 w-3 text-emerald-600" />
                          SEO/QA {activeDraft.qualityScore}/100
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">{activeMeta.description}</CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {aiVariants[activePlatform] && activeDraft.variantOrigin === 'user_edited' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        applyAiVariantToPlatform(activePlatform, aiVariants[activePlatform], true)
                        toast.success(`Applied latest AI variant to ${activeMeta.label}`)
                      }}
                    >
                      Apply Latest AI
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    disabled={regeneratingPlatform === activePlatform}
                    onClick={() => regenerateOnePlatform(activePlatform)}
                  >
                    {regeneratingPlatform === activePlatform
                      ? <Loader2 className="h-3 w-3 animate-spin" />
                      : <RefreshCw className="h-3 w-3" />}
                    Regenerate {activeMeta.label}
                  </Button>
                  {!accounts.some((a) => normalizePlatformId(a.platform) === activePlatform) && (
                    <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                      <Link to="/dashboard/connect">Connect {activeMeta.label}</Link>
                    </Button>
                  )}
                </div>
              </div>
              {(activeDraft.variantOrigin === 'stale' || (activeDraft.qualityWarnings?.length || 0) > 0) && (
                <div className="mt-2 rounded-md border border-amber-300/60 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-950/25 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-0.5">
                  {activeDraft.variantOrigin === 'stale' && (
                    <p>Master Content changed after this AI variant was generated. Click Regenerate {activeMeta.label} if you want to refresh it.</p>
                  )}
                  {activeDraft.qualityWarnings?.map((w, i) => <p key={i}>• {w}</p>)}
                </div>
              )}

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

              {activePlatform !== 'facebook' && activeAccounts.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs">{activeMeta.label} Account</Label>
                  <Select value={activeDraft.socialAccountId || activeAccounts[0]._id} onValueChange={(v) => updateDraft(activePlatform, { socialAccountId: v })}>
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

              {!['facebook', 'linkedin'].includes(activePlatform) && (activeMeta.targetIdLabel || activeMeta.supports?.targetId) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    {activeMeta.targetIdLabel || 'Target Destination ID'} {activeMeta.targetIdRequired ? '(Required)' : '(Optional)'}
                  </Label>
                  <Input
                    value={activeDraft.targetId}
                    onChange={(e) => updateDraft(activePlatform, { targetId: e.target.value })}
                    placeholder={activeMeta.targetIdPlaceholder || 'Enter subreddit, board ID, channel ID, or blog ID'}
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

              {/* Title Field (YouTube, LinkedIn docs/articles, Reddit, Pinterest, Blogs, Newsletters, Dribbble, TikTok Photo) */}
              {(activeMeta.supports?.title || Boolean(activeMeta.maxTitleChars) || activeDraft.format === 'article' || (activePlatform === 'tiktok' && activeDraft.format === 'image')) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">
                      {activePlatform === 'youtube' ? 'Video Title (Required, SEO-friendly)' : `${activeMeta.label} Title / Headline`}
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
                    placeholder={activePlatform === 'youtube' ? 'e.g. How to Automate Social Media Workflows in 2026' : `Enter compelling ${activeMeta.label} headline…`}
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
                        : activeMeta.supports?.markdown
                          ? 'Article / Campaign Markdown Body'
                          : 'Post Text'}
                  </Label>
                  <span className={cn('text-[11px] font-mono', overLimit ? 'text-destructive font-semibold' : 'text-muted-foreground')}>
                    {mergedCounterLen.toLocaleString()} / {activeMeta.maxTextChars.toLocaleString()} chars
                  </span>
                </div>
                <Textarea
                  rows={activePlatform === 'youtube' || activeMeta.supports?.markdown ? 6 : 5}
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

              {/* Topic Tags (Blogs, Pinterest, Dribbble, Newsletters, etc. when not YouTube inline block) */}
              {activePlatform !== 'youtube' && (activeMeta.supports?.tags || Boolean(activeMeta.maxTagCount)) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Topic Tags (comma-separated{activeMeta.maxTagCount ? `, up to ${activeMeta.maxTagCount}` : ''})</Label>
                  <Input
                    value={activeDraft.tags}
                    onChange={(e) => updateDraft(activePlatform, { tags: e.target.value })}
                    placeholder="saas, automation, engineering"
                    className="h-9 text-xs bg-background"
                  />
                </div>
              )}

              {/* Hashtags (only for hashtag-capable platforms) */}
              {(activeMeta.maxHashtags > 0 || activeMeta.supports?.hashtags) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Hashtags (kept separate so copy stays clean)</Label>
                  <Input
                    value={activeDraft.hashtags}
                    onChange={(e) => updateDraft(activePlatform, { hashtags: e.target.value })}
                    placeholder="#marketing #automation #contentcreator"
                    className="h-9 text-xs bg-background"
                  />
                </div>
              )}

              {/* Link / Article / Canonical URL */}
              {(activeDraft.format === 'article' || activeMeta.supports?.links || ['facebook', 'linkedin'].includes(activePlatform)) && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Link / Canonical URL {activeDraft.format === 'article' ? '(Recommended/Required)' : '(Optional)'}</Label>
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
                      {PLATFORM_CAPABILITY_MATRIX_INFO[activePlatform]?.aspectRatios && (
                        <> Recommended ratios: {Object.entries(PLATFORM_CAPABILITY_MATRIX_INFO[activePlatform].aspectRatios).map(([k, v]) => `${k}: ${v}`).join(' · ')}.</>
                      )}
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
                      onChange={(e) => {
                        handleCoverFile(e.target.files?.[0] || null)
                        e.target.value = ''
                      }}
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
