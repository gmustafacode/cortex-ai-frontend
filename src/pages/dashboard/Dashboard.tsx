import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FileText,
  Send,
  Clock,
  Layers,
  PenLine,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertCircle,
  Sparkles,
  Calendar,
  Link2,
  ArrowRight,
  Copy,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

interface DashboardStats {
  totalPosts: number
  publishedPosts: number
  scheduledPosts: number
  queuedPosts: number
}

interface Post {
  _id: string
  content: string
  status: string
  platforms: string[]
  platform?: string
  postType?: string
  createdAt: string
  scheduledFor?: string
  publishedAt?: string
  lastError?: string
}

const statusConfig: Record<string, { label: string; badgeClass: string; icon: React.ElementType }> = {
  published: { label: 'Published', badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: CheckCircle },
  scheduled: { label: 'Scheduled', badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: Clock },
  queued: { label: 'Queued', badgeClass: 'bg-primary/15 text-primary border-primary/30', icon: AlertCircle },
  approved: { label: 'Approved', badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30', icon: CheckCircle },
  pending: { label: 'Awaiting Approval', badgeClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30', icon: Clock },
  awaiting_approval: { label: 'Awaiting Approval', badgeClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30', icon: Clock },
  failed: { label: 'Failed', badgeClass: 'bg-destructive/15 text-destructive border-destructive/30', icon: XCircle },
  needs_action: { label: 'Needs Action', badgeClass: 'bg-destructive/15 text-destructive border-destructive/30', icon: XCircle },
  draft: { label: 'Draft', badgeClass: 'bg-muted text-muted-foreground border-border', icon: FileText },
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [accountsCount, setAccountsCount] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)

  const fetchData = async () => {
    try {
      const [analyticsRes, postsRes, accRes] = await Promise.all([
        api.get('/analytics'),
        api.get('/posts?limit=100'),
        api.get('/social/accounts'),
      ])
      const a = analyticsRes.data
      setStats({
        totalPosts: a.totals?.totalPosts ?? 0,
        publishedPosts: a.totals?.published ?? 0,
        scheduledPosts: a.totals?.scheduled ?? 0,
        queuedPosts: a.totals?.queued ?? 0,
      })
      setAccountsCount(Array.isArray(accRes.data) ? accRes.data.length : 0)
      const regularPosts: Post[] = Array.isArray(postsRes.data?.posts) ? postsRes.data.posts : []
      const scheduledPosts: Post[] = Array.isArray(postsRes.data?.scheduledPosts) ? postsRes.data.scheduledPosts : []
      const merged = new Map<string, Post>()
      ;[...regularPosts, ...scheduledPosts].forEach((post) => merged.set(post._id, post))
      setPosts(
        Array.from(merged.values())
          .sort((x, y) => {
            const dateFor = (p: Post) => p.publishedAt || p.scheduledFor || p.createdAt
            return new Date(dateFor(y)).getTime() - new Date(dateFor(x)).getTime()
          })
          .slice(0, 8)
      )
    } catch {
      toast.error('Failed to load workspace overview')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const triggerAI = async () => {
    setTriggering(true)
    try {
      await api.post('/ai/batch')
      toast.success('AI draft batch queued for review')
      setTimeout(fetchData, 1500)
    } catch {
      toast.error('Failed to generate AI batch')
    } finally {
      setTriggering(false)
    }
  }

  const duplicatePost = async (id: string) => {
    try {
      await api.post(`/posts/${id}/duplicate`)
      toast.success('Post duplicated as draft')
      fetchData()
    } catch {
      toast.error('Failed to duplicate post')
    }
  }

  return (
    <div className="p-5 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Studio Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {user?.workspace?.name || `${user?.name?.split(' ')[0] || 'Workspace'} Studio`}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {accountsCount} connected channel{accountsCount === 1 ? '' : 's'} · {stats?.scheduledPosts ?? 0} scheduled
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} className="h-8 text-xs gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={triggerAI} disabled={triggering} className="h-8 text-xs gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> {triggering ? 'Generating...' : 'AI Draft Batch'}
          </Button>
          <Link to="/dashboard/calendar">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </Button>
          </Link>
          <Link to="/dashboard/composer">
            <Button size="sm" className="h-8 text-xs gap-1.5">
              <PenLine className="h-3.5 w-3.5" /> New Post
            </Button>
          </Link>
        </div>
      </div>

      {/* Onboarding Checklist when no accounts connected */}
      {!loading && accountsCount === 0 && (
        <Card className="border-primary/40 bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" /> Complete Workspace Setup
            </CardTitle>
            <CardDescription>Connect your first social channel to start scheduling and publishing.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <Link to="/dashboard/connect" className="border rounded-lg p-3 hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">1. Connect a Channel</p>
                <p className="text-xs text-muted-foreground">YouTube, TikTok, Instagram, Facebook, LinkedIn</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link to="/dashboard/business" className="border rounded-lg p-3 hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">2. Add Brand Profile</p>
                <p className="text-xs text-muted-foreground">Set tone, products &amp; target audience</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link to="/dashboard/composer" className="border rounded-lg p-3 hover:border-primary transition-colors flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">3. Schedule First Post</p>
                <p className="text-xs text-muted-foreground">Preview &amp; publish across channels</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Clean KPI Row */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Posts', value: stats?.totalPosts ?? 0, icon: FileText },
          { label: 'Published', value: stats?.publishedPosts ?? 0, icon: Send },
          { label: 'Scheduled', value: stats?.scheduledPosts ?? 0, icon: Clock },
          { label: 'Connected Channels', value: accountsCount, icon: Link2 },
        ].map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                {loading ? (
                  <Skeleton className="h-7 w-12 mt-1" />
                ) : (
                  <p className="text-2xl font-bold tracking-tight mt-0.5">{kpi.value}</p>
                )}
              </div>
              <div className="h-9 w-9 rounded-md border bg-muted/40 flex items-center justify-center text-muted-foreground">
                <kpi.icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <div>
            <CardTitle className="text-base">Recent Posts &amp; Queue</CardTitle>
            <CardDescription className="text-xs">Latest published, scheduled, and pending items across your channels.</CardDescription>
          </div>
          <Link to="/dashboard/queue">
            <Button variant="ghost" size="sm" className="text-xs gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No posts yet. Open <Link to="/dashboard/composer" className="text-primary hover:underline">Studio Composer</Link> to create your first post.
            </div>
          ) : (
            <div className="divide-y">
              {posts.map((post) => {
                const sc = statusConfig[post.status] || statusConfig.draft
                const Icon = sc.icon
                const platforms = post.platforms?.length ? post.platforms : post.platform ? [post.platform] : ['general']
                return (
                  <div key={post._id} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium truncate">{post.content || '(No text)'}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        {platforms.map((p) => (
                          <Badge key={p} variant="outline" className="text-[10px] capitalize py-0 px-1.5">{p}</Badge>
                        ))}
                        <span>·</span>
                        <span>{formatDistanceToNow(new Date(post.publishedAt || post.scheduledFor || post.createdAt), { addSuffix: true })}</span>
                        {post.lastError && <span className="text-destructive truncate max-w-xs">· {post.lastError}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className={`gap-1 text-[11px] ${sc.badgeClass}`}>
                        <Icon className="h-3 w-3" /> {sc.label}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        title="Duplicate post"
                        onClick={() => duplicatePost(post._id)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
