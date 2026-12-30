import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Sparkles, Send, Infinity as InfinityIcon, Activity } from 'lucide-react'

interface UsageSummary {
  plan?: string
  planName?: string
  unlimitedPosts?: boolean
  unlimitedAi?: boolean
  buckets?: {
    posts?: {
      monthly?: { consumed?: number; used?: number; reserved?: number; limit?: number | null; unlimited?: boolean }
    }
    aiCredits?: {
      monthly?: { consumed?: number; used?: number; reserved?: number; limit?: number | null; unlimited?: boolean }
    }
    socialAccounts?: { used?: number; limit?: number | null; unlimited?: boolean }
  }
}

export function QuotaTracker() {
  const [usage, setUsage] = useState<UsageSummary | null>(null)

  useEffect(() => {
    api.get('/user/usage')
      .then((res) => setUsage(res.data?.usage || null))
      .catch(() => {
        api.get('/user/limits')
          .then((res) => {
            const d = res.data
            if (!d) return
            setUsage({
              plan: d.plan,
              unlimitedPosts: d.unlimitedPosts,
              unlimitedAi: d.unlimitedAi,
              buckets: {
                posts: { monthly: { consumed: d.usage?.postsPublished || 0, limit: d.limits?.postsPerMonth ?? 10 } },
                aiCredits: { monthly: { consumed: d.usage?.aiCalls || 0, limit: d.limits?.aiCallsPerMonth ?? 30 } },
              },
            })
          })
          .catch(() => {})
      })
  }, [])

  if (!usage) return null

  const postBucket = usage.buckets?.posts?.monthly
  const aiBucket = usage.buckets?.aiCredits?.monthly
  const postUsed = (postBucket?.consumed ?? postBucket?.used ?? 0) + (postBucket?.reserved ?? 0)
  const aiUsed = (aiBucket?.consumed ?? aiBucket?.used ?? 0) + (aiBucket?.reserved ?? 0)
  const postLimit = postBucket?.limit ?? 10
  const aiLimit = aiBucket?.limit ?? 30
  const unlimitedPosts = Boolean(usage.unlimitedPosts || postBucket?.unlimited || postLimit === null)
  const unlimitedAi = Boolean(usage.unlimitedAi || aiBucket?.unlimited || aiLimit === null)

  const postPct = unlimitedPosts ? 0 : Math.min(100, Math.round((postUsed / Math.max(1, postLimit || 1)) * 100))
  const aiPct = unlimitedAi ? 0 : Math.min(100, Math.round((aiUsed / Math.max(1, aiLimit || 1)) * 100))

  return (
    <div className="mx-3 mb-3 rounded-lg border bg-card/60 p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold capitalize text-foreground">{usage.planName || usage.plan || 'Free'} Plan</span>
        <Link to="/dashboard/usage" className="text-[11px] text-primary hover:underline flex items-center gap-1">
          <Activity className="h-3 w-3" /> Details
        </Link>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><Send className="h-3 w-3" /> Monthly Posts</span>
          <span>
            {unlimitedPosts ? (
              <Badge variant="outline" className="h-4 px-1 text-[10px]"><InfinityIcon className="h-2.5 w-2.5" /></Badge>
            ) : (
              `${postUsed}/${postLimit}`
            )}
          </span>
        </div>
        {!unlimitedPosts && <Progress value={postPct} className="h-1.5" />}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> AI Credits</span>
          <span>{unlimitedAi ? '∞' : `${aiUsed}/${aiLimit}`}</span>
        </div>
        {!unlimitedAi && <Progress value={aiPct} className="h-1.5" />}
      </div>

      <Link to="/dashboard/billing" className="block text-center text-[11px] text-primary hover:underline pt-0.5">
        Upgrade or View Quotas
      </Link>
    </div>
  )
}

export default QuotaTracker
