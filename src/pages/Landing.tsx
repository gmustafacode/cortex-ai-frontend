import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Bot,
  Sparkles,
  Calendar,
  BarChart3,
  ShieldCheck,
  Inbox,
  Link2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

const features = [
  { icon: Sparkles, title: 'AI Content Studio', desc: 'Generate platform-adapted posts, hashtags, SEO copy, and 7-day plans using configurable LLM providers.' },
  { icon: Calendar, title: 'Calendar, Queue & Bulk CSV', desc: 'Schedule recurring posts, bulk-import CSV batches, and manage every status from draft to published.' },
  { icon: ShieldCheck, title: 'Mandatory Human Approval', desc: 'AI drafts never auto-publish without sign-off. Share expiring client review links with zero login friction.' },
  { icon: Link2, title: '7 Social Platform Adapters', desc: 'Built for Facebook, Instagram, LinkedIn, X, TikTok, YouTube, and Threads with encrypted OAuth tokens.' },
  { icon: BarChart3, title: 'Real Analytics & Reports', desc: 'Track publishing performance, best-time windows from real history, competitors, and CSV/PDF exports.' },
  { icon: Inbox, title: 'Unified Inbox & Bio Hub', desc: 'Manage comments with saved replies, AI reply drafts, sentiment checks, and tracked link-in-bio pages.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b bg-card/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Bot className="h-5 w-5 text-primary-foreground" />
            </div>
            Cortex AI
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild><Link to="/login">Sign in</Link></Button>
            <Button asChild><Link to="/register">Get started <ArrowRight className="ml-1.5 h-4 w-4" /></Link></Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Multi-tenant MERN SaaS with Human-in-the-Loop AI
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
            Manage Your Entire Digital Presence with <span className="text-primary">Cortex AI</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Create brand-aware content, collaborate with approval workflows, schedule across seven social networks, and measure real performance from one unified workspace.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button size="lg" asChild><Link to="/register">Launch Your Workspace <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link to="/login">Open Dashboard</Link></Button>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title}>
                <CardHeader>
                  <f.icon className="h-6 w-6 text-primary mb-2" />
                  <CardTitle className="text-lg">{f.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{f.desc}</CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-4 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} Cortex AI</span>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <a href="mailto:developerssphere@gmail.com" className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
