import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Bot, Check, ArrowRight } from 'lucide-react'

export default function Pricing() {
  const [plans, setPlans] = useState<any[]>([])
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly')

  useEffect(() => {
    api.get('/billing/plans').then((r) => setPlans(r.data?.plans || [])).catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-6 h-14 flex items-center justify-between max-w-7xl mx-auto">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <Bot className="h-5 w-5 text-primary" /> Cortex AI
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
          <Link to="/register"><Button size="sm">Get Started</Button></Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-14 space-y-10">
        <div className="text-center space-y-3">
          <Badge variant="outline">Transparent SaaS Pricing</Badge>
          <h1 className="text-4xl font-bold tracking-tight">Scale your social presence with Cortex AI</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Publish across 30+ platforms, collaborate with your team, and automate workflows with full human-in-the-loop approval.
          </p>
          <div className="inline-flex rounded-lg border p-1 gap-1">
            <Button size="sm" variant={cycle === 'monthly' ? 'default' : 'ghost'} onClick={() => setCycle('monthly')}>Monthly</Button>
            <Button size="sm" variant={cycle === 'yearly' ? 'default' : 'ghost'} onClick={() => setCycle('yearly')}>Yearly (Save ~17%)</Button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const cents = cycle === 'yearly' && p.priceYearlyCents ? Math.round(p.priceYearlyCents / 12) : p.priceMonthlyCents
            return (
              <Card key={p.id} className={p.id === 'pro' ? 'border-primary ring-1 ring-primary' : ''}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {p.name}
                    {p.id === 'pro' && <Badge>Popular</Badge>}
                  </CardTitle>
                  <CardDescription className="text-3xl font-bold text-foreground pt-1">
                    ${((cents || 0) / 100).toFixed(0)}<span className="text-xs font-normal text-muted-foreground">/month</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <ul className="space-y-2 text-muted-foreground text-xs">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> {p.limits?.unlimitedPosts ? 'Unlimited' : p.limits?.postsPerMonth} posts / month</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> {p.limits?.aiCallsPerMonth} AI generations / month</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> {p.limits?.socialAccounts} connected accounts</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-primary" /> {p.limits?.teamMembers} team members</li>
                  </ul>
                  <Link to="/register" className="block">
                    <Button className="w-full gap-1.5" variant={p.id === 'pro' ? 'default' : 'outline'}>
                      Start with {p.name} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </main>
    </div>
  )
}
