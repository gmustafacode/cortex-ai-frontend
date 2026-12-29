import { useEffect, useState } from 'react'
import { Progress } from '@/components/ui/progress'
import { Zap, Infinity as InfinityIcon } from 'lucide-react'
import api from '@/lib/api'

interface Limits {
  plan?: string
  unlimitedPosts?: boolean
  unlimitedAi?: boolean
  postsToday: number
  postsLimit: number
  aiCallsToday: number
  aiCallsLimit: number
}

export function QuotaTracker() {
  const [limits, setLimits] = useState<Limits | null>(null)

  useEffect(() => {
    api.get('/user/limits').then((res) => setLimits(res.data)).catch(() => {})
  }, [])

  if (!limits) return null

  const postUnlimited = Boolean(limits.unlimitedPosts || limits.postsLimit < 0)
  const aiUnlimited = Boolean(limits.unlimitedAi || limits.aiCallsLimit < 0)
  const postPct = postUnlimited || !limits.postsLimit ? 0 : Math.min(100, Math.round((limits.postsToday / limits.postsLimit) * 100))
  const aiPct = aiUnlimited || !limits.aiCallsLimit ? 0 : Math.min(100, Math.round((limits.aiCallsToday / limits.aiCallsLimit) * 100))

  return (
    <div className="rounded-lg border bg-background/60 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {limits.plan || 'Free'} Quota
          </span>
        </div>
        {postUnlimited && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-500">
            <InfinityIcon className="h-3 w-3" /> Unlimited
          </span>
        )}
      </div>
      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-muted-foreground">Posts</span>
            <span className="font-mono text-foreground">
              {limits.postsToday}/{postUnlimited ? '∞' : limits.postsLimit}
            </span>
          </div>
          {!postUnlimited && <Progress value={postPct} className="h-1" />}
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-muted-foreground">AI Calls</span>
            <span className="font-mono text-foreground">
              {limits.aiCallsToday}/{aiUnlimited ? '∞' : limits.aiCallsLimit}
            </span>
          </div>
          {!aiUnlimited && <Progress value={aiPct} className="h-1" />}
        </div>
      </div>
    </div>
  )
}
