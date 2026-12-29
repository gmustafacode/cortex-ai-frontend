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
  { icon: Calendar, title: 'Visual Calendar & Queues', desc: 'Month, week, and day timelines with drag-and-drop rescheduling and timezone-aware workers.' },
  { icon: Link2, title: '32 Social & Publishing Channels', desc: 'Direct OAuth for YouTube, TikTok, Instagram, Facebook & LinkedIn plus 25+ extended integrations.' },
  { icon: Sparkles, title: 'Studio Composer & Previews', desc: 'Per-platform copy overrides, Shorts/Thumbnails, live feed previews, sets, tags, and signatures.' },
  { icon: ShieldCheck, title: 'Human-Approved Automation', desc: 'Every AI draft and RSS import passes mandatory review and expiring client approval links.' },
  { icon: Webhook, title: 'Plugs, Webhooks & Public API', desc: 'Engagement auto-plugs, signed HMAC webhooks, and x-api-key workflows for n8n and Make.' },
  { icon: BarChart3, title: 'Verified Channel Analytics', desc: 'Real post engagement metrics, subscriber/follower totals, competitors, and CSV/PDF reports.' },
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
            <Button variant="ghost" size="sm" asChild><Link to="/login">Sign in</Link></Button>
            <Button size="sm" asChild><Link to="/register">Start Free <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link></Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-5 py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Inbox className="h-3.5 w-3.5 text-primary" /> Multi-channel Social Publishing Studio
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Schedule, preview, and publish everywhere with <span className="text-primary">Cortex AI</span>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            Manage YouTube, TikTok, Instagram, Facebook, LinkedIn, and 25+ creator channels from a unified calendar, composer, analytics suite, and approval workflow.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button size="lg" asChild><Link to="/register">Create Workspace <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link to="/pricing">View Plans</Link></Button>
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
          <span>© {new Date().getFullYear()} Cortex AI</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <a href="mailto:developerssphere@gmail.com" className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
