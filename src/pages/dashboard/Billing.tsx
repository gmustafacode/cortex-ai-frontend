import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Activity,
  AlertTriangle,
  Check,
  CreditCard,
  FileText,
  Infinity as InfinityIcon,
  Receipt,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'

type BillingCycle = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly'
type ProviderKey = 'safepay' | 'paddle' | 'stripe'

const DURATIONS: Array<{ id: BillingCycle; label: string; months: number; discount: number }> = [
  { id: 'monthly', label: 'Monthly (0%)', months: 1, discount: 0 },
  { id: 'quarterly', label: '3 Months (5% off)', months: 3, discount: 5 },
  { id: 'half_yearly', label: '6 Months (10% off)', months: 6, discount: 10 },
  { id: 'yearly', label: 'Yearly (17% off)', months: 12, discount: 17 },
]

function formatPkr(v?: number | null): string {
  if (v === null || v === undefined) return 'Custom'
  return `Rs. ${Number(v).toLocaleString('en-PK')}`
}

export default function Billing() {
  const [plans, setPlans] = useState<any[]>([])
  const [sub, setSub] = useState<any>(null)
  const [usage, setUsage] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [providers, setProviders] = useState<Record<string, boolean>>({})
  const [providerDetails, setProviderDetails] = useState<any>({})
  const [selectedProvider, setSelectedProvider] = useState<ProviderKey>('safepay')
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
  const [quoteModal, setQuoteModal] = useState<{ plan: any; quote: any } | null>(null)
  const [checkingOut, setCheckingOut] = useState(false)
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)

  const loadBilling = async () => {
    try {
      const [plansRes, subRes] = await Promise.all([
        api.get('/billing/plans'),
        api.get('/billing/subscription'),
      ])
      setPlans(plansRes.data?.plans || [])
      setProviders(plansRes.data?.providers || {})
      setProviderDetails(plansRes.data?.providerDetails || {})
      setSub(subRes.data?.subscription || null)
      setUsage(subRes.data?.usage || null)
      setPayments(subRes.data?.payments || [])
      setInvoices(subRes.data?.invoices || [])
    } catch {
      toast.error('Failed to load billing details')
    }
  }

  useEffect(() => {
    loadBilling()
  }, [])

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    try {
      const res = await api.post('/billing/validate-coupon', { code: couponCode })
      setAppliedCoupon(res.data?.coupon)
      toast.success(`Coupon ${res.data?.coupon?.code} applied!`)
    } catch (err: any) {
      setAppliedCoupon(null)
      toast.error(err?.response?.data?.message || 'Invalid coupon code')
    }
  }

  const openCheckoutQuote = async (planObj: any) => {
    try {
      const res = await api.post('/billing/quote', {
        plan: planObj.id,
        billingCycle,
        couponCode: appliedCoupon?.code,
      })
      setQuoteModal({ plan: planObj, quote: res.data?.quote })
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to compute PKR quote')
    }
  }

  const confirmCheckout = async () => {
    if (!quoteModal?.plan) return
    setCheckingOut(true)
    try {
      const res = await api.post('/billing/checkout', {
        plan: quoteModal.plan.id,
        billingCycle,
        provider: selectedProvider,
        couponCode: appliedCoupon?.code,
      })
      if (res.data?.immediateFreeSwitch) {
        toast.success('Switched to Free plan cleanly.')
        setQuoteModal(null)
        loadBilling()
        return
      }
      if (res.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl
        return
      }
      toast.success('Checkout initialized')
      setQuoteModal(null)
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          `${selectedProvider.toUpperCase()} payment gateway is not configured in server environment variables.`
      )
    } finally {
      setCheckingOut(false)
    }
  }

  const cancelSubscription = async (immediate: boolean) => {
    try {
      await api.post('/billing/cancel', { immediate })
      toast.success(
        immediate
          ? 'Subscription cancelled immediately and reverted to Free plan.'
          : 'Subscription scheduled to cancel at period end.'
      )
      setCancelConfirmOpen(false)
      loadBilling()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to cancel subscription')
    }
  }

  const postBucket = usage?.buckets?.posts?.monthly
  const aiBucket = usage?.buckets?.aiCredits?.monthly
  const postUsed = (postBucket?.consumed ?? postBucket?.used ?? 0) + (postBucket?.reserved ?? 0)
  const postLimit = postBucket?.limit ?? usage?.limits?.postsPerMonth ?? 10
  const aiUsed = (aiBucket?.consumed ?? aiBucket?.used ?? 0) + (aiBucket?.reserved ?? 0)
  const aiLimit = aiBucket?.limit ?? usage?.limits?.aiCallsPerMonth ?? 30
  const postPct = usage?.unlimitedPosts ? 0 : Math.min(100, Math.round((postUsed / Math.max(1, postLimit)) * 100))
  const aiPct = usage?.unlimitedAi ? 0 : Math.min(100, Math.round((aiUsed / Math.max(1, aiLimit)) * 100))
  const anyGatewayConfigured = Boolean(providers.safepay || providers.paddle || providers.stripe)

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-foreground">
            <CreditCard className="h-6 w-6 text-primary" /> Billing & Subscriptions (PKR)
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your Cortex AI subscription in Pakistani Rupees, billing duration, and invoices.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex flex-wrap rounded-md border p-0.5 text-xs bg-card">
            {DURATIONS.map((d) => (
              <Button
                key={d.id}
                size="sm"
                variant={billingCycle === d.id ? 'default' : 'ghost'}
                className="h-7 text-xs"
                onClick={() => setBillingCycle(d.id)}
              >
                {d.label}
              </Button>
            ))}
          </div>
          {(['safepay', 'paddle', 'stripe'] as const).map((prov) => (
            <Button
              key={prov}
              size="sm"
              variant={selectedProvider === prov ? 'default' : 'outline'}
              className="h-8 text-xs capitalize"
              onClick={() => setSelectedProvider(prov)}
            >
              {prov}
              <Badge
                variant={providers[prov] ? 'secondary' : 'outline'}
                className="ml-1.5 h-4 px-1 text-[10px]"
              >
                {providers[prov] ? 'Ready' : 'Keys Needed'}
              </Badge>
            </Button>
          ))}
        </div>
      </div>

      {!anyGatewayConfigured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-semibold text-foreground">
              Payment Gateway Credentials Required for Automated Paid Checkout
            </p>
            <p className="text-muted-foreground">
              Safepay (PKR local cards/bank/wallets), Paddle, or Stripe API credentials are not configured on this server yet. You can review live PKR pricing quotes below, switch to the Free plan, or request a Super Admin plan grant/invoice while gateway merchant keys are configured.
            </p>
            {Object.keys(providerDetails || {}).length > 0 && (
              <p className="text-[11px] text-muted-foreground/90 font-mono">
                Required env vars: {Object.entries(providerDetails).map(([k, v]: [string, any]) => `${k.toUpperCase()} (${(v?.envVars || []).join(', ')})`).join(' · ')}
              </p>
            )}
          </div>
        </div>
      )}

      {usage && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle className="capitalize flex items-center gap-2 flex-wrap">
                  Current Plan: {usage.planName || sub?.plan || 'free'}
                  <Badge variant="outline" className="capitalize">{sub?.status || usage.status || 'free'}</Badge>
                  {usage.unlimitedPosts && (
                    <Badge className="bg-emerald-600 gap-1"><InfinityIcon className="h-3 w-3" /> Unlimited Posting</Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  Duration: {sub?.billingCycle || usage.billingCycle || 'monthly'} · Period {usage.periodKey} · Timezone {usage.timezone || 'Asia/Karachi'}
                </CardDescription>
              </div>
              <div className="flex gap-2 items-center flex-wrap">
                <Input
                  placeholder="Promo code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="h-8 w-36 text-xs uppercase"
                />
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={applyCoupon}>Apply</Button>
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" asChild>
                  <Link to="/dashboard/usage"><Activity className="h-3.5 w-3.5" /> Full Quota Breakdown</Link>
                </Button>
                {sub?.plan && sub.plan !== 'free' && sub.status !== 'cancelled' && (
                  <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => setCancelConfirmOpen(true)}>
                    Cancel Plan
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>Monthly AI Credits</span>
                <span>{aiUsed} / {usage.unlimitedAi ? 'Unlimited' : aiLimit}</span>
              </div>
              <Progress value={aiPct} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>Monthly Publishing Credits (1 post = 1 credit)</span>
                <span>{postUsed} / {usage.unlimitedPosts ? 'Unlimited' : postLimit}</span>
              </div>
              <Progress value={postPct} />
            </div>
          </CardContent>
        </Card>
      )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground rounded-md border bg-muted/30 px-3 py-2">
          <span><strong>SaaS Billing vs Direct Ad Spend:</strong> Payments here cover your Cortex AI subscription in PKR only. Paid ad budgets are billed directly by Meta, Google, TikTok, LinkedIn, X, Pinterest, Snapchat, Microsoft, or Reddit.</span>
          <Link to="/dashboard/ads/spend" className="text-primary underline shrink-0">View Ad Spend Ledger</Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => {
          const isEnterprise = Boolean(p.isCustom || p.id === 'enterprise')
          const basePkr = Number(p.priceMonthlyPkr ?? Math.round((p.priceMonthlyCents || 0) / 100))
          const dur = DURATIONS.find((d) => d.id === billingCycle) || DURATIONS[0]
          const originalTotal = Math.round(basePkr * dur.months)
          const totalPkr = Math.round(originalTotal * (1 - dur.discount / 100))
          const eqMonthlyPkr = Math.round(totalPkr / dur.months)
          const isCurrent = (sub?.plan || 'free') === p.id

          return (
            <Card key={p.id} className={isCurrent ? 'border-primary ring-1 ring-primary' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{p.name}</CardTitle>
                  {isCurrent && <Badge variant="outline">Current</Badge>}
                </div>
                <CardDescription className="text-xl font-bold text-foreground pt-1">
                  {isEnterprise ? (
                    <>Starting at Rs. 24,999 <span className="text-xs font-normal text-muted-foreground">/ custom</span></>
                  ) : (
                    <>
                      {formatPkr(eqMonthlyPkr)}
                      <span className="text-xs font-normal text-muted-foreground">
                        /mo {billingCycle !== 'monthly' && basePkr > 0 ? `(billed ${formatPkr(totalPkr)} / ${dur.months}m)` : ''}
                      </span>
                    </>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <ul className="space-y-1.5">
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {isEnterprise ? 'Custom posts/month' : `${p.limits?.dailyPosts}/day · ${p.limits?.weeklyPosts}/wk · ${p.limits?.postsPerMonth}/mo · ${p.limits?.yearlyPosts?.toLocaleString()}/yr posts`}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {isEnterprise ? 'Custom AI credits' : `${p.limits?.dailyAiCredits}/day · ${p.limits?.aiCallsPerMonth}/mo · ${p.limits?.yearlyAiCredits?.toLocaleString()}/yr AI credits`}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {isEnterprise ? 'Custom connected accounts & team seats' : `${p.limits?.socialAccounts} connected accounts · ${p.limits?.teamMembers} team seat(s)`}
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {isEnterprise ? 'Custom API quotas' : `${p.limits?.monthlyApiCalls?.toLocaleString()}/mo · ${p.limits?.yearlyApiCalls?.toLocaleString()}/yr public API calls`}
                  </li>
                </ul>

                {isEnterprise ? (
                  <a href="mailto:zeroparadoxbyme@gmail.com?subject=Cortex%20AI%20Enterprise%20Plan" className="block">
                    <Button className="w-full" variant="outline">Contact Zero Paradox Sales</Button>
                  </a>
                ) : (
                  <Button
                    className="w-full"
                    variant={isCurrent ? 'outline' : 'default'}
                    disabled={isCurrent}
                    onClick={() => openCheckoutQuote(p)}
                  >
                    {isCurrent ? 'Current Plan' : `Select ${p.name} (${formatPkr(totalPkr)})`}
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Invoices & Payments */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Invoices</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {invoices.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No invoices generated yet.</p>
            ) : (
              invoices.map((inv) => (
                <div key={inv._id} className="flex items-center justify-between border rounded-lg px-3 py-2">
                  <div>
                    <p className="font-semibold text-foreground">{inv.invoiceNumber}</p>
                    <p className="text-muted-foreground capitalize">{inv.planId} · {inv.billingCycle}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold">{formatPkr(inv.finalAmountPkr ?? inv.totalPkr ?? 0)}</p>
                    <Badge variant={inv.status === 'paid' ? 'default' : 'outline'} className="text-[10px]">{inv.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Receipt className="h-4 w-4 text-primary" /> Payment History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {payments.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No payment transactions recorded yet.</p>
            ) : (
              payments.map((pay) => (
                <div key={pay._id} className="flex items-center justify-between border rounded-lg px-3 py-2">
                  <div>
                    <p className="font-semibold uppercase text-foreground">{pay.provider} · {pay.planId}</p>
                    <p className="text-muted-foreground">{new Date(pay.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={pay.status === 'paid' ? 'default' : pay.status === 'refunded' ? 'secondary' : 'destructive'}>
                    {pay.status} · {pay.amountPkr !== undefined ? formatPkr(pay.amountPkr) : `$${((pay.amountCents || 0) / 100).toFixed(2)}`}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Itemized Checkout Breakdown Modal */}
      <Dialog open={Boolean(quoteModal)} onOpenChange={(o) => !o && setQuoteModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Checkout Breakdown — {quoteModal?.plan?.name}</DialogTitle>
            <DialogDescription>
              Review full PKR pricing breakdown via {selectedProvider.toUpperCase()} before checkout.
              {!providers[selectedProvider] && ' (Note: gateway credentials are not yet configured on server.)'}
            </DialogDescription>
          </DialogHeader>
          {quoteModal?.quote && (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-xs">
              <div className="flex justify-between"><span>Base monthly price</span><span className="font-mono">{formatPkr(quoteModal.quote.baseMonthlyPkr)}</span></div>
              <div className="flex justify-between"><span>Duration</span><span className="font-medium">{quoteModal.quote.durationLabel} ({quoteModal.quote.months} mo)</span></div>
              <div className="flex justify-between"><span>Original total</span><span className="font-mono">{formatPkr(quoteModal.quote.originalTotalPkr)}</span></div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Duration discount ({quoteModal.quote.discountPercent}%)</span>
                <span className="font-mono">-{formatPkr(quoteModal.quote.discountAmountPkr)}</span>
              </div>
              {quoteModal.quote.couponDiscountPkr > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Coupon discount</span>
                  <span className="font-mono">-{formatPkr(quoteModal.quote.couponDiscountPkr)}</span>
                </div>
              )}
              {(quoteModal.quote.taxAmountPkr ?? quoteModal.quote.taxPkr ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>Taxes ({quoteModal.quote.taxRatePercent}%)</span>
                  <span className="font-mono">{formatPkr(quoteModal.quote.taxAmountPkr ?? quoteModal.quote.taxPkr)}</span>
                </div>
              )}
              <div className="border-t pt-2 flex justify-between font-bold text-sm text-foreground">
                <span>Final amount</span>
                <span className="font-mono">{formatPkr(quoteModal.quote.finalAmountPkr)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Monthly equivalent</span>
                <span className="font-mono">{formatPkr(quoteModal.quote.monthlyEquivalentPkr)}/mo</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Estimated renewal date</span>
                <span>{new Date(quoteModal.quote.renewalDate).toLocaleDateString()}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuoteModal(null)}>Close</Button>
            <Button onClick={confirmCheckout} disabled={checkingOut}>
              {checkingOut
                ? 'Processing...'
                : quoteModal?.quote?.finalAmountPkr === 0
                  ? 'Confirm Free Switch'
                  : `Proceed via ${selectedProvider.toUpperCase()}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Modal */}
      <Dialog open={cancelConfirmOpen} onOpenChange={setCancelConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> Cancel Subscription</DialogTitle>
            <DialogDescription>
              Choose whether to cancel renewal at the end of your current billing period or revert immediately to the Free tier.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCancelConfirmOpen(false)}>Keep Plan</Button>
            <Button variant="secondary" onClick={() => cancelSubscription(false)}>Cancel at Period End</Button>
            <Button variant="destructive" onClick={() => cancelSubscription(true)}>Cancel Immediately</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
