import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Layers,
  Calendar,
  BarChart3,
  ShieldCheck,
  Inbox,
  Link2,
  ArrowRight,
  Sparkles,
  Webhook,
} from 'lucide-react'

const capabilities = [
  {
    icon: Calendar,
    title: 'Timezone-Accurate Calendar & Queues',
    desc: 'Schedule across IANA timezones with atomic job execution, retry recovery, and clean queue/history tracking.',
  },
  {
    icon: Link2,
    title: '32-Platform Universal Ecosystem',
    desc: 'Direct OAuth & official API integrations spanning Facebook, Instagram, YouTube, TikTok, LinkedIn, X, Threads, Reddit, Pinterest, Bluesky, Mastodon, WordPress, Medium, Dev.to, Hashnode & more.',
  },
  {
    icon: Sparkles,
    title: 'Platform-Wise Composer & AI SEO',
    desc: 'Isolated platform drafts, chunked resumable YouTube uploads, live feed previews, and brand-aware AI SEO optimization.',
  },
  {
    icon: ShieldCheck,
    title: 'Human-Approved Workflows & Quotas',
    desc: 'Every AI draft and RSS import keeps human approval in control, backed by transparent "1 post = 1 credit" multi-account quotas.',
  },
  {
    icon: Webhook,
    title: 'Plugs, Webhooks & Public API',
    desc: 'Engagement auto-plugs, signed HMAC webhooks, and metered x-api-key public API endpoints for automation workflows.',
  },
  {
    icon: BarChart3,
    title: 'Verified Channel Analytics',
    desc: 'Real post engagement metrics, follower totals, competitor snapshots, and printable campaign analytics.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b bg-card/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 h-15 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-base tracking-tight">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Layers className="h-4 w-4" />
            </div>
            Cortex AI
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/pricing" className="text-muted-foreground hover:text-foreground hidden sm:inline">Pricing</Link>
            <Link to="/zero-paradox" className="text-muted-foreground hover:text-foreground hidden sm:inline">Zero Paradox</Link>
            <Button variant="ghost" size="sm" asChild><Link to="/login">Sign in</Link></Button>
            <Button size="sm" asChild><Link to="/register">Start Free <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link></Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-5 py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Inbox className="h-3.5 w-3.5 text-primary" /> Built by Zero Paradox · Universal Multi-Platform Publishing Studio
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Schedule, optimize, and publish reliably with <span className="text-primary">Cortex AI</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Manage Facebook, Instagram, YouTube, TikTok, LinkedIn, and 27+ additional social, publishing, visual &amp; community platforms from one universal AI-powered Composer.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button size="lg" asChild><Link to="/register">Create Workspace <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link to="/pricing">View PKR Plans</Link></Button>
            <Button size="lg" variant="ghost" asChild><Link to="/zero-paradox">About Zero Paradox</Link></Button>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 pb-20">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((f) => (
              <Card key={f.title} className="bg-card/90">
                <CardHeader className="pb-2">
                  <div className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <f.icon className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">{f.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground leading-relaxed">{f.desc}</CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-5 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Cortex AI · Engineered by Zero Paradox</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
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
