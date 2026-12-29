import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { CreditCard, Infinity as InfinityIcon, Check } from 'lucide-react'
import { toast } from 'sonner'

interface Plan {
  id: string
  name: string
  priceMonthlyCents: number
  priceYearlyCents?: number
  limits: {
    postsPerMonth: number
    aiCallsPerMonth: number
    socialAccounts: number
    teamMembers: number
    storageMb: number
    unlimitedPosts?: boolean
  }
}

export default function Billing() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [sub, setSub] = useState<any>(null)
  const [usage, setUsage] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [providers, setProviders] = useState<{ paddle?: boolean; safepay?: boolean; stripe?: boolean }>({})
  const [selectedProvider, setSelectedProvider] = useState<'paddle' | 'safepay' | 'stripe'>('paddle')
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)

  useEffect(() => {
    api.get('/billing/plans').then((r) => {
      setPlans(r.data?.plans || [])
      setProviders(r.data?.providers || {})
    }).catch(() => {})
    api.get('/billing/subscription').then((r) => {
      setSub(r.data?.subscription)
      setUsage(r.data?.usage)
      setPayments(r.data?.payments || [])
    }).catch(() => {})
  }, [])

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    try {
      const res = await api.post('/billing/validate-coupon', { code: couponCode })
      setAppliedCoupon(res.data?.coupon)
      toast.success(`Coupon ${res.data?.coupon?.code} applied!`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Invalid coupon code')
    }
  }

  const checkout = async (plan: string) => {
    try {
      const res = await api.post('/billing/checkout', {
        plan,
        billingCycle,
        provider: selectedProvider,
        couponCode: appliedCoupon?.code,
      })
      if (res.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl
        return
      }
      toast.success('Checkout initialized')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `${selectedProvider} gateway is not configured`)
    }
  }

  const aiPct = usage?.unlimitedAi
    ? 0
    : usage?.limits?.aiCallsPerMonth
      ? Math.min(100, Math.round((usage.usage.aiCalls / usage.limits.aiCallsPerMonth) * 100))
      : 0
  const postPct = usage?.unlimitedPosts
    ? 0
    : usage?.limits?.postsPerMonth
      ? Math.min(100, Math.round((usage.usage.postsPublished / usage.limits.postsPerMonth) * 100))
      : 0

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><CreditCard className="h-6 w-6 text-primary" /> Billing & Plans</h1>
          <p className="text-sm text-muted-foreground">Manage your CortexAI subscription, payment provider, and monthly usage quotas.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-md border p-0.5 text-xs">
            <Button size="sm" variant={billingCycle === 'monthly' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setBillingCycle('monthly')}>Monthly</Button>
            <Button size="sm" variant={billingCycle === 'yearly' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setBillingCycle('yearly')}>Yearly (Save ~17%)</Button>
          </div>
          {(['paddle', 'safepay', 'stripe'] as const).map((prov) => (
            <Button
              key={prov}
              size="sm"
              variant={selectedProvider === prov ? 'default' : 'outline'}
              className="h-7 text-xs capitalize"
              onClick={() => setSelectedProvider(prov)}
            >
              {prov} {providers[prov] ? '✓' : ''}
            </Button>
          ))}
        </div>
      </div>

      {usage && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle className="capitalize flex items-center gap-2">
                  Current Plan: {sub?.plan || 'free'}
                  {usage.unlimitedPosts && (
                    <Badge className="bg-emerald-600 gap-1"><InfinityIcon className="h-3 w-3" /> Unlimited Posting</Badge>
                  )}
                </CardTitle>
                <CardDescription>Period {usage.periodKey} · Status: {sub?.status || 'active'}</CardDescription>
              </div>
              <div className="flex gap-2 items-center">
                <Input placeholder="Promo code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="h-8 w-36 text-xs uppercase" />
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={applyCoupon}>Apply</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>AI Calls</span>
                <span>{usage.usage.aiCalls} / {usage.unlimitedAi ? 'Unlimited' : usage.limits.aiCallsPerMonth}</span>
              </div>
              <Progress value={aiPct} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>Posts Published</span>
                <span>{usage.usage.postsPublished} / {usage.unlimitedPosts ? 'Unlimited' : usage.limits.postsPerMonth}</span>
              </div>
              <Progress value={postPct} />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => {
          const priceCents = billingCycle === 'yearly' && p.priceYearlyCents ? Math.round(p.priceYearlyCents / 12) : p.priceMonthlyCents
          return (
            <Card key={p.id} className={sub?.plan === p.id ? 'border-primary ring-1 ring-primary' : ''}>
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription className="text-xl font-bold text-foreground">
                  ${(priceCents / 100).toFixed(0)}<span className="text-xs font-normal text-muted-foreground">/mo {billingCycle === 'yearly' ? '(billed yearly)' : ''}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <ul className="space-y-1.5">
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> {p.limits.unlimitedPosts ? 'Unlimited' : p.limits.postsPerMonth} posts / month</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> {p.limits.aiCallsPerMonth} AI calls / month</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> {p.limits.socialAccounts} social accounts</li>
                  <li className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-primary" /> {p.limits.teamMembers} team members</li>
                </ul>
                <Button className="w-full" variant={sub?.plan === p.id ? 'outline' : 'default'} disabled={sub?.plan === p.id} onClick={() => checkout(p.id)}>
                  {sub?.plan === p.id ? 'Current Plan' : `Select ${p.name}`}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {payments.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            {payments.map((pay) => (
              <div key={pay._id} className="flex justify-between border rounded px-3 py-2">
                <span>{pay.provider.toUpperCase()} · {pay.planId}</span>
                <Badge variant={pay.status === 'paid' ? 'default' : 'destructive'}>{pay.status} · ${(pay.amountCents / 100).toFixed(2)}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
