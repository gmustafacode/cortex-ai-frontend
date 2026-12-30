import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
  AlertCircle,
  Send,
  FileText,
  Trash2,
  ExternalLink,
  Video,
  Image as ImageIcon,
  Link as LinkIcon,
  FileUp,
  Sparkles,
  UploadCloud,
  Ban,
  CalendarClock,
  ScrollText,
  Layers,
  Globe,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'
import PlatformIcon from '@/components/PlatformIcon'
import {
  getPlatformLabel,
  getPlatformMeta,
  getPlatformPostUrl,
  getPublicationLabel,
  normalizePlatformId,
} from '@/lib/platforms'
import {
  detectBrowserTimeZone,
  formatDateTimeLocalInZone,
  formatInTimeZone,
  getStoredPreferredTimeZone,
  getUtcOffsetLabel,
  isValidTimeZone,
  setStoredPreferredTimeZone,
  zonedLocalToUtcIso,
} from '@/lib/timezone'

interface PublishLogEntry {
  at?: string
  event?: string
  detail?: string
}

interface ChildPublication {
  _id: string
  platform: string
  status: string
  externalPostId?: string | null
  platformPostId?: string | null
  lastError?: string | null
  publishedAt?: string | null
  scheduledFor?: string | null
  retryCount?: number
  maxRetries?: number
  postType?: string
  isShort?: boolean
}

interface Post {
  _id: string
  content: string
  status: string
  platform?: string
  platforms: string[]
  postType?: string
  isShort?: boolean
  mediaUrls?: string[]
  platformPostId?: string
  externalPostId?: string
  postId?: string | null
  title?: string
  linkUrl?: string
  timezone?: string
  createdAt: string
  scheduledFor?: string
  publishedAt?: string
  lastError?: string
  retryCount?: number
  maxRetries?: number
  approvalStatus?: string
  publishLogs?: PublishLogEntry[]
  isScheduledDoc?: boolean
  childPublications?: ChildPublication[]
  resultUrl?: string | null
}

const statusConfig: Record<string, { label: string; badgeClass: string; icon: React.ElementType }> = {
  published: {
    label: 'Published',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
    icon: CheckCircle2,
  },
  scheduled: {
    label: 'Scheduled',
    badgeClass: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300',
    icon: Clock,
  },
  queued: {
    label: 'Queued',
    badgeClass: 'bg-violet-500/15 text-violet-700 border-violet-500/30 dark:text-violet-300',
    icon: Layers,
  },
  pending: {
    label: 'Queued',
    badgeClass: 'bg-violet-500/15 text-violet-700 border-violet-500/30 dark:text-violet-300',
    icon: Clock,
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    badgeClass: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300',
    icon: AlertCircle,
  },
  uploading: {
    label: 'Uploading',
    badgeClass: 'bg-blue-500/15 text-blue-700 border-blue-500/30 dark:text-blue-300',
    icon: UploadCloud,
  },
  processing: {
    label: 'Processing',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-300',
    icon: Loader2,
  },
  publishing: {
    label: 'Publishing',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-300',
    icon: Send,
  },
  retrying: {
    label: 'Retrying',
    badgeClass: 'bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300',
    icon: RefreshCw,
  },
  partial: {
    label: 'Partial',
    badgeClass: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300',
    icon: AlertCircle,
  },
  failed: {
    label: 'Failed',
    badgeClass: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
    icon: XCircle,
  },
  needs_action: {
    label: 'Needs Action',
    badgeClass: 'bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300',
    icon: AlertCircle,
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-muted text-muted-foreground border-border',
    icon: Ban,
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-muted text-muted-foreground border-border',
    icon: XCircle,
  },
  draft: {
    label: 'Draft',
    badgeClass: 'bg-muted text-muted-foreground border-border',
    icon: FileText,
  },
  approved: {
    label: 'Approved',
    badgeClass: 'bg-blue-500/15 text-blue-700 border-blue-500/30 dark:text-blue-300',
    icon: CheckCircle2,
  },
}

const formatConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  text: { label: 'Text', icon: FileText, color: 'text-muted-foreground' },
  image: { label: 'Image', icon: ImageIcon, color: 'text-blue-600 dark:text-blue-400' },
  video: { label: 'Video', icon: Video, color: 'text-red-600 dark:text-red-400' },
  short: { label: 'Short', icon: Video, color: 'text-red-600 dark:text-red-400' },
  shorts: { label: 'Short', icon: Video, color: 'text-red-600 dark:text-red-400' },
  reel: { label: 'Reel', icon: Video, color: 'text-pink-600 dark:text-pink-400' },
  carousel: { label: 'Carousel', icon: Layers, color: 'text-purple-600 dark:text-purple-400' },
  article: { label: 'Article/Link', icon: LinkIcon, color: 'text-emerald-600 dark:text-emerald-400' },
  document: { label: 'Document/PDF', icon: FileUp, color: 'text-sky-600 dark:text-sky-400' },
}

export default function Queue() {
  const [allPosts, setAllPosts] = useState<Post[]>([])
  const [activeTab, setActiveTab] = useState('all')
  const [formatFilter, setFormatFilter] = useState<string>('all')
  const [platformFilter, setPlatformFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [timeZone, setTimeZone] = useState<string>(() => getStoredPreferredTimeZone())

  const [rescheduleTarget, setRescheduleTarget] = useState<Post | null>(null)
  const [rescheduleLocalValue, setRescheduleLocalValue] = useState('')
  const [logsTarget, setLogsTarget] = useState<Post | null>(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [postsRes, queueRes] = await Promise.all([
        api.get('/posts?limit=150'),
        api.get('/posts/queue'),
      ])

      const regularPosts: Post[] = Array.isArray(postsRes.data?.posts) ? postsRes.data.posts : []
      const scheduledPosts: Post[] = Array.isArray(postsRes.data?.scheduledPosts) ? postsRes.data.scheduledPosts : []
      const queuePosts: Post[] = Array.isArray(queueRes.data) ? queueRes.data : []

      const map = new Map<string, Post>()
      for (const p of regularPosts) {
        map.set(p._id, p)
      }
      for (const p of scheduledPosts) {
        if (!map.has(p._id)) {
          map.set(p._id, { ...p, isScheduledDoc: true })
        } else {
          const existing = map.get(p._id)!
          map.set(p._id, { ...existing, ...p, isScheduledDoc: true })
        }
      }
      for (const p of queuePosts) {
        if (!map.has(p._id)) map.set(p._id, p)
      }

      setAllPosts(Array.from(map.values()).sort((a, b) => {
        const ta = new Date(a.publishedAt || a.scheduledFor || a.createdAt).getTime()
        const tb = new Date(b.publishedAt || b.scheduledFor || b.createdAt).getTime()
        return tb - ta
      }))
    } catch {
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    api.get('/preferences')
      .then((res) => {
        const data = res.data || {}
        const tz = data.timezoneConfigured && isValidTimeZone(data.timezone)
          ? data.timezone
          : detectBrowserTimeZone()
        setTimeZone(tz)
        setStoredPreferredTimeZone(tz)
      })
      .catch(() => {})
  }, [])

  const publishNow = async (post: Post) => {
    setActionLoading(post._id)
    try {
      const res = await api.post(`/posts/${post._id}/publish`)
      toast.success(res.data?.message || 'Published live successfully!', {
        description: res.data?.postId ? `Platform ID: ${res.data.postId}` : undefined,
        duration: 6000,
      })
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to publish post')
      fetchData()
    } finally {
      setActionLoading(null)
    }
  }

  const retryPost = async (id: string) => {
    setActionLoading(id)
    try {
      const res = await api.post(`/posts/${id}/retry`)
      toast.success(res.data?.message || 'Post queued for retry')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to retry post')
    } finally {
      setActionLoading(null)
    }
  }

  const cancelPost = async (id: string) => {
    setActionLoading(id)
    try {
      await api.patch(`/posts/scheduled/${id}/cancel`)
      toast.success('Scheduled post cancelled')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel post')
    } finally {
      setActionLoading(null)
    }
  }

  const approve = async (post: Post) => {
    setActionLoading(post._id)
    try {
      if (post.isScheduledDoc || post.status === 'awaiting_approval') {
        await api.patch(`/posts/scheduled/${post._id}/approve`)
      } else {
        await api.put(`/posts/queue/${post._id}/approve`)
      }
      toast.success('Post approved')
      fetchData()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to approve post')
    } finally {
      setActionLoading(null)
    }
  }

  const deletePost = async (id: string) => {
    setActionLoading(id)
    try {
      await api.delete(`/posts/${id}`)
      toast.success('Post deleted')
      fetchData()
    } catch {
      toast.error('Failed to delete post')
    } finally {
      setActionLoading(null)
    }
  }

  const openReschedule = (post: Post) => {
    setRescheduleTarget(post)
    const base = post.scheduledFor ? new Date(post.scheduledFor) : new Date(Date.now() + 3600_000)
    setRescheduleLocalValue(formatDateTimeLocalInZone(base, timeZone))
  }

  const submitReschedule = async () => {
    if (!rescheduleTarget || !rescheduleLocalValue) return
    const utcIso = zonedLocalToUtcIso(rescheduleLocalValue, timeZone)
    if (!utcIso) {
      toast.error('Enter a valid date and time.')
      return
    }
    setActionLoading(rescheduleTarget._id)
    try {
      await api.patch(`/posts/scheduled/${rescheduleTarget._id}/reschedule`, {
        scheduledAt: utcIso,
        timezone: timeZone,
      })
      toast.success(`Rescheduled to ${formatInTimeZone(utcIso, timeZone)} (${timeZone})`)
      setRescheduleTarget(null)
      fetchData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Reschedule failed')
    } finally {
      setActionLoading(null)
    }
  }

  const getPostPlatforms = (post: Post): string[] => {
    const raw = Array.isArray(post.platforms) && post.platforms.length > 0
      ? post.platforms
      : (post.platform ? [post.platform] : [])
    const cleaned = raw.map((p) => normalizePlatformId(p)).filter((p) => p && p !== 'general')
    return Array.from(new Set(cleaned))
  }

  const distinctPlatforms = Array.from(new Set(allPosts.flatMap((p) => getPostPlatforms(p))))

  const filteredPosts = allPosts.filter((post) => {
    if (activeTab === 'published' && post.status !== 'published') return false
    if (activeTab === 'scheduled' && !['scheduled', 'awaiting_approval'].includes(post.status)) return false
    if (activeTab === 'queue' && !['queued', 'pending', 'approved', 'uploading', 'processing', 'publishing', 'retrying'].includes(post.status)) return false
    if (activeTab === 'failed' && !['failed', 'needs_action', 'partial'].includes(post.status)) return false
    if (activeTab === 'drafts' && !['draft', 'cancelled', 'rejected'].includes(post.status)) return false

    if (formatFilter !== 'all') {
      const pType = (post.postType || 'text').toLowerCase()
      if (formatFilter === 'short' ? !['short', 'shorts'].includes(pType) && !post.isShort : pType !== formatFilter) {
        return false
      }
    }
    if (platformFilter !== 'all') {
      if (!getPostPlatforms(post).includes(platformFilter)) return false
    }
    return true
  })

  const publishedCount = allPosts.filter((p) => p.status === 'published').length
  const scheduledCount = allPosts.filter((p) => ['scheduled', 'awaiting_approval'].includes(p.status)).length
  const queueCount = allPosts.filter((p) => ['queued', 'pending', 'approved', 'uploading', 'processing', 'publishing', 'retrying'].includes(p.status)).length
  const failedCount = allPosts.filter((p) => ['failed', 'needs_action', 'partial'].includes(p.status)).length
  const draftsCount = allPosts.filter((p) => ['draft', 'cancelled', 'rejected'].includes(p.status)).length

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Queue &amp; Publishing History</h1>
            <Badge variant="outline" className="gap-1 text-[11px] font-normal">
              <Globe className="h-3 w-3 text-primary" />
              {timeZone} ({getUtcOffsetLabel(timeZone)})
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Track exact destination platforms, live publishing states, retries, logs, and history across every connected channel.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} className="gap-1.5">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            Refresh
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link to="/dashboard/composer">
              <Sparkles className="h-4 w-4" />
              Create Post
            </Link>
          </Button>
        </div>
      </div>

      {/* Status Tabs & Filters */}
      <div className="space-y-3">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 justify-start">
            <TabsTrigger value="all">All ({allPosts.length})</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled ({scheduledCount})</TabsTrigger>
            <TabsTrigger value="queue">Active / Queue ({queueCount})</TabsTrigger>
            <TabsTrigger value="published">Published ({publishedCount})</TabsTrigger>
            <TabsTrigger value="failed">Issues ({failedCount})</TabsTrigger>
            <TabsTrigger value="drafts">Drafts &amp; Cancelled ({draftsCount})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-muted-foreground font-medium mr-1">Format:</span>
            {['all', 'text', 'image', 'video', 'short', 'reel', 'carousel', 'article', 'document'].map((fmt) => {
              const active = formatFilter === fmt
              const cfg = formatConfig[fmt]
              return (
                <Button
                  key={fmt}
                  variant={active ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFormatFilter(fmt)}
                  className="h-7 text-xs px-2.5 rounded-full capitalize"
                >
                  {cfg?.icon && <cfg.icon className="h-3 w-3 mr-1" />}
                  {fmt === 'all' ? 'All' : cfg?.label || fmt}
                </Button>
              )
            })}
          </div>

          {distinctPlatforms.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-muted-foreground font-medium mr-1">Platform:</span>
              <Button
                variant={platformFilter === 'all' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setPlatformFilter('all')}
              >
                All
              </Button>
              {distinctPlatforms.map((plt) => (
                <Button
                  key={plt}
                  variant={platformFilter === plt ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7 text-xs px-2 gap-1"
                  onClick={() => setPlatformFilter(plt)}
                >
                  <PlatformIcon platform={plt} className="h-3 w-3" />
                  {getPlatformLabel(plt)}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : filteredPosts.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center space-y-3">
            <div className="p-3 bg-muted rounded-full w-fit mx-auto">
              <FileText className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium">No posts match this view</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Switch filters or open the platform-wise Composer to create and schedule content.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard/composer">Go to Composer</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => {
            const status = statusConfig[post.status] || statusConfig.draft
            const StatusIcon = status.icon
            const pType = (post.postType || 'text').toLowerCase()
            const fmt = formatConfig[pType] || formatConfig.text
            const FmtIcon = fmt.icon
            const platforms = getPostPlatforms(post)
            const primaryPlatform = platforms[0] || post.platform || 'general'
            const externalId = post.platformPostId || post.externalPostId || null
            const postUrl = post.resultUrl || getPlatformPostUrl(primaryPlatform, externalId, { isShort: post.isShort, postType: post.postType })
            const isActionablePublish = ['queued', 'pending', 'approved', 'draft', 'scheduled'].includes(post.status)
            const isFailed = ['failed', 'needs_action', 'retrying'].includes(post.status)
            const isCancellable = post.isScheduledDoc && !['published', 'cancelled'].includes(post.status)
            const displayTz = isValidTimeZone(post.timezone) ? post.timezone! : timeZone

            return (
              <Card key={post._id} className="transition-shadow hover:shadow-sm bg-card">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <PlatformIcon platform={primaryPlatform} className={cn('h-3.5 w-3.5', getPlatformMeta(primaryPlatform).accentClass)} />
                        {platforms.length > 1
                          ? `Multi-platform publication (${platforms.map(getPlatformLabel).join(', ')})`
                          : getPublicationLabel(primaryPlatform)}
                      </p>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className={cn('gap-1 text-xs font-medium', status.badgeClass)}>
                          <StatusIcon className={cn('h-3 w-3', ['processing', 'publishing', 'uploading'].includes(post.status) && 'animate-spin')} />
                          {status.label}
                        </Badge>

                        <Badge variant="outline" className="gap-1 text-xs font-normal bg-muted/40">
                          <FmtIcon className={cn('h-3 w-3', fmt.color)} />
                          {post.isShort && pType === 'video' ? 'Short' : fmt.label}
                        </Badge>

                        {platforms.length > 0 ? platforms.map((plt) => {
                          const meta = getPlatformMeta(plt)
                          return (
                            <span
                              key={plt}
                              className={cn('inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border', meta.badgeClass)}
                            >
                              <PlatformIcon platform={plt} className="h-3 w-3" />
                              {meta.label}
                            </span>
                          )
                        }) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border bg-muted text-muted-foreground">
                            Platform unspecified
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right text-[11px] text-muted-foreground shrink-0 space-y-0.5">
                      {post.publishedAt ? (
                        <>
                          <p>Published {formatInTimeZone(post.publishedAt, displayTz)}</p>
                          <p className="opacity-75">{displayTz} · {formatDistanceToNow(new Date(post.publishedAt), { addSuffix: true })}</p>
                        </>
                      ) : post.scheduledFor ? (
                        <>
                          <p className="font-medium text-foreground/85">Scheduled: {formatInTimeZone(post.scheduledFor, displayTz)}</p>
                          <p className="opacity-75">{displayTz} ({getUtcOffsetLabel(displayTz, post.scheduledFor)})</p>
                        </>
                      ) : (
                        <p>Created {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</p>
                      )}
                    </div>
                  </div>

                  {post.title && (
                    <p className="text-sm font-semibold text-foreground">{post.title}</p>
                  )}

                  <p className="text-sm whitespace-pre-line text-foreground/90 line-clamp-4">
                    {post.content}
                  </p>

                  {/* Child per-platform publication results */}
                  {Array.isArray(post.childPublications) && post.childPublications.length > 0 && (
                    <div className="rounded-lg border border-border bg-muted/25 p-2.5 space-y-1.5">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                        Per-Platform Destinations
                      </p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {post.childPublications.map((child) => {
                          const cMeta = getPlatformMeta(child.platform)
                          const cStatus = statusConfig[child.status] || statusConfig.draft
                          const cUrl = getPlatformPostUrl(child.platform, child.externalPostId || child.platformPostId, {
                            isShort: child.isShort,
                            postType: child.postType,
                          })
                          return (
                            <div key={child._id} className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <PlatformIcon platform={child.platform} className={cn('h-3.5 w-3.5 shrink-0', cMeta.accentClass)} />
                                <span className="font-medium truncate">{cMeta.label}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge variant="outline" className={cn('text-[10px] py-0 px-1.5', cStatus.badgeClass)}>
                                  {cStatus.label}
                                </Badge>
                                {cUrl && (
                                  <a href={cUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline" title={`View on ${cMeta.label}`}>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Media preview */}
                  {(pType.includes('video') || pType === 'short' || pType === 'reel') && post.mediaUrls?.[0] && (
                    <div className="rounded-lg overflow-hidden border max-w-md bg-black">
                      <video src={post.mediaUrls[0]} controls className="w-full max-h-56 object-contain" />
                    </div>
                  )}
                  {(pType.includes('image') || pType === 'carousel') && !pType.includes('video') && post.mediaUrls?.[0] && (
                    <div className="rounded-lg overflow-hidden border max-w-xs max-h-40 bg-muted/20">
                      <img src={post.mediaUrls[0]} alt="Attached media" className="w-full h-full object-cover max-h-40" />
                    </div>
                  )}

                  {post.linkUrl && (
                    <div className="rounded-md border bg-muted/30 p-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="truncate">
                        <p className="font-medium text-foreground truncate">{post.title || post.linkUrl}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{post.linkUrl}</p>
                      </div>
                      <Button asChild variant="ghost" size="sm" className="h-7 shrink-0">
                        <a href={post.linkUrl} target="_blank" rel="noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  )}

                  {post.lastError && (
                    <div className="p-2.5 rounded-md bg-red-50/90 border border-red-200 dark:bg-red-950/35 dark:border-red-500/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{post.lastError}</span>
                      </div>
                      {post.isScheduledDoc && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => retryPost(post._id)}
                          disabled={actionLoading === post._id}
                          className="h-6 px-2 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:text-red-200 dark:hover:bg-red-500/20 shrink-0"
                        >
                          {actionLoading === post._id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                          Retry
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs">
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground min-w-0">
                      {externalId && (
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-[10px] truncate max-w-[240px]">
                          ID: {externalId}
                        </span>
                      )}
                      {typeof post.retryCount === 'number' && post.retryCount > 0 && (
                        <span className="text-[10px]">
                          Retries: {post.retryCount}/{post.maxRetries || 3}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {Array.isArray(post.publishLogs) && post.publishLogs.length > 0 && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => setLogsTarget(post)}>
                          <ScrollText className="h-3 w-3" />
                          Logs
                        </Button>
                      )}

                      {post.status === 'awaiting_approval' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => approve(post)}
                          disabled={actionLoading === post._id}
                          className="h-7 text-xs gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </Button>
                      )}

                      {post.status === 'published' && postUrl && (
                        <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
                          <a href={postUrl} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3 w-3" />
                            View on {getPlatformLabel(primaryPlatform)}
                          </a>
                        </Button>
                      )}

                      {post.isScheduledDoc && post.status !== 'published' && (
                        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => openReschedule(post)}>
                          <CalendarClock className="h-3 w-3" />
                          Reschedule
                        </Button>
                      )}

                      {isFailed && post.isScheduledDoc && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => retryPost(post._id)}
                          disabled={actionLoading === post._id}
                          className="h-7 text-xs gap-1"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry
                        </Button>
                      )}

                      {isActionablePublish && (
                        <Button
                          size="sm"
                          onClick={() => publishNow(post)}
                          disabled={actionLoading === post._id}
                          className="h-7 text-xs gap-1"
                        >
                          {actionLoading === post._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                          Publish Now
                        </Button>
                      )}

                      {isCancellable && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => cancelPost(post._id)}
                          disabled={actionLoading === post._id}
                          className="h-7 text-xs gap-1 text-amber-700 dark:text-amber-300"
                        >
                          <Ban className="h-3 w-3" />
                          Cancel
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deletePost(post._id)}
                        disabled={actionLoading === post._id}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                        title="Delete post"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Reschedule Dialog */}
      <Dialog open={Boolean(rescheduleTarget)} onOpenChange={(o) => !o && setRescheduleTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Post</DialogTitle>
            <DialogDescription>
              Pick a new local date &amp; time in <strong>{timeZone}</strong> ({getUtcOffsetLabel(timeZone)}). Saved accurately as UTC.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs">New Scheduled Date &amp; Time ({timeZone})</Label>
            <Input
              type="datetime-local"
              value={rescheduleLocalValue}
              onChange={(e) => setRescheduleLocalValue(e.target.value)}
            />
            {rescheduleLocalValue && (
              <p className="text-[11px] text-muted-foreground">
                UTC instant: <span className="font-mono">{zonedLocalToUtcIso(rescheduleLocalValue, timeZone) || '—'}</span>
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button onClick={submitReschedule} disabled={!rescheduleLocalValue || actionLoading === rescheduleTarget?._id}>
              Save Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publish Logs Dialog */}
      <Dialog open={Boolean(logsTarget)} onOpenChange={(o) => !o && setLogsTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Publishing Audit Logs</DialogTitle>
            <DialogDescription>
              {logsTarget ? getPublicationLabel(getPostPlatforms(logsTarget)[0] || logsTarget.platform) : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto py-1">
            {(logsTarget?.publishLogs || []).map((log, i) => (
              <div key={i} className="rounded-md border bg-muted/30 p-2.5 text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{log.event || 'event'}</span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {log.at ? formatInTimeZone(log.at, timeZone) : ''}
                  </span>
                </div>
                <p className="text-muted-foreground break-words">{log.detail}</p>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogsTarget(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
