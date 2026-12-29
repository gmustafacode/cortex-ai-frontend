import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CreditCard } from 'lucide-react'
import { toast } from 'sonner'

interface Plan {
  id: string
  name: string
  priceMonthlyCents: number
  limits: { postsPerMonth: number; aiCallsPerMonth: number; socialAccounts: number; teamMembers: number; storageMb: number }
}

export default function Billing() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [sub, setSub] = useState<any>(null)
  const [usage, setUsage] = useState<any>(null)
  const [gatewayReady, setGatewayReady] = useState(false)

  useEffect(() => {
    api.get('/billing/plans').then((r) => {
      setPlans(r.data?.plans || [])
      setGatewayReady(Boolean(r.data?.paymentGatewayConfigured))
    }).catch(() => {})
    api.get('/billing/subscription').then((r) => {
      setSub(r.data?.subscription)
      setUsage(r.data?.usage)
    }).catch(() => {})
  }, [])

  const checkout = async (plan: string) => {
    try {
      await api.post('/billing/checkout', { plan })
      toast.success('Checkout initialized')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Payment gateway not configured')
    }
  }

  const aiPct = usage?.limits?.aiCallsPerMonth ? Math.min(100, Math.round((usage.usage.aiCalls / usage.limits.aiCallsPerMonth) * 100)) : 0
  const postPct = usage?.limits?.postsPerMonth ? Math.min(100, Math.round((usage.usage.postsPublished / usage.limits.postsPerMonth) * 100)) : 0

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><CreditCard className="h-6 w-6 text-primary" /> Billing & Plans</h1>
          <p className="text-sm text-muted-foreground">Track live monthly quota consumption and manage workspace subscription.</p>
        </div>
        {!gatewayReady && <Badge variant="outline">Stripe not configured</Badge>}
      </div>

      {usage && (
        <Card>
          <CardHeader>
            <CardTitle className="capitalize">Current Plan: {sub?.plan || 'free'}</CardTitle>
            <CardDescription>Period {usage.periodKey} · Status: {sub?.status || 'active'}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm"><span>AI Calls</span><span>{usage.usage.aiCalls} / {usage.limits.aiCallsPerMonth}</span></div>
              <Progress value={aiPct} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm"><span>Posts Published</span><span>{usage.usage.postsPublished} / {usage.limits.postsPerMonth}</span></div>
              <Progress value={postPct} />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => (
          <Card key={p.id} className={sub?.plan === p.id ? 'border-primary' : ''}>
            <CardHeader>
              <CardTitle>{p.name}</CardTitle>
              <CardDescription className="text-xl font-bold text-foreground">
                ${(p.priceMonthlyCents / 100).toFixed(0)}<span className="text-xs font-normal text-muted-foreground">/mo</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground">
              <ul className="space-y-1">
                <li>{p.limits.postsPerMonth} posts / month</li>
                <li>{p.limits.aiCallsPerMonth} AI calls / month</li>
                <li>{p.limits.socialAccounts} social accounts</li>
                <li>{p.limits.teamMembers} team members</li>
              </ul>
              <Button className="w-full" variant={sub?.plan === p.id ? 'outline' : 'default'} disabled={sub?.plan === p.id} onClick={() => checkout(p.id)}>
                {sub?.plan === p.id ? 'Current Plan' : 'Select Plan'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
