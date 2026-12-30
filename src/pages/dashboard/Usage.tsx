import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  Cpu,
  KeyRound,
  Layers,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface WindowBucket {
  consumed?: number
  used?: number
  reserved?: number
  released?: number
  total?: number
  limit?: number | null
  remaining?: number | null
  unlimited?: boolean
  resetAt?: string | null
  periodKey?: string
}

interface UsageSummary {
  periodKey?: string
  timezone?: string
  plan?: string
  planName?: string
  status?: string
  billingCycle?: string
  subscriptionStart?: string | null
  subscriptionExpiry?: string | null
  renewalDate?: string | null
  remainingDays?: number | null
  resetsAt?: {
    daily?: string | null
    weekly?: string | null
    monthly?: string | null
    yearly?: string | null
  }
  unlimitedPosts?: boolean
  unlimitedAi?: boolean
  isComplimentary?: boolean
  features?: Record<string, boolean>
  limits?: Record<string, any>
  baseLimits?: Record<string, any>
  buckets?: {
    posts?: Record<string, WindowBucket>
    aiCredits?: Record<string, WindowBucket>
    apiCalls?: Record<string, WindowBucket>
    socialAccounts?: { used?: number; limit?: number | null; remaining?: number | null; unlimited?: boolean }
    teamSeats?: { used?: number; limit?: number | null; remaining?: number | null; unlimited?: boolean }
  }
  postStats?: {
    scheduled?: number
    published?: number
    failed?: number
    queued?: number
  }
  recentLedger?: Array<{
    _id?: string
    category: string
    operation: string
    amount: number
    previousBalance?: number
    newBalance?: number
    source?: string
    status?: string
    reason?: string
    createdAt: string
    metadata?: Record<string, any>
  }>
  adjustments?: Array<{
    _id?: string
    category: string
    period?: string
    adjustmentType: string
    amount: number
    reason?: string
    startsAt?: string
    expiresAt?: string | null
    createdAt?: string
  }>
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  active: { label: 'Active', className: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300' },
  free: { label: 'Free Tier', className: 'bg-slate-500/15 text-slate-700 border-slate-400/30 dark:text-slate-300' },
  trialing: { label: 'Trial', className: 'bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300' },
  pending_payment: { label: 'Pending Payment', className: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300' },
  past_due: { label: 'Past Due', className: 'bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300' },
  grace_period: { label: 'Grace Period', className: 'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-300' },
  expired: { label: 'Expired', className: 'bg-destructive/15 text-destructive border-destructive/30' },
  suspended: { label: 'Suspended', className: 'bg-destructive/15 text-destructive border-destructive/30' },
  manually_granted: { label: 'Manually Granted', className: 'bg-violet-500/15 text-violet-700 border-violet-500/30 dark:text-violet-300' },
  manually_extended: { label: 'Manually Extended', className: 'bg-indigo-500/15 text-indigo-700 border-indigo-500/30 dark:text-indigo-300' },
}

const DURATION_LABEL: Record<string, string> = {
  monthly: 'Monthly (1 month)',
  quarterly: 'Quarterly (3 months)',
  half_yearly: 'Half-Yearly (6 months)',
  yearly: 'Yearly (12 months)',
}

function formatDateInTz(value?: string | null, tz?: string): string {
  if (!value) return '—'
  const dt = new Date(value)
  if (Number.isNaN(dt.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz || 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(dt)
  } catch {
    return dt.toLocaleString()
  }
}

function BucketProgressRow({
  label,
  bucket,
  resetAt,
  tz,
}: {
  label: string
  bucket?: WindowBucket
  resetAt?: string | null
  tz?: string
}) {
  const consumed = bucket?.consumed ?? bucket?.used ?? 0
  const reserved = bucket?.reserved ?? 0
  const released = bucket?.released ?? 0
  const effectiveUsed = bucket?.total ?? consumed + reserved
  const unlimited = Boolean(bucket?.unlimited || bucket?.limit === null || bucket?.limit === undefined)
  const limit = bucket?.limit ?? null
  const remaining = unlimited ? null : Math.max(0, bucket?.remaining ?? (limit !== null ? limit - effectiveUsed : 0))
  const pct = !unlimited && limit && limit > 0 ? Math.min(100, Math.round((effectiveUsed / limit) * 100)) : 0
  const warn = !unlimited && pct >= 80
  const exhausted = !unlimited && limit !== null && remaining !== null && remaining <= 0

  return (
    <div className="space-y-1.5 rounded-lg border border-border/70 bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="font-mono text-muted-foreground">
          {unlimited ? `${effectiveUsed} used · Unlimited` : `${effectiveUsed} / ${limit} (${remaining} left)`}
        </span>
      </div>
      {!unlimited && (
        <Progress
          value={pct}
          className={cn(
            'h-2',
            exhausted ? '[&>div]:bg-destructive' : warn ? '[&>div]:bg-amber-500' : ''
          )}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span>Consumed: <strong className="text-foreground">{consumed}</strong></span>
          <span>Reserved: <strong className="text-foreground">{reserved}</strong></span>
          {released > 0 && <span>Released: <strong className="text-foreground">{released}</strong></span>}
        </div>
        {(resetAt || bucket?.resetAt) && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> Resets {formatDateInTz(resetAt || bucket?.resetAt, tz)}
          </span>
        )}
      </div>
      {exhausted && (
        <p className="text-[11px] text-destructive font-medium flex items-center gap-1 pt-0.5">
          <AlertTriangle className="h-3 w-3 shrink-0" /> Window limit reached until next reset or plan upgrade.
        </p>
      )}
    </div>
  )
}

export default function Usage() {
  const [usage, setUsage] = useState<UsageSummary | null>(null)
  const [postCounts, setPostCounts] = useState<{ scheduled: number; published: number; failed: number }>({
    scheduled: 0,
    published: 0,
    failed: 0,
  })
  const [loading, setLoading] = useState(true)

  const loadUsage = async () => {
    setLoading(true)
    try {
      const [usageRes, postsRes] = await Promise.allSettled([
        api.get('/user/usage'),
        api.get('/posts?limit=100'),
      ])
      if (usageRes.status === 'fulfilled') {
        const u = usageRes.value.data?.usage || null
        setUsage(u)
        if (u?.postStats) {
          setPostCounts({
            scheduled: u.postStats.scheduled || 0,
            published: u.postStats.published || 0,
            failed: u.postStats.failed || 0,
          })
        }
      }
      if (postsRes.status === 'fulfilled' && Array.isArray(postsRes.value.data?.posts || postsRes.value.data)) {
        const list = postsRes.value.data?.posts || postsRes.value.data || []
        const stats = list.reduce(
          (acc: { scheduled: number; published: number; failed: number }, p: any) => {
            if (p.status === 'scheduled' || p.status === 'queued') acc.scheduled += 1
            else if (p.status === 'published' || p.status === 'partially_published') acc.published += 1
            else if (p.status === 'failed') acc.failed += 1
            return acc
          },
          { scheduled: 0, published: 0, failed: 0 }
        )
        setPostCounts((prev) => ({
          scheduled: prev.scheduled || stats.scheduled,
          published: prev.published || stats.published,
          failed: prev.failed || stats.failed,
        }))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsage()
  }, [])

  if (loading && !usage) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  const tz = usage?.timezone || 'Asia/Karachi'
  const statusInfo = STATUS_BADGE[usage?.status || 'free'] || STATUS_BADGE.free
  const resets = usage?.resetsAt || {}
  const socialAcc = usage?.buckets?.socialAccounts
  const teamSeats = usage?.buckets?.teamSeats

  const anyExhausted = ['posts', 'aiCredits', 'apiCalls'].some((cat) => {
    const group = (usage?.buckets as any)?.[cat]
    if (!group) return false
    return ['daily', 'weekly', 'monthly', 'yearly'].some((win) => {
      const b = group[win]
      return b && !b.unlimited && b.limit !== null && b.remaining !== null && b.remaining <= 0
    })
  })

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
            <Activity className="h-6 w-6 text-primary" /> Workspace Usage & Quotas
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time database usage across daily, weekly, monthly, and yearly billing windows ({tz}).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadUsage} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} />
            Refresh
          </Button>
          <Button size="sm" asChild>
            <Link to="/dashboard/billing">Manage Plan & Upgrade</Link>
          </Button>
        </div>
      </div>

      {anyExhausted && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">One or more quota windows are exhausted</p>
              <p className="text-xs text-muted-foreground">
                Daily, weekly, monthly, and yearly ceilings apply simultaneously. Upgrade your plan or wait for the next reset window.
              </p>
            </div>
          </div>
          <Button size="sm" asChild>
            <Link to="/dashboard/billing">View Plans</Link>
          </Button>
        </div>
      )}

      {/* Subscription Summary */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <CardTitle className="text-lg capitalize">{usage?.planName || usage?.plan || 'Free'} Plan</CardTitle>
                <Badge variant="outline" className={statusInfo.className}>
                  {statusInfo.label}
                </Badge>
                {usage?.isComplimentary && (
                  <Badge variant="outline" className="bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30">
                    Admin Granted
                  </Badge>
                )}
              </div>
              <CardDescription className="pt-1">
                Billing duration: {DURATION_LABEL[usage?.billingCycle || 'monthly'] || usage?.billingCycle || 'Monthly'} · Period Key: {usage?.periodKey || '—'}
              </CardDescription>
            </div>
            {usage?.remainingDays !== null && usage?.remainingDays !== undefined && (
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-right">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Remaining Days</p>
                <p className="text-lg font-bold text-foreground">{usage.remainingDays} days</p>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-lg border p-3 bg-muted/20">
            <p className="text-muted-foreground flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> Subscription Start</p>
            <p className="font-semibold text-foreground mt-1">{formatDateInTz(usage?.subscriptionStart, tz)}</p>
          </div>
          <div className="rounded-lg border p-3 bg-muted/20">
            <p className="text-muted-foreground flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Subscription Expiry</p>
            <p className="font-semibold text-foreground mt-1">{formatDateInTz(usage?.subscriptionExpiry, tz)}</p>
          </div>
          <div className="rounded-lg border p-3 bg-muted/20">
            <p className="text-muted-foreground flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" /> Next Renewal</p>
            <p className="font-semibold text-foreground mt-1">{formatDateInTz(usage?.renewalDate, tz)}</p>
          </div>
          <div className="rounded-lg border p-3 bg-muted/20">
            <p className="text-muted-foreground flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Workspace Timezone</p>
            <p className="font-semibold text-foreground mt-1">{tz}</p>
          </div>
        </CardContent>
      </Card>

      {/* One Post = One Credit + Live Post Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="md:col-span-2 border-primary/25 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" /> One Post, One Credit Rule
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Every unique publishing job consumes <strong className="text-foreground">1 post credit</strong> regardless of how many connected Facebook, Instagram, YouTube, TikTok, or LinkedIn accounts receive it. Retries do not deduct extra credits, and total-failure or pre-publish cancellations release the credit automatically.
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Scheduled / Queued</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-2xl font-bold">{postCounts.scheduled}</span>
            <Clock className="h-5 w-5 text-sky-500" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">Published / Failed</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4" /> {postCounts.published}
              </span>
              <span className="text-2xl font-bold text-destructive flex items-center gap-1">
                <XCircle className="h-4 w-4" /> {postCounts.failed}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Connected Accounts & Team Seats */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> Connected Social Accounts</span>
              <Link to="/dashboard/connect" className="text-xs font-normal text-primary hover:underline">Manage Connections</Link>
            </CardTitle>
            <CardDescription className="text-xs">Across the 5 supported platforms (Facebook, Instagram, YouTube, TikTok, LinkedIn)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium">Accounts Linked</span>
              <span className="font-mono">
                {socialAcc?.unlimited || !socialAcc?.limit
                  ? `${socialAcc?.used ?? 0} linked (Custom)`
                  : `${socialAcc?.used ?? 0} / ${socialAcc.limit} (${Math.max(0, socialAcc.remaining ?? 0)} available)`}
              </span>
            </div>
            {socialAcc?.limit && !socialAcc?.unlimited && (
              <Progress value={Math.min(100, Math.round(((socialAcc.used ?? 0) / socialAcc.limit) * 100))} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Workspace Team Seats</span>
              <Link to="/dashboard/team" className="text-xs font-normal text-primary hover:underline">Manage Team</Link>
            </CardTitle>
            <CardDescription className="text-xs">Workspace owner counts as 1 seat; pending invites also count toward capacity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium">Seats Allocated</span>
              <span className="font-mono">
                {teamSeats?.unlimited || !teamSeats?.limit
                  ? `${teamSeats?.used ?? 1} used (Custom)`
                  : `${teamSeats?.used ?? 1} / ${teamSeats.limit} (${Math.max(0, teamSeats.remaining ?? 0)} open)`}
              </span>
            </div>
            {teamSeats?.limit && !teamSeats?.unlimited && (
              <Progress value={Math.min(100, Math.round(((teamSeats.used ?? 1) / teamSeats.limit) * 100))} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Multi-Window Quota Grids */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="h-4 w-4 text-primary" /> Publishing Post Quotas
            </CardTitle>
            <CardDescription className="text-xs">Simultaneous daily, weekly, monthly & yearly caps</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <BucketProgressRow label="Daily Posts" bucket={usage?.buckets?.posts?.daily} resetAt={resets.daily} tz={tz} />
            <BucketProgressRow label="Weekly Posts (Mon reset)" bucket={usage?.buckets?.posts?.weekly} resetAt={resets.weekly} tz={tz} />
            <BucketProgressRow label="Monthly Posts (Cycle)" bucket={usage?.buckets?.posts?.monthly} resetAt={resets.monthly} tz={tz} />
            <BucketProgressRow label="Yearly Ceiling (12 mo)" bucket={usage?.buckets?.posts?.yearly} resetAt={resets.yearly} tz={tz} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> AI Generation Credits
            </CardTitle>
            <CardDescription className="text-xs">Weighted by content complexity; failed requests are refunded</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <BucketProgressRow label="Daily AI Credits" bucket={usage?.buckets?.aiCredits?.daily} resetAt={resets.daily} tz={tz} />
            <BucketProgressRow label="Weekly AI Credits" bucket={usage?.buckets?.aiCredits?.weekly} resetAt={resets.weekly} tz={tz} />
            <BucketProgressRow label="Monthly AI Credits" bucket={usage?.buckets?.aiCredits?.monthly} resetAt={resets.monthly} tz={tz} />
            <BucketProgressRow label="Yearly AI Ceiling" bucket={usage?.buckets?.aiCredits?.yearly} resetAt={resets.yearly} tz={tz} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" /> Customer Public API Calls
            </CardTitle>
            <CardDescription className="text-xs">Tracks x-api-key public API requests only (dashboard browsing excluded)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <BucketProgressRow label="Daily API Calls" bucket={usage?.buckets?.apiCalls?.daily} resetAt={resets.daily} tz={tz} />
            <BucketProgressRow label="Weekly API Calls" bucket={usage?.buckets?.apiCalls?.weekly} resetAt={resets.weekly} tz={tz} />
            <BucketProgressRow label="Monthly API Calls" bucket={usage?.buckets?.apiCalls?.monthly} resetAt={resets.monthly} tz={tz} />
            <BucketProgressRow label="Yearly API Ceiling" bucket={usage?.buckets?.apiCalls?.yearly} resetAt={resets.yearly} tz={tz} />
          </CardContent>
        </Card>
      </div>

      {/* Active Manual Adjustments & Recent Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" /> Active Manual Quota Adjustments
            </CardTitle>
            <CardDescription className="text-xs">Custom limits or bonus grants applied by Super Admin</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {!usage?.adjustments?.length ? (
              <p className="text-muted-foreground py-4 text-center">No active manual quota adjustments on this workspace.</p>
            ) : (
              usage.adjustments.map((adj, idx) => (
                <div key={adj._id || idx} className="rounded-lg border p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold capitalize text-foreground">
                      {adj.category} · {adj.adjustmentType.replace(/_/g, ' ')} ({adj.period || 'monthly'})
                    </p>
                    <p className="text-muted-foreground">{adj.reason || 'Administrative adjustment'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="outline">{adj.amount}</Badge>
                    {adj.expiresAt && (
                      <p className="text-[10px] text-muted-foreground mt-1">Expires {formatDateInTz(adj.expiresAt, tz)}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" /> Recent Usage Ledger
            </CardTitle>
            <CardDescription className="text-xs">Latest quota reservations, commits, releases & adjustments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs max-h-80 overflow-y-auto">
            {!usage?.recentLedger?.length ? (
              <p className="text-muted-foreground py-4 text-center">No quota consumption events recorded yet.</p>
            ) : (
              usage.recentLedger.map((entry, idx) => (
                <div key={entry._id || idx} className="rounded-lg border p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground capitalize truncate">
                      {entry.category} · {entry.operation}
                      {entry.metadata?.destinationCount ? ` (${entry.metadata.destinationCount} destinations — 1 credit)` : ''}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {entry.reason || entry.source || 'workspace'} · {formatDateInTz(entry.createdAt, tz)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge
                      variant="outline"
                      className={cn(
                        'font-mono text-[11px]',
                        entry.operation === 'release'
                          ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          : ''
                      )}
                    >
                      {entry.operation === 'release' ? `+${entry.amount} released` : `${entry.amount}`}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
