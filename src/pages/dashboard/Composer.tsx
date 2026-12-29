import { useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import {
  Loader2,
  Sparkles,
  Send,
  Clock,
  CheckCircle,
  AlertCircle,
  Linkedin,
  Twitter,
  Youtube,
  Facebook,
  Instagram,
  Share2,
  Image as ImageIcon,
  FileText,
  Link as LinkIcon,
  Upload,
  X,
  FileUp,
  Video,
  Globe,
  Search,
  Plus,
  Layers,
  FileSignature,
  Tag,
  Trash2,
  Eye,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Account {
  _id: string
  platform: string
  platformUsername: string
  name?: string
  picture?: string
}

interface ContentSet {
  _id: string
  name: string
  content: string
  tags?: string[]
  mediaUrls?: string[]
}

interface SignatureItem {
  _id: string
  name: string
  content: string
  isDefault?: boolean
}

interface TagItem {
  _id: string
  name: string
  color: string
}

interface LibraryAsset {
  _id: string
  url: string
  title?: string
  resourceType: string
}

const CHAR_LIMITS: Record<string, number> = {
  x: 280,
  bluesky: 300,
  farcaster: 320,
  threads: 500,
  mastodon: 500,
  pinterest: 800,
  discord: 2000,
  instagram: 2200,
  tiktok: 2200,
  linkedin: 3000,
  youtube: 5000,
  facebook: 63206,
}

function PlatformIcon({ platform, className = 'h-4 w-4' }: { platform: string; className?: string }) {
  const p = platform.toLowerCase()
  if (p === 'linkedin') return <Linkedin className={cn(className, 'text-blue-500')} />
  if (p === 'youtube') return <Youtube className={cn(className, 'text-red-500')} />
  if (p === 'facebook') return <Facebook className={cn(className, 'text-blue-600')} />
  if (p === 'instagram') return <Instagram className={cn(className, 'text-pink-500')} />
  if (p === 'x' || p === 'twitter') return <Twitter className={cn(className, 'text-sky-400')} />
  return <Share2 className={cn(className, 'text-primary')} />
}

export default function Composer() {
  const [searchParams] = useSearchParams()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [customizePerPlatform, setCustomizePerPlatform] = useState(false)
  const [activeEditPlatform, setActiveEditPlatform] = useState<string>('global')
  const [platformContents, setPlatformContents] = useState<Record<string, string>>({})

  // Main editor content + thread follow-ups
  const [postFormat, setPostFormat] = useState<'text' | 'image' | 'article' | 'document' | 'video'>('text')
  const [content, setContent] = useState('')
  const [threadPosts, setThreadPosts] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  // Sets, Signatures, Tags & Media Library
  const [sets, setSets] = useState<ContentSet[]>([])
  const [signatures, setSignatures] = useState<SignatureItem[]>([])
  const [allTags, setAllTags] = useState<TagItem[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[]>([])

  // Media attachments
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')

  const [linkUrl, setLinkUrl] = useState('')
  const [linkTitle, setLinkTitle] = useState('')
  const [linkDesc, setLinkDesc] = useState('')
  const [linkPreviewLoading, setLinkPreviewLoading] = useState(false)

  const [docFile, setDocFile] = useState<File | null>(null)
  const [docTitle, setDocTitle] = useState('')

  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoPreview, setVideoPreview] = useState<string | null>(null)
  const [videoUrl, setVideoUrl] = useState('')

  // YouTube (Shorts & Long Video + Custom Thumbnail)
  const [youtubeVideoType, setYoutubeVideoType] = useState<'video' | 'short'>('video')
  const [youtubeTitle, setYoutubeTitle] = useState('')
  const [youtubeTags, setYoutubeTags] = useState('')
  const [youtubePrivacy, setYoutubePrivacy] = useState<'public' | 'unlisted' | 'private'>('public')
  const [youtubeThumbnailFile, setYoutubeThumbnailFile] = useState<File | null>(null)
  const [youtubeThumbnailPreview, setYoutubeThumbnailPreview] = useState<string | null>(null)
  const [youtubeThumbnailUrl, setYoutubeThumbnailUrl] = useState('')

  // Extended channel settings (Reddit, Pinterest, etc.)
  const [subreddit, setSubreddit] = useState('')
  const [pinterestBoardId, setPinterestBoardId] = useState('')

  // Inline AI Assistant
  const [aiOpen, setAiOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiTone, setAiTone] = useState('Professional')
  const [generatingAi, setGeneratingAi] = useState(false)
  const [moderating, setModerating] = useState(false)
  const [modResult, setModResult] = useState<{ approved: boolean; score: number; riskLevel: string; feedback: string } | null>(null)

  // Publish & Scheduling Mode
  const initialSchedule = searchParams.get('scheduledFor') || ''
  const [publishMode, setPublishMode] = useState<'now' | 'schedule' | 'queue' | 'draft'>(
    initialSchedule ? 'schedule' : 'now'
  )
  const [scheduledFor, setScheduledFor] = useState(initialSchedule)
  const [publishing, setPublishing] = useState(false)

  // Media Stock / Library Modal
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false)
  const [activeMediaTab, setActiveMediaTab] = useState<'library' | 'unsplash' | 'pexels'>('library')
  const [mediaSearchQuery, setMediaSearchQuery] = useState('')
  const [searchingMedia, setSearchingMedia] = useState(false)
  const [unsplashResults, setUnsplashResults] = useState<Array<{ id: string; url: string; thumb: string; alt: string }>>([])
  const [pexelsResults, setPexelsResults] = useState<Array<{ id: number; url: string; thumb: string; alt: string }>>([])

  // Preview pane platform selection
  const [previewPlatform, setPreviewPlatform] = useState<string>('linkedin')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const youtubeThumbnailInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.get('/social/accounts')
      .then((res) => {
        const accs = Array.isArray(res.data) ? res.data : []
        setAccounts(accs)
        if (accs.length > 0) {
          setSelectedPlatforms(accs.map((a: Account) => a.platform))
          setPreviewPlatform(accs[0].platform)
        }
      })
      .catch(() => {})
    api.get('/content-tools/sets').then((r) => setSets(r.data?.sets || [])).catch(() => {})
    api.get('/content-tools/signatures').then((r) => setSignatures(r.data?.signatures || [])).catch(() => {})
    api.get('/posts/tags').then((r) => setAllTags(r.data?.tags || [])).catch(() => {})
    api.get('/media-library').then((r) => setLibraryAssets(r.data?.assets || [])).catch(() => {})
  }, [])

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
      if (next.length > 0 && !next.includes(previewPlatform)) {
        setPreviewPlatform(next[0])
      }
      return next
    })
  }

  const currentText =
    customizePerPlatform && activeEditPlatform !== 'global'
      ? (platformContents[activeEditPlatform] ?? content)
      : content

  const setCurrentText = (val: string) => {
    if (customizePerPlatform && activeEditPlatform !== 'global') {
      setPlatformContents((prev) => ({ ...prev, [activeEditPlatform]: val }))
    } else {
      setContent(val)
    }
  }

  const getContentForPlatform = (plat: string) => {
    const base = customizePerPlatform && platformContents[plat]?.trim() ? platformContents[plat] : content
    if (threadPosts.length === 0) return base
    return [base, ...threadPosts.filter((t) => t.trim())].join('\n\n')
  }

  const activeCharLimit =
    customizePerPlatform && activeEditPlatform !== 'global'
      ? CHAR_LIMITS[activeEditPlatform] || 3000
      : Math.min(...(selectedPlatforms.map((p) => CHAR_LIMITS[p] || 3000)), 3000)

  const runAiAssistant = async (instruction?: string) => {
    const prompt = instruction ? `${instruction}:\n\n${currentText || aiPrompt}` : aiPrompt
    if (!prompt.trim()) return toast.error('Enter a topic or draft text first')
    setGeneratingAi(true)
    try {
      const res = await api.post('/ai/generate', {
        topic: prompt,
        platform: activeEditPlatform !== 'global' ? activeEditPlatform : selectedPlatforms[0] || 'linkedin',
        tone: aiTone,
      })
      const text = res.data?.content || res.data?.post || res.data?.text || ''
      if (!text) throw new Error('Empty response')
      setCurrentText(text)
      toast.success('Draft updated via AI')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'AI generation failed')
    } finally {
      setGeneratingAi(false)
    }
  }

  const moderateContent = async () => {
    if (!currentText.trim()) return toast.error('Write content first')
    setModerating(true)
    try {
      const res = await api.post('/ai/moderate', { content: currentText })
      setModResult(res.data)
    } catch {
      toast.error('Moderation check unavailable')
    } finally {
      setModerating(false)
    }
  }

  const fetchLinkMetadata = async () => {
    if (!linkUrl.trim()) return
    setLinkPreviewLoading(true)
    try {
      const res = await api.post('/posts/link-preview', { url: linkUrl.trim() })
      const p = res.data?.preview
      if (p) {
        if (p.title && !linkTitle) setLinkTitle(p.title)
        if (p.description && !linkDesc) setLinkDesc(p.description)
        toast.success('Link metadata loaded')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not fetch preview')
    } finally {
      setLinkPreviewLoading(false)
    }
  }

  const createTag = async () => {
    if (!newTagName.trim()) return
    try {
      const res = await api.post('/posts/tags', { name: newTagName.trim(), color: '#612bd3' })
      if (res.data?.tag) {
        setAllTags((prev) => [...prev.filter((t) => t._id !== res.data.tag._id), res.data.tag])
        setSelectedTags((prev) => [...new Set([...prev, res.data.tag.name])])
        setNewTagName('')
      }
    } catch {
      toast.error('Failed to add tag')
    }
  }

  const searchStock = async () => {
    if (!mediaSearchQuery.trim()) return
    setSearchingMedia(true)
    try {
      if (activeMediaTab === 'unsplash') {
        const res = await api.get(`/media/unsplash?query=${encodeURIComponent(mediaSearchQuery)}`)
        setUnsplashResults(
          (res.data?.photos || res.data?.results || []).map((p: any) => ({
            id: p.id,
            url: p.fullUrl || p.url,
            thumb: p.previewUrl || p.thumbUrl,
            alt: p.description || 'Photo',
          }))
        )
      } else if (activeMediaTab === 'pexels') {
        const res = await api.get(`/media/pexels?query=${encodeURIComponent(mediaSearchQuery)}`)
        setPexelsResults(
          (res.data?.photos || res.data?.results || []).map((p: any) => ({
            id: p.id,
            url: p.fullUrl || p.url,
            thumb: p.previewUrl || p.thumbUrl,
            alt: p.description || 'Photo',
          }))
        )
      }
    } catch {
      toast.error('Stock search failed')
    } finally {
      setSearchingMedia(false)
    }
  }

  const publish = async () => {
    if (!content.trim() && Object.values(platformContents).every((v) => !v?.trim())) {
      toast.error('Post content is empty')
      return
    }
    if (selectedPlatforms.length === 0) {
      toast.error('Select at least one connected channel')
      return
    }
    if (postFormat === 'article' && !linkUrl.trim()) {
      toast.error('Provide an article URL')
      return
    }
    if (postFormat === 'image' && !imageFile && !imageUrl.trim()) {
      toast.error('Upload an image or provide an image URL')
      return
    }
    if (postFormat === 'document' && !docFile) {
      toast.error('Upload a PDF document')
      return
    }
    if (postFormat === 'video' && !videoFile && !videoUrl.trim()) {
      toast.error('Upload a video file or provide a video URL')
      return
    }
    if (selectedPlatforms.includes('instagram') && !['image', 'video'].includes(postFormat)) {
      toast.error('Instagram requires Image or Video / Reel format')
      return
    }
    if (selectedPlatforms.includes('youtube') && postFormat !== 'video') {
      toast.error('YouTube requires the Video / Short format')
      return
    }
    if (publishMode === 'schedule' && !scheduledFor) {
      toast.error('Pick a scheduled date and time')
      return
    }

    setPublishing(true)
    try {
      if (publishMode === 'now') {
        let publishedAny = false

        // 1. LinkedIn Publishing
        if (selectedPlatforms.includes('linkedin')) {
          const liText = getContentForPlatform('linkedin')
          try {
            if (postFormat === 'text') {
              const res = await api.post('/social/linkedin/post/text', { text: liText })
              toast.success('Published live to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              publishedAny = true
            } else if (postFormat === 'image') {
              if (imageFile) {
                const fd = new FormData()
                fd.append('text', liText)
                fd.append('image', imageFile)
                const res = await api.post('/social/linkedin/post/image', fd)
                toast.success('Image published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              } else {
                const res = await api.post('/social/linkedin/post/image', { text: liText, imageUrl })
                toast.success('Image published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              }
              publishedAny = true
            } else if (postFormat === 'article') {
              const res = await api.post('/social/linkedin/post/article', {
                text: liText,
                url: linkUrl,
                title: linkTitle || linkUrl,
                description: linkDesc,
              })
              toast.success('Article published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              publishedAny = true
            } else if (postFormat === 'document') {
              const fd = new FormData()
              fd.append('text', liText)
              fd.append('title', docTitle || 'Document')
              fd.append('document', docFile!)
              const res = await api.post('/social/linkedin/post/document', fd)
              toast.success('Document published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              publishedAny = true
            } else if (postFormat === 'video') {
              if (videoFile) {
                const fd = new FormData()
                fd.append('text', liText)
                fd.append('video', videoFile)
                fd.append('file', videoFile)
                const res = await api.post('/social/linkedin/post/video', fd)
                toast.success('Video published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              } else if (videoUrl) {
                const res = await api.post('/social/linkedin/post/video', { text: liText, videoUrl })
                toast.success('Video published to LinkedIn!', { description: `Post URN: ${res.data.postId}` })
              }
              publishedAny = true
            }
          } catch (liErr: any) {
            toast.error(liErr.response?.data?.message || 'LinkedIn publishing failed')
          }
        }

        // 2. Facebook Publishing
        if (selectedPlatforms.includes('facebook')) {
          const fbText = getContentForPlatform('facebook')
          try {
            if (postFormat === 'text') {
              const res = await api.post('/social/facebook/post/text', { message: fbText })
              toast.success('Published live to Facebook!', { description: res.data?.postId ? `Post ID: ${res.data.postId}` : 'Published' })
              publishedAny = true
            } else if (postFormat === 'image') {
              if (imageFile) {
                const fd = new FormData()
                fd.append('caption', fbText)
                fd.append('image', imageFile)
                await api.post('/social/facebook/post/image', fd)
              } else {
                await api.post('/social/facebook/post/image', { caption: fbText, imageUrl })
              }
              toast.success('Image published live to Facebook!')
              publishedAny = true
            } else if (postFormat === 'article') {
              await api.post('/social/facebook/post/text', { message: fbText, link: linkUrl })
              toast.success('Link published live to Facebook!')
              publishedAny = true
            } else if (postFormat === 'document') {
              await api.post('/social/facebook/post/text', { message: `${docTitle ? docTitle + '\n\n' : ''}${fbText}` })
              toast.success('Published update to Facebook!')
              publishedAny = true
            } else if (postFormat === 'video') {
              if (videoFile) {
                const fd = new FormData()
                fd.append('text', fbText)
                fd.append('description', fbText)
                fd.append('video', videoFile)
                fd.append('file', videoFile)
                await api.post('/social/facebook/post/video', fd)
              } else if (videoUrl) {
                await api.post('/social/facebook/post/video', { text: fbText, description: fbText, videoUrl })
              }
              toast.success('Video published live to Facebook!')
              publishedAny = true
            }
          } catch (fbErr: any) {
            toast.error(fbErr.response?.data?.message || 'Facebook publishing failed')
          }
        }

        // 3. Instagram Publishing
        if (selectedPlatforms.includes('instagram')) {
          const igText = getContentForPlatform('instagram')
          try {
            let mediaUrl = postFormat === 'image' ? imageUrl : videoUrl
            if (!mediaUrl) {
              const file = postFormat === 'image' ? imageFile : videoFile
              if (file) {
                const fd = new FormData()
                fd.append('file', file)
                const upRes = await api.post('/media/upload', fd)
                mediaUrl = upRes.data?.url || ''
              }
            }
            if (!mediaUrl) throw new Error('Instagram requires a public media URL')
            const endpoint = postFormat === 'image' ? '/social/instagram/post/image' : '/social/instagram/post/reel'
            const payload = postFormat === 'image' ? { imageUrl: mediaUrl, caption: igText } : { videoUrl: mediaUrl, caption: igText, shareToFeed: true }
            await api.post(endpoint, payload)
            toast.success(`${postFormat === 'image' ? 'Image' : 'Reel'} published to Instagram!`)
            publishedAny = true
          } catch (igErr: any) {
            toast.error(igErr.response?.data?.message || igErr.message || 'Instagram publishing failed')
          }
        }

        // 4. YouTube Publishing (Shorts, Long Videos & Custom Thumbnail)
        if (selectedPlatforms.includes('youtube')) {
          const ytText = getContentForPlatform('youtube')
          try {
            let finalVideoUrl = videoUrl.trim()
            if (!finalVideoUrl && videoFile) {
              try {
                const mediaFd = new FormData()
                mediaFd.append('file', videoFile)
                const upRes = await api.post('/media/upload', mediaFd, { headers: { 'Content-Type': 'multipart/form-data' } })
                finalVideoUrl = upRes.data?.url || upRes.data?.media?.url || ''
              } catch {}
            }

            const parsedTags = youtubeTags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean)
            const resolvedTitle = youtubeTitle.trim() || ytText.trim().split('\n')[0].slice(0, 90)
            const isShort = youtubeVideoType === 'short'

            let finalThumbnailUrl = youtubeThumbnailUrl.trim()
            if (!finalThumbnailUrl && youtubeThumbnailFile) {
              try {
                const thumbFd = new FormData()
                thumbFd.append('file', youtubeThumbnailFile)
                const thumbUpRes = await api.post('/media/upload', thumbFd, { headers: { 'Content-Type': 'multipart/form-data' } })
                finalThumbnailUrl = thumbUpRes.data?.url || thumbUpRes.data?.media?.url || ''
              } catch {}
            }

            let ytRes
            if (finalVideoUrl) {
              if (youtubeThumbnailFile && !finalThumbnailUrl) {
                const ytFd = new FormData()
                ytFd.append('mediaUrl', finalVideoUrl)
                ytFd.append('thumbnail', youtubeThumbnailFile)
                ytFd.append('title', resolvedTitle)
                ytFd.append('description', ytText)
                ytFd.append('contentText', ytText)
                ytFd.append('postType', isShort ? 'SHORT' : 'VIDEO')
                ytFd.append('isShort', String(isShort))
                ytFd.append('privacyStatus', youtubePrivacy)
                ytFd.append('tags', JSON.stringify(parsedTags))
                ytRes = await api.post('/social/youtube/publish', ytFd, { headers: { 'Content-Type': 'multipart/form-data' } })
              } else {
                ytRes = await api.post('/social/youtube/publish', {
                  title: resolvedTitle,
                  description: ytText,
                  contentText: ytText,
                  postType: isShort ? 'SHORT' : 'VIDEO',
                  isShort,
                  privacyStatus: youtubePrivacy,
                  tags: parsedTags,
                  mediaUrl: finalVideoUrl,
                  ...(finalThumbnailUrl ? { thumbnailUrl: finalThumbnailUrl } : {}),
                })
              }
            } else if (videoFile) {
              const ytFd = new FormData()
              ytFd.append('video', videoFile)
              if (youtubeThumbnailFile) ytFd.append('thumbnail', youtubeThumbnailFile)
              else if (finalThumbnailUrl) ytFd.append('thumbnailUrl', finalThumbnailUrl)
              ytFd.append('title', resolvedTitle)
              ytFd.append('description', ytText)
              ytFd.append('contentText', ytText)
              ytFd.append('postType', isShort ? 'SHORT' : 'VIDEO')
              ytFd.append('isShort', String(isShort))
              ytFd.append('privacyStatus', youtubePrivacy)
              ytFd.append('tags', JSON.stringify(parsedTags))
              ytRes = await api.post('/social/youtube/publish', ytFd, { headers: { 'Content-Type': 'multipart/form-data' } })
            } else {
              throw new Error('Please upload a video file or provide a video URL for YouTube')
            }

            const publishedUrl = ytRes.data?.result?.url || ytRes.data?.url
            toast.success(isShort ? `YouTube Short published! ${publishedUrl || ''}` : `YouTube video published! ${publishedUrl || ''}`)
            if (ytRes.data?.result?.thumbnailError) {
              toast.warning(`Video published, but custom thumbnail could not be set: ${ytRes.data.result.thumbnailError}`)
            }
            publishedAny = true
          } catch (ytErr: any) {
            toast.error(ytErr.response?.data?.message || ytErr.message || 'YouTube publishing failed')
          }
        }

        // 5. TikTok, Threads, X & Extended 25 Platforms
        const remainingPlatforms = selectedPlatforms.filter((p) => !['linkedin', 'facebook', 'instagram', 'youtube'].includes(p))
        if (remainingPlatforms.length > 0) {
          let sharedMediaUrl = imageUrl.trim() || videoUrl.trim() || undefined
          if (!sharedMediaUrl && (videoFile || imageFile)) {
            try {
              const fd = new FormData()
              if (videoFile) fd.append('file', videoFile)
              else if (imageFile) fd.append('file', imageFile)
              const up = await api.post('/media/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
              sharedMediaUrl = up.data?.url || up.data?.media?.url
            } catch {}
          }
          for (const plat of remainingPlatforms) {
            try {
              const platText = getContentForPlatform(plat)
              const coreDirect = ['tiktok', 'threads', 'x'].includes(plat)
              const endpoint = coreDirect ? `/social/${plat}/publish` : `/social/ext/${plat}/publish`
              await api.post(endpoint, {
                content: platText,
                contentText: platText,
                text: platText,
                title: linkTitle || youtubeTitle || platText.trim().split('\n')[0].slice(0, 90),
                linkUrl: postFormat === 'article' ? linkUrl : undefined,
                mediaUrl: sharedMediaUrl,
                postType: postFormat.toUpperCase(),
                subreddit: subreddit || undefined,
                boardId: pinterestBoardId || undefined,
                tags: selectedTags,
              })
              toast.success(`${plat.toUpperCase()} published!`)
              publishedAny = true
            } catch (platErr: any) {
              toast.error(platErr.response?.data?.message || platErr.message || `${plat} publishing failed`)
            }
          }
        }

        if (!publishedAny) return
      } else {
        let finalMediaUrl = imageUrl || undefined
        if (postFormat === 'video') {
          finalMediaUrl = videoUrl || undefined
          if (videoFile && !finalMediaUrl) {
            const fd = new FormData()
            fd.append('file', videoFile)
            const up = await api.post('/media/upload', fd)
            finalMediaUrl = up.data?.url
          }
        } else if (postFormat === 'image' && imageFile && !imageUrl) {
          try {
            const fd = new FormData()
            fd.append('file', imageFile)
            const up = await api.post('/media/upload', fd)
            finalMediaUrl = up.data?.url
          } catch {}
        }

        const parsedTags = [
          ...selectedTags,
          ...youtubeTags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
        ]
        const resolvedPostType =
          postFormat === 'video' && selectedPlatforms.includes('youtube') && youtubeVideoType === 'short'
            ? 'SHORT'
            : postFormat.toUpperCase()

        await api.post('/posts', {
          content: getContentForPlatform(selectedPlatforms[0]),
          contentText: getContentForPlatform(selectedPlatforms[0]),
          postType: resolvedPostType,
          platforms: selectedPlatforms,
          status: publishMode === 'schedule' ? 'scheduled' : publishMode === 'draft' ? 'draft' : 'queued',
          scheduledFor: publishMode === 'schedule' ? scheduledFor : undefined,
          linkUrl: postFormat === 'article' ? linkUrl : undefined,
          title:
            postFormat === 'article'
              ? linkTitle
              : postFormat === 'document'
                ? docTitle
                : selectedPlatforms.includes('youtube')
                  ? (youtubeTitle.trim() || content.trim().split('\n')[0].slice(0, 90))
                  : undefined,
          tags: parsedTags,
          privacyStatus: selectedPlatforms.includes('youtube') ? youtubePrivacy : undefined,
          isShort: selectedPlatforms.includes('youtube') && youtubeVideoType === 'short',
          mediaUrl: finalMediaUrl,
          channelSettings: { subreddit, boardId: pinterestBoardId, platformContents },
        })
        toast.success(
          publishMode === 'schedule'
            ? 'Post scheduled!'
            : publishMode === 'draft'
              ? 'Draft saved!'
              : 'Added to queue!'
        )
      }

      setContent('')
      setThreadPosts([])
      setPlatformContents({})
      setImageFile(null)
      setImagePreview(null)
      setImageUrl('')
      setVideoFile(null)
      setVideoPreview(null)
      setVideoUrl('')
      setYoutubeThumbnailFile(null)
      setYoutubeThumbnailPreview(null)
      setYoutubeThumbnailUrl('')
      setYoutubeTitle('')
      setYoutubeTags('')
      setDocFile(null)
      setModResult(null)
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Publish action failed')
    } finally {
      setPublishing(false)
    }
  }

  const previewText = getContentForPlatform(previewPlatform)
  const activeAccount = accounts.find((a) => a.platform === previewPlatform)

  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-4">
      {/* Top Bar: Connected Channel Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Studio Composer</h1>
          <p className="text-xs text-muted-foreground">Author multi-channel posts with platform overrides, live previews, and scheduling.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Switch checked={customizePerPlatform} onCheckedChange={setCustomizePerPlatform} />
            Customize per channel
          </label>
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => setAiOpen((v) => !v)}>
            <Sparkles className="h-3.5 w-3.5 text-primary" /> AI Assistant
          </Button>
        </div>
      </div>

      {/* Connected Channel Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {accounts.length === 0 ? (
          <div className="text-xs text-muted-foreground border rounded-md px-3 py-2 flex items-center gap-2">
            No connected channels found.
            <Link to="/dashboard/connect" className="text-primary font-medium hover:underline">Connect channels →</Link>
          </div>
        ) : (
          accounts.map((acc) => {
            const active = selectedPlatforms.includes(acc.platform)
            return (
              <button
                key={acc._id}
                type="button"
                onClick={() => togglePlatform(acc.platform)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground opacity-70'
                )}
              >
                <Checkbox checked={active} className="pointer-events-none h-3.5 w-3.5" />
                <PlatformIcon platform={acc.platform} className="h-3.5 w-3.5" />
                <span className="capitalize">{acc.platform}</span>
                <span className="text-[11px] text-muted-foreground max-w-[100px] truncate">
                  ({acc.name || acc.platformUsername})
                </span>
              </button>
            )
          })
        )}
      </div>

      {/* Main 2-Column Split Studio (Editor Left | Live Preview Right) */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* LEFT: EDITOR + MEDIA + SETTINGS */}
        <div className="space-y-4">
          {aiOpen && (
            <Card className="border-primary/40">
              <CardHeader className="py-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" /> AI Drafting Assistant
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <Input
                    placeholder="Topic or prompt (e.g. Launch announcement for v2 API)..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="flex-1 min-w-[200px] h-8 text-xs"
                  />
                  <Select value={aiTone} onValueChange={setAiTone}>
                    <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Conversational">Conversational</SelectItem>
                      <SelectItem value="Technical">Technical</SelectItem>
                      <SelectItem value="Concise">Concise</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={() => runAiAssistant()} disabled={generatingAi} className="h-8 text-xs">
                    {generatingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null} Generate
                  </Button>
                </div>
                {currentText.trim() && (
                  <div className="flex flex-wrap gap-1.5">
                    {['Improve hook', 'Make shorter', 'Add relevant hashtags', 'Convert to bullet points'].map((act) => (
                      <Button key={act} type="button" size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => runAiAssistant(act)}>
                        {act}
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Post Format & Content Card */}
          <Card>
            <CardHeader className="pb-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'text', label: 'Post', icon: FileText },
                      { id: 'image', label: 'Image', icon: ImageIcon },
                      { id: 'video', label: 'Video / Short', icon: Video },
                      { id: 'article', label: 'Link / Article', icon: LinkIcon },
                      { id: 'document', label: 'Document', icon: FileUp },
                    ] as const
                  ).map((fmt) => (
                    <Button
                      key={fmt.id}
                      type="button"
                      size="sm"
                      variant={postFormat === fmt.id ? 'default' : 'outline'}
                      className="h-7 text-xs gap-1"
                      onClick={() => setPostFormat(fmt.id)}
                    >
                      <fmt.icon className="h-3 w-3" /> {fmt.label}
                    </Button>
                  ))}
                </div>

                {/* Sets & Signatures Quick Actions */}
                <div className="flex items-center gap-1.5">
                  {sets.length > 0 && (
                    <Select onValueChange={(id) => {
                      const s = sets.find((x) => x._id === id)
                      if (s) setCurrentText(s.content || currentText)
                    }}>
                      <SelectTrigger className="h-7 w-28 text-[11px]">
                        <Layers className="h-3 w-3 mr-1" />
                        <SelectValue placeholder="Sets" />
                      </SelectTrigger>
                      <SelectContent>
                        {sets.map((s) => <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  {signatures.length > 0 && (
                    <Select onValueChange={(id) => {
                      const sig = signatures.find((x) => x._id === id)
                      if (sig) setCurrentText(currentText ? `${currentText}\n\n${sig.content}` : sig.content)
                    }}>
                      <SelectTrigger className="h-7 w-32 text-[11px]">
                        <FileSignature className="h-3 w-3 mr-1" />
                        <SelectValue placeholder="Signature" />
                      </SelectTrigger>
                      <SelectContent>
                        {signatures.map((sig) => <SelectItem key={sig._id} value={sig._id}>{sig.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>

              {customizePerPlatform && selectedPlatforms.length > 0 && (
                <div className="flex flex-wrap gap-1 border-t pt-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={activeEditPlatform === 'global' ? 'secondary' : 'ghost'}
                    className="h-7 text-xs"
                    onClick={() => setActiveEditPlatform('global')}
                  >
                    Default Copy
                  </Button>
                  {selectedPlatforms.map((p) => (
                    <Button
                      key={p}
                      type="button"
                      size="sm"
                      variant={activeEditPlatform === p ? 'secondary' : 'ghost'}
                      className="h-7 text-xs capitalize gap-1"
                      onClick={() => setActiveEditPlatform(p)}
                    >
                      <PlatformIcon platform={p} className="h-3 w-3" /> {p}
                    </Button>
                  ))}
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Textarea
                  rows={6}
                  placeholder="Write your post copy here..."
                  value={currentText}
                  onChange={(e) => setCurrentText(e.target.value)}
                  className="text-sm resize-y"
                />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setThreadPosts((prev) => [...prev, ''])}
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add thread / follow-up post
                    </button>
                    <button type="button" onClick={moderateContent} disabled={moderating} className="hover:underline">
                      {moderating ? 'Checking...' : 'Check compliance'}
                    </button>
                  </div>
                  <span className={cn('font-mono', currentText.length > activeCharLimit && 'text-destructive font-semibold')}>
                    {currentText.length} / {activeCharLimit} chars
                  </span>
                </div>
              </div>

              {modResult && (
                <div className="rounded-md border px-3 py-2 text-xs flex items-center gap-2">
                  {modResult.approved ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <AlertCircle className="h-4 w-4 text-amber-500" />}
                  <span>Compliance score {modResult.score}/100 ({modResult.riskLevel}) — {modResult.feedback}</span>
                </div>
              )}

              {/* Thread / Child Posts */}
              {threadPosts.map((tp, idx) => (
                <div key={idx} className="border rounded-md p-2.5 space-y-1.5 bg-muted/20">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Follow-up #{idx + 2}</span>
                    <button type="button" onClick={() => setThreadPosts((prev) => prev.filter((_, i) => i !== idx))} className="text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="Add next post in thread..."
                    value={tp}
                    onChange={(e) => setThreadPosts((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))}
                    className="text-xs"
                  />
                </div>
              ))}

              {/* Campaign Tags */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                {allTags.map((t) => {
                  const active = selectedTags.includes(t.name)
                  return (
                    <Badge
                      key={t._id}
                      variant={active ? 'default' : 'outline'}
                      className="cursor-pointer text-[10px]"
                      onClick={() => setSelectedTags((prev) => (prev.includes(t.name) ? prev.filter((x) => x !== t.name) : [...prev, t.name]))}
                    >
                      #{t.name}
                    </Badge>
                  )
                })}
                <div className="flex items-center gap-1">
                  <Input
                    placeholder="New tag..."
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), createTag())}
                    className="h-6 w-24 text-[11px]"
                  />
                  <Button type="button" size="sm" variant="ghost" className="h-6 px-1.5 text-xs" onClick={createTag}>+</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Format-Specific Media Cards */}
          {postFormat === 'image' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><ImageIcon className="h-4 w-4 text-primary" /> Image Attachment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      setImageFile(f)
                      setImageUrl('')
                      setImagePreview(URL.createObjectURL(f))
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5" /> Upload Image
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setMediaDialogOpen(true)} className="gap-1.5 text-xs">
                    <Globe className="h-3.5 w-3.5" /> Library &amp; Stock Photos
                  </Button>
                </div>
                <Input
                  placeholder="Or paste public image URL (https://...)"
                  value={imageUrl}
                  onChange={(e) => { setImageUrl(e.target.value); setImagePreview(e.target.value); setImageFile(null) }}
                  className="h-8 text-xs"
                />
                {imagePreview && (
                  <div className="relative rounded-md overflow-hidden border max-w-xs">
                    <img src={imagePreview} alt="Upload preview" className="w-full max-h-44 object-cover" />
                    <button
                      type="button"
                      onClick={() => { setImageFile(null); setImagePreview(null); setImageUrl('') }}
                      className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {postFormat === 'video' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Video / Reel / YouTube Short</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      if (f.size > 50 * 1024 * 1024) return toast.error('Video must be 50 MB or smaller')
                      setVideoFile(f)
                      setVideoUrl('')
                      setVideoPreview(URL.createObjectURL(f))
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => videoInputRef.current?.click()} className="gap-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5" /> Select Video
                  </Button>
                  {videoFile && <Badge variant="secondary" className="text-xs">{videoFile.name}</Badge>}
                </div>
                <Input
                  placeholder="Or paste hosted MP4 URL (https://...)"
                  value={videoUrl}
                  onChange={(e) => { setVideoUrl(e.target.value); setVideoPreview(e.target.value); setVideoFile(null) }}
                  className="h-8 text-xs"
                />
                {videoPreview && (
                  <div className="relative rounded-md overflow-hidden border max-w-sm bg-black">
                    <video src={videoPreview} controls className="w-full max-h-48 object-contain" />
                    <button
                      type="button"
                      onClick={() => { setVideoFile(null); setVideoPreview(null); setVideoUrl('') }}
                      className="absolute top-1.5 right-1.5 bg-black/70 text-white rounded-full p-1"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* YouTube Settings (Shorts, Long Videos & Custom Thumbnail) */}
                <div className="pt-3 border-t space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <Youtube className="h-4 w-4 text-red-500" /> YouTube Settings
                    </Label>
                    <div className="flex gap-1.5">
                      <Button type="button" size="sm" variant={youtubeVideoType === 'video' ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => setYoutubeVideoType('video')}>
                        Long Video
                      </Button>
                      <Button type="button" size="sm" variant={youtubeVideoType === 'short' ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => setYoutubeVideoType('short')}>
                        YouTube Short (≤60s, #Shorts)
                      </Button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Video Title</Label>
                      <Input placeholder="Catchy title (max 100 chars)" maxLength={100} value={youtubeTitle} onChange={(e) => setYoutubeTitle(e.target.value)} className="mt-1 h-8 text-xs" />
                    </div>
                    <div>
                      <Label className="text-xs">Privacy</Label>
                      <Select value={youtubePrivacy} onValueChange={(v) => setYoutubePrivacy(v as any)}>
                        <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">Public</SelectItem>
                          <SelectItem value="unlisted">Unlisted</SelectItem>
                          <SelectItem value="private">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Tags (comma separated)</Label>
                    <Input placeholder="saas, product, tutorial" value={youtubeTags} onChange={(e) => setYoutubeTags(e.target.value)} className="mt-1 h-8 text-xs" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Custom Thumbnail (Optional, ≤ 2 MB)</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={youtubeThumbnailInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          if (file.size > 2 * 1024 * 1024) return toast.error('Thumbnail must be 2 MB or smaller')
                          setYoutubeThumbnailFile(file)
                          setYoutubeThumbnailUrl('')
                          setYoutubeThumbnailPreview(URL.createObjectURL(file))
                        }}
                      />
                      <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => youtubeThumbnailInputRef.current?.click()}>
                        <ImageIcon className="h-3.5 w-3.5" /> Upload Thumbnail
                      </Button>
                      <Input
                        placeholder="Or paste Thumbnail URL"
                        value={youtubeThumbnailUrl}
                        onChange={(e) => { setYoutubeThumbnailUrl(e.target.value); setYoutubeThumbnailPreview(e.target.value || null); setYoutubeThumbnailFile(null) }}
                        className="flex-1 min-w-[180px] h-7 text-xs"
                      />
                    </div>
                    {youtubeThumbnailPreview && (
                      <div className="relative rounded border w-44 aspect-video overflow-hidden">
                        <img src={youtubeThumbnailPreview} alt="YouTube thumbnail" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => { setYoutubeThumbnailFile(null); setYoutubeThumbnailPreview(null); setYoutubeThumbnailUrl('') }}
                          className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {postFormat === 'article' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><LinkIcon className="h-4 w-4 text-primary" /> Link &amp; OpenGraph Preview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex gap-2">
                  <Input placeholder="https://example.com/article" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className="h-8 text-xs" />
                  <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={fetchLinkMetadata} disabled={linkPreviewLoading}>
                    {linkPreviewLoading ? 'Fetching...' : 'Fetch Meta'}
                  </Button>
                </div>
                <Input placeholder="Link title" value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} className="h-8 text-xs" />
                <Input placeholder="Short description" value={linkDesc} onChange={(e) => setLinkDesc(e.target.value)} className="h-8 text-xs" />
              </CardContent>
            </Card>
          )}

          {postFormat === 'document' && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><FileUp className="h-4 w-4 text-primary" /> PDF Document / Carousel</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Input placeholder="Document title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="h-8 text-xs" />
                <input ref={docInputRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => docInputRef.current?.click()}>Select PDF</Button>
                  {docFile && <Badge variant="secondary" className="text-xs">{docFile.name}</Badge>}
                </div>
              </CardContent>
            </Card>
          )}

          {(selectedPlatforms.includes('reddit') || selectedPlatforms.includes('pinterest')) && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Channel Target Settings</CardTitle></CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-3">
                {selectedPlatforms.includes('reddit') && (
                  <div>
                    <Label className="text-xs">Reddit Subreddit</Label>
                    <Input placeholder="e.g. SaaS" value={subreddit} onChange={(e) => setSubreddit(e.target.value)} className="mt-1 h-8 text-xs" />
                  </div>
                )}
                {selectedPlatforms.includes('pinterest') && (
                  <div>
                    <Label className="text-xs">Pinterest Board ID</Label>
                    <Input placeholder="Board ID" value={pinterestBoardId} onChange={(e) => setPinterestBoardId(e.target.value)} className="mt-1 h-8 text-xs" />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Scheduling & Submit Controls */}
          <Card>
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'now', label: 'Publish Now', icon: Send },
                    { id: 'schedule', label: 'Schedule', icon: Clock },
                    { id: 'queue', label: 'Add to Queue', icon: Layers },
                    { id: 'draft', label: 'Save Draft', icon: FileText },
                  ] as const
                ).map((mode) => (
                  <Button
                    key={mode.id}
                    type="button"
                    size="sm"
                    variant={publishMode === mode.id ? 'default' : 'outline'}
                    className="h-8 text-xs gap-1.5"
                    onClick={() => setPublishMode(mode.id)}
                  >
                    <mode.icon className="h-3.5 w-3.5" /> {mode.label}
                  </Button>
                ))}
                {publishMode === 'schedule' && (
                  <Input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="h-8 w-52 text-xs"
                  />
                )}
              </div>

              <Button onClick={publish} disabled={publishing || selectedPlatforms.length === 0} className="h-9 px-5 text-xs font-semibold gap-1.5">
                {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {publishing
                  ? 'Processing...'
                  : publishMode === 'now'
                    ? 'Publish Now'
                    : publishMode === 'schedule'
                      ? 'Schedule Post'
                      : publishMode === 'draft'
                        ? 'Save Draft'
                        : 'Save to Queue'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: LIVE PLATFORM PREVIEW */}
        <div className="space-y-3">
          <Card className="sticky top-4">
            <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm flex items-center gap-1.5"><Eye className="h-4 w-4 text-primary" /> Live Feed Preview</CardTitle>
                <CardDescription className="text-xs">Visual rendering for selected channel</CardDescription>
              </div>
              {selectedPlatforms.length > 0 && (
                <Select value={previewPlatform} onValueChange={setPreviewPlatform}>
                  <SelectTrigger className="w-32 h-7 text-xs capitalize"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {selectedPlatforms.map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-xl border bg-background p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-full bg-primary/15 flex items-center justify-center">
                    <PlatformIcon platform={previewPlatform} className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{activeAccount?.name || activeAccount?.platformUsername || 'Your Channel'}</p>
                    <p className="text-[11px] text-muted-foreground capitalize">{previewPlatform} · Preview</p>
                  </div>
                </div>

                {previewPlatform === 'youtube' && (
                  <p className="text-sm font-semibold">
                    {youtubeTitle || previewText.split('\n')[0] || 'YouTube Video Title'}
                    {youtubeVideoType === 'short' ? ' #Shorts' : ''}
                  </p>
                )}

                <p className="text-xs whitespace-pre-wrap leading-relaxed text-foreground/90">
                  {previewText || 'Start typing on the left to see a live channel preview...'}
                </p>

                {postFormat === 'image' && imagePreview && (
                  <img src={imagePreview} alt="Post preview" className="w-full rounded-lg border max-h-64 object-cover" />
                )}

                {postFormat === 'video' && (youtubeThumbnailPreview || videoPreview) && (
                  <div className={cn('rounded-lg overflow-hidden border bg-black', youtubeVideoType === 'short' && previewPlatform === 'youtube' ? 'max-w-[220px] aspect-[9/16] mx-auto' : 'aspect-video')}>
                    {previewPlatform === 'youtube' && youtubeThumbnailPreview ? (
                      <img src={youtubeThumbnailPreview} alt="Video thumbnail" className="w-full h-full object-cover" />
                    ) : videoPreview ? (
                      <video src={videoPreview} controls className="w-full h-full object-contain" />
                    ) : null}
                  </div>
                )}

                {postFormat === 'article' && linkUrl && (
                  <div className="rounded-lg border p-2.5 bg-muted/30 space-y-0.5 text-xs">
                    <p className="font-semibold truncate">{linkTitle || linkUrl}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{linkUrl}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Media Library & Stock Photos Dialog */}
      <Dialog open={mediaDialogOpen} onOpenChange={setMediaDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Media Asset</DialogTitle>
            <DialogDescription>Pick from your workspace Media Library or search Unsplash &amp; Pexels.</DialogDescription>
          </DialogHeader>
          <Tabs value={activeMediaTab} onValueChange={(v) => setActiveMediaTab(v as any)} className="flex-1 overflow-hidden flex flex-col">
            <TabsList>
              <TabsTrigger value="library">Media Library ({libraryAssets.length})</TabsTrigger>
              <TabsTrigger value="unsplash">Unsplash</TabsTrigger>
              <TabsTrigger value="pexels">Pexels</TabsTrigger>
            </TabsList>
            <TabsContent value="library" className="flex-1 overflow-y-auto pt-3">
              <div className="grid grid-cols-3 gap-2.5">
                {libraryAssets.map((a) => (
                  <button
                    key={a._id}
                    type="button"
                    onClick={() => {
                      if (a.resourceType === 'video') {
                        setPostFormat('video'); setVideoUrl(a.url); setVideoPreview(a.url); setVideoFile(null)
                      } else {
                        setPostFormat('image'); setImageUrl(a.url); setImagePreview(a.url); setImageFile(null)
                      }
                      setMediaDialogOpen(false)
                    }}
                    className="rounded border overflow-hidden aspect-video hover:ring-2 hover:ring-primary"
                  >
                    <img src={a.url} alt={a.title || 'Asset'} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="unsplash" className="flex-1 overflow-y-auto space-y-3 pt-3">
              <div className="flex gap-2">
                <Input placeholder="Search Unsplash..." value={mediaSearchQuery} onChange={(e) => setMediaSearchQuery(e.target.value)} />
                <Button size="sm" onClick={searchStock} disabled={searchingMedia}><Search className="h-4 w-4" /></Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {unsplashResults.map((p) => (
                  <button key={p.id} type="button" onClick={() => { setImageUrl(p.url); setImagePreview(p.url); setImageFile(null); setMediaDialogOpen(false) }} className="rounded border overflow-hidden aspect-video">
                    <img src={p.thumb} alt={p.alt} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="pexels" className="flex-1 overflow-y-auto space-y-3 pt-3">
              <div className="flex gap-2">
                <Input placeholder="Search Pexels..." value={mediaSearchQuery} onChange={(e) => setMediaSearchQuery(e.target.value)} />
                <Button size="sm" onClick={searchStock} disabled={searchingMedia}><Search className="h-4 w-4" /></Button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {pexelsResults.map((p) => (
                  <button key={p.id} type="button" onClick={() => { setImageUrl(p.url); setImagePreview(p.url); setImageFile(null); setMediaDialogOpen(false) }} className="rounded border overflow-hidden aspect-video">
                    <img src={p.thumb} alt={p.alt} className="w-full h-full object-cover" />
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
