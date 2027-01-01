import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ArrowRight,
  Bot,
  Check,
  Info,
  KeyRound,
  Layers,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import PlatformIcon from '@/components/PlatformIcon'
import { cn } from '@/lib/utils'

type BillingCycle = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly'

const DURATIONS: Array<{ id: BillingCycle; label: string; shortLabel: string; months: number; discount: number }> = [
  { id: 'monthly', label: 'Monthly', shortLabel: '1 Month', months: 1, discount: 0 },
  { id: 'quarterly', label: 'Quarterly (Save 5%)', shortLabel: '3 Months', months: 3, discount: 5 },
  { id: 'half_yearly', label: 'Half-Yearly (Save 10%)', shortLabel: '6 Months', months: 6, discount: 10 },
  { id: 'yearly', label: 'Yearly (Save 17%)', shortLabel: '12 Months', months: 12, discount: 17 },
]

function formatPkr(amount?: number | null): string {
  if (amount === null || amount === undefined) return 'Custom'
  return `Rs. ${Number(amount).toLocaleString('en-PK')}`
}

function computePlanCyclePricing(baseMonthlyPkr: number, cycle: BillingCycle) {
  const dur = DURATIONS.find((d) => d.id === cycle) || DURATIONS[0]
  const originalTotal = Math.round(baseMonthlyPkr * dur.months)
  const finalTotal = Math.round(originalTotal * (1 - dur.discount / 100))
  const discountAmount = originalTotal - finalTotal
  const monthlyEquivalent = Math.round(finalTotal / dur.months)
  return { originalTotal, finalTotal, discountAmount, monthlyEquivalent, months: dur.months, discount: dur.discount }
}

export default function Pricing() {
  const [plans, setPlans] = useState<any[]>([])
  const [corePlatforms, setCorePlatforms] = useState<any[]>([])
  const [cycle, setCycle] = useState<BillingCycle>('monthly')

  useEffect(() => {
    api.get('/billing/plans')
      .then((r) => {
        setPlans(r.data?.plans || [])
        setCorePlatforms(r.data?.corePlatforms || [])
      })
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b bg-card/80 backdrop-blur sticky top-0 z-20">
        <div className="px-6 h-14 flex items-center justify-between max-w-7xl mx-auto">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <Bot className="h-5 w-5 text-primary" /> Cortex AI
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/zero-paradox" className="text-muted-foreground hover:text-foreground hidden sm:inline">Zero Paradox</Link>
            <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link to="/register"><Button size="sm">Get Started</Button></Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 space-y-12">
        {/* Hero */}
        <div className="text-center space-y-4">
          <Badge variant="outline">Pakistani Rupee (PKR) Launch Pricing</Badge>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
            Transparent plans built for creators, brands & agencies
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm md:text-base">
            Publish reliably across 32 registered platforms — including Facebook, Instagram, YouTube, TikTok, LinkedIn, X, Threads, Reddit, Pinterest, Bluesky, Mastodon, WordPress, Medium, Dev.to, Hashnode &amp; more — with unified AI composition, human approval workflows, and multi-window quotas.
          </p>

          {/* 4-duration toggle */}
          <div className="inline-flex flex-wrap justify-center rounded-xl border bg-card p-1.5 gap-1">
            {DURATIONS.map((d) => (
              <Button
                key={d.id}
                size="sm"
                variant={cycle === d.id ? 'default' : 'ghost'}
                onClick={() => setCycle(d.id)}
                className="text-xs"
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>

        {/* 32-Platform Universal Ecosystem + One Post One Credit Highlight */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-card/70">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" /> 32 Registered Platforms — Genuine Adapters Only
              </CardTitle>
              <CardDescription className="text-xs">
                7 Core Social OAuth integrations + 25 Extended Publishing, Community, Visual, Decentralized &amp; Newsletter adapters.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(corePlatforms.length > 0
                ? corePlatforms.map((p) => p.id)
                : ['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x', 'threads']
              ).map((pid: string) => (
                <div key={pid} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium capitalize">
                  <PlatformIcon platform={pid} className="h-3.5 w-3.5" />
                  {pid}
                </div>
              ))}
              <div className="inline-flex items-center rounded-full border border-dashed bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                +25 Community, Publishing &amp; Visual channels
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/25 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Send className="h-4 w-4 text-primary" /> One Post, One Credit Rule
              </CardTitle>
              <CardDescription className="text-xs">
                Publishing one piece of content simultaneously to 4 or 10 connected accounts uses just <strong className="text-foreground">1 post credit</strong>, not per destination.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground flex items-start gap-2">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>Your plan&apos;s Connected Accounts limit governs how many separate profiles, pages, channels, or blogs you can link across all supported platforms.</span>
            </CardContent>
          </Card>
        </div>

        {/* Plan Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const isEnterprise = Boolean(p.isCustom || p.id === 'enterprise')
            const baseMonthly = Number(p.priceMonthlyPkr ?? Math.round((p.priceMonthlyCents || 0) / 100))
            const calc = computePlanCyclePricing(baseMonthly, cycle)
            const limits = p.limits || {}
            const features = p.features || {}

            return (
              <Card
                key={p.id}
                className={cn(
                  'flex flex-col',
                  p.isPopular || p.id === 'pro' ? 'border-primary ring-1 ring-primary shadow-md' : ''
                )}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xl">{p.name}</CardTitle>
                    {(p.isPopular || p.id === 'pro') && <Badge>Most Popular</Badge>}
                    {isEnterprise && <Badge variant="outline">Custom</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground min-h-[32px]">{p.description}</p>

                  <div className="pt-2 space-y-1">
                    {isEnterprise ? (
                      <div>
                        <div className="text-2xl font-bold text-foreground">Starting at Rs. 24,999</div>
                        <p className="text-xs text-muted-foreground">Custom monthly / multi-month enterprise agreement</p>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-3xl font-bold text-foreground">
                            {formatPkr(calc.monthlyEquivalent)}
                          </span>
                          <span className="text-xs text-muted-foreground">/mo equiv.</span>
                        </div>
                        {cycle !== 'monthly' && baseMonthly > 0 ? (
                          <div className="text-xs text-muted-foreground space-y-0.5">
                            <p>
                              Billed <strong className="text-foreground">{formatPkr(calc.finalTotal)}</strong> for {calc.months} months
                            </p>
                            <p className="text-emerald-600 dark:text-emerald-400 font-medium">
                              Save {formatPkr(calc.discountAmount)} ({calc.discount}% off <span className="line-through">{formatPkr(calc.originalTotal)}</span>)
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {baseMonthly === 0 ? 'Free forever' : `Billed ${formatPkr(baseMonthly)} monthly`}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col justify-between space-y-5 text-xs">
                  <div className="space-y-3">
                    <div className="rounded-lg bg-muted/40 border p-2.5 space-y-1.5">
                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                        <Send className="h-3.5 w-3.5 text-primary" /> Publishing Quotas
                      </p>
                      {isEnterprise ? (
                        <p className="text-muted-foreground">Custom Daily / Weekly / Monthly / Yearly limits</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                          <span>Daily: <strong className="text-foreground">{limits.dailyPosts ?? '—'}</strong></span>
                          <span>Weekly: <strong className="text-foreground">{limits.weeklyPosts ?? '—'}</strong></span>
                          <span>Monthly: <strong className="text-foreground">{limits.postsPerMonth ?? '—'}</strong></span>
                          <span>Yearly cap: <strong className="text-foreground">{(limits.yearlyPosts ?? 0).toLocaleString()}</strong></span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg bg-muted/40 border p-2.5 space-y-1.5">
                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary" /> AI Credits
                      </p>
                      {isEnterprise ? (
                        <p className="text-muted-foreground">Custom Daily / Weekly / Monthly / Yearly AI credit pools</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                          <span>Daily: <strong className="text-foreground">{limits.dailyAiCredits ?? '—'}</strong></span>
                          <span>Weekly: <strong className="text-foreground">{limits.weeklyAiCredits ?? '—'}</strong></span>
                          <span>Monthly: <strong className="text-foreground">{limits.aiCallsPerMonth ?? '—'}</strong></span>
                          <span>Yearly cap: <strong className="text-foreground">{(limits.yearlyAiCredits ?? 0).toLocaleString()}</strong></span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg bg-muted/40 border p-2.5 space-y-1.5">
                      <p className="font-semibold text-foreground flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-primary" /> Customer Public API Quotas
                      </p>
                      {isEnterprise ? (
                        <p className="text-muted-foreground">Custom SLA & dedicated API rate pools</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                          <span>Daily: <strong className="text-foreground">{(limits.dailyApiCalls ?? 0).toLocaleString()}</strong></span>
                          <span>Weekly: <strong className="text-foreground">{(limits.weeklyApiCalls ?? 0).toLocaleString()}</strong></span>
                          <span>Monthly: <strong className="text-foreground">{(limits.monthlyApiCalls ?? 0).toLocaleString()}</strong></span>
                          <span>Yearly cap: <strong className="text-foreground">{(limits.yearlyApiCalls ?? 0).toLocaleString()}</strong></span>
                        </div>
                      )}
                    </div>

                    <ul className="space-y-1.5 text-muted-foreground pt-1">
                      <li className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span>
                          <strong className="text-foreground">{isEnterprise ? 'Custom' : limits.socialAccounts}</strong> connected accounts ·{' '}
                          <strong className="text-foreground">{isEnterprise ? 'Custom' : limits.teamMembers}</strong> team seat(s)
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-primary shrink-0" /> Platform-wise Composer, Scheduling & Queue
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-primary shrink-0" /> Human-in-the-loop Approval Workflows
                      </li>
                      <li className="flex items-center gap-2">
                        {features.advancedSeo ? (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                        )}
                        <span className={!features.advancedSeo ? 'opacity-70' : ''}>Platform-Specific SEO Optimization</span>
                      </li>
                      <li className="flex items-center gap-2">
                        {features.teamCollaboration ? (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                        ) : (
                          <X className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                        )}
                        <span className={!features.teamCollaboration ? 'opacity-70' : ''}>Team Collaboration & RBAC Roles</span>
                      </li>
                      <li className="flex items-center gap-2">
                        {features.advancedAnalytics ? (
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                        ) : (
                          <Check className="h-3.5 w-3.5 text-primary/70 shrink-0" />
                        )}
                        <span>{features.advancedAnalytics ? 'Advanced Channel & Competitor Analytics' : 'Core Channel Analytics'}</span>
                      </li>
                    </ul>
                  </div>

                  {isEnterprise ? (
                    <a href="mailto:zeroparadoxbyme@gmail.com?subject=Cortex%20AI%20Enterprise%20Inquiry" className="block">
                      <Button className="w-full gap-1.5" variant="outline">
                        Contact Zero Paradox Sales <ArrowRight className="h-4 w-4" />
                      </Button>
                    </a>
                  ) : (
                    <Link to="/register" className="block">
                      <Button className="w-full gap-1.5" variant={p.isPopular || p.id === 'pro' ? 'default' : 'outline'}>
                        Start with {p.name} <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </main>

      <footer className="border-t py-6 px-6 text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Cortex AI · Built by Zero Paradox</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/zero-paradox" className="hover:text-foreground">Zero Paradox</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <a href="mailto:zeroparadoxbyme@gmail.com" className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
