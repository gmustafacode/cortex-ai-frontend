import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  Cloud,
  Code2,
  Cpu,
  ExternalLink,
  Globe,
  Layers,
  Mail,
  Rocket,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react'

const SERVICES = [
  {
    icon: Globe,
    title: 'Web Development',
    description: 'Modern, responsive, accessible web applications built with production architecture and high reliability.',
  },
  {
    icon: Smartphone,
    title: 'Mobile Development',
    description: 'Cross-platform and native mobile experiences engineered for performance, security, and scale.',
  },
  {
    icon: BrainCircuit,
    title: 'AI & Machine Learning',
    description: 'Applied machine learning pipelines, RAG workflows, and LLM systems grounded in real operational constraints.',
  },
  {
    icon: Layers,
    title: 'SaaS Solutions',
    description: 'Multi-tenant SaaS platforms complete with RBAC, metering, billing infrastructure, and reliable background workers.',
  },
]

const LEADERSHIP = [
  {
    name: 'Muhammad Hammad ul Hassan',
    role: 'Founder / CEO',
    focus: 'Executive Leadership & Strategy',
    bio: 'Drives product strategy, enterprise partnerships, and overall vision for ZeroParadox.',
  },
  {
    name: 'Muhammad Saqib Javed',
    role: 'Chief Technology Officer',
    focus: 'System Architecture & Engineering',
    bio: 'Leads engineering teams, cloud infrastructure design, and core technology-stack decisions.',
  },
  {
    name: 'Ghulam Mustafa',
    role: 'ML / AI Engineer',
    focus: 'Applied Machine Learning',
    bio: 'Builds and trains model pipelines that power product features end to end.',
  },
]

const DISCIPLINES = [
  { title: 'Executive Leadership', desc: 'Product direction, strategic partnerships, and long-term roadmap execution.' },
  { title: 'Cloud Architecture', desc: 'Scalable, resilient cloud deployments, observability, and tenant security.' },
  { title: 'Full-Stack Development', desc: 'End-to-end API design, database integrity, and responsive frontend engineering.' },
  { title: 'AI Research', desc: 'Applied LLM integration, retrieval pipelines, and grounded agent orchestration.' },
  { title: 'UI/UX Design', desc: 'Clean, accessible interfaces built around real customer workflows.' },
]

const TECH_HIGHLIGHTS = [
  { tag: 'AI CORE', detail: 'Core intelligence systems engineered for production reliability.' },
  { tag: 'RAG & AGENTS', detail: 'Retrieval-augmented workflows paired with accountable tool execution.' },
  { tag: 'LLM', detail: 'Context-aware generation pipelines with strict policy & quality validation.' },
  { tag: 'AGENTS', detail: 'Task-focused orchestration designed with human-in-the-loop oversight.' },
  { tag: 'RAG', detail: 'Grounded knowledge retrieval using verified workspace and brand context.' },
  { tag: 'CLOUD', detail: 'Production infrastructure engineered to scale cleanly under load.' },
]

export default function ZeroParadox() {
  useEffect(() => {
    const prevTitle = document.title
    document.title = 'ZERO-PARADOX — Logic Meets Imagination. | Builders of Cortex AI'
    let meta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null
    const created = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    const prevDesc = meta.content
    meta.content = 'We engineer modern software, mobile applications, and AI digital solutions designed to scale. Official ZeroParadox engineering & leadership profile inside Cortex AI.'
    return () => {
      document.title = prevTitle
      if (meta) {
        if (created) meta.remove()
        else meta.content = prevDesc
      }
    }
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/85 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2 font-bold text-base tracking-tight">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Bot className="h-4 w-4" />
              </div>
              <span>Cortex AI</span>
            </Link>
            <span className="text-muted-foreground hidden sm:inline">/</span>
            <span className="text-xs font-bold tracking-widest uppercase text-primary hidden sm:inline">ZERO-PARADOX</span>
          </div>
          <nav aria-label="Primary navigation" className="flex items-center gap-3 text-sm">
            <Link to="/pricing" className="text-muted-foreground hover:text-foreground hidden sm:inline">Pricing</Link>
            <a
              href="https://www.zeroparadox.tech/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground hidden md:inline-flex items-center gap-1"
            >
              zeroparadox.tech <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button variant="ghost" size="sm" asChild><Link to="/login">Sign in</Link></Button>
            <Button size="sm" asChild>
              <a href="mailto:zeroparadoxbyme@gmail.com?subject=Start%20a%20Project%20with%20ZeroParadox">
                Start a Project
              </a>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/10 via-background to-background">
          <div className="max-w-5xl mx-auto px-6 py-20 text-center space-y-6">
            <Badge variant="outline" className="px-3 py-1 text-xs font-semibold tracking-widest uppercase border-primary/40 text-primary">
              ZERO-PARADOX · Intelligence, in motion.
            </Badge>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Logic Meets Imagination.
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              We engineer modern software, mobile applications, and AI digital solutions designed to scale.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button size="lg" asChild>
                <a href="mailto:zeroparadoxbyme@gmail.com?subject=Start%20a%20Project%20with%20ZeroParadox">
                  <Rocket className="mr-2 h-4 w-4" /> Start a Project
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="https://www.zeroparadox.tech/" target="_blank" rel="noopener noreferrer">
                  Visit Official Website <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button size="lg" variant="ghost" asChild>
                <Link to="/pricing">Explore Cortex AI Plans <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Company Intro */}
        <section className="max-w-6xl mx-auto px-6 py-14 space-y-8">
          <div className="grid gap-8 md:grid-cols-2 items-center">
            <div className="space-y-4">
              <Badge variant="secondary" className="text-xs">About ZERO-PARADOX</Badge>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
                Engineering disciplined software and applied AI products
              </h2>
              <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                ZeroParadox builds Cortex AI and custom digital platforms from concept to production—combining rigorous backend architecture, resilient cloud systems, clean UI/UX engineering, and applied machine learning.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {['AI CORE', 'RAG & AGENTS', 'LLM', 'AGENTS', 'RAG', 'CLOUD'].map((label) => (
                  <Badge key={label} variant="outline" className="font-mono text-xs">{label}</Badge>
                ))}
              </div>
            </div>
            <Card className="border-primary/25 bg-card">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary" /> Intelligence, in motion.
                </CardTitle>
                <CardDescription>Core Technology Stack & Engineering Focus</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {TECH_HIGHLIGHTS.map((item) => (
                  <div key={item.tag} className="rounded-lg border bg-muted/30 p-3 space-y-1">
                    <p className="text-xs font-bold tracking-wider text-primary">{item.tag}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Services */}
        <section className="border-t border-b bg-muted/20">
          <div className="max-w-6xl mx-auto px-6 py-14 space-y-8">
            <div className="space-y-2 text-center max-w-2xl mx-auto">
              <Badge variant="outline">Official Services</Badge>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">What We Build</h2>
              <p className="text-sm text-muted-foreground">
                From full-stack web & mobile applications to multi-tenant SaaS and production AI pipelines.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((svc) => (
                <Card key={svc.title} className="bg-card">
                  <CardHeader className="pb-2">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                      <svc.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{svc.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground leading-relaxed">
                    {svc.description}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Leadership */}
        <section className="max-w-6xl mx-auto px-6 py-14 space-y-8">
          <div className="space-y-2 text-center max-w-2xl mx-auto">
            <Badge variant="outline">Leadership & Engineering</Badge>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Core Leadership Team</h2>
            <p className="text-sm text-muted-foreground">
              Meet the verified leadership and applied engineering team driving ZeroParadox and Cortex AI.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {LEADERSHIP.map((leader) => (
              <Card key={leader.name} className="bg-card flex flex-col">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center border border-primary/20 shrink-0">
                      {leader.name.split(' ').slice(0, 2).map((n) => n[0]).join('')}
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="text-base">{leader.name}</CardTitle>
                      <p className="text-xs font-semibold text-primary">{leader.role}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-muted-foreground flex-1">
                  <p className="font-medium text-foreground">{leader.focus}</p>
                  <p className="leading-relaxed">{leader.bio}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Broader Team Structure / Disciplines */}
          <div className="pt-4 space-y-4">
            <h3 className="text-lg font-semibold text-center flex items-center justify-center gap-2">
              <Users className="h-4 w-4 text-primary" /> Team Disciplines & Capabilities
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {DISCIPLINES.map((d) => (
                <Card key={d.title} className="bg-muted/25">
                  <CardContent className="p-4 space-y-1">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Code2 className="h-3.5 w-3.5 text-primary shrink-0" /> {d.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{d.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Project CTA */}
        <section className="border-t bg-gradient-to-br from-primary/10 via-card to-background">
          <div className="max-w-4xl mx-auto px-6 py-16 text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Work With ZeroParadox
            </div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Transform Your Business Idea</h2>
            <p className="text-base font-medium text-foreground">Have an idea? Let&apos;s build it together.</p>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto">
              Partner with ZeroParadox to bring your web, mobile, SaaS, or AI product from concept to production.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button size="lg" asChild>
                <a href="mailto:zeroparadoxbyme@gmail.com?subject=Start%20a%20Project%20with%20ZeroParadox">
                  <Rocket className="mr-2 h-4 w-4" /> Start a Project
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="mailto:zeroparadoxbyme@gmail.com">
                  <Mail className="mr-2 h-4 w-4" /> zeroparadoxbyme@gmail.com
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground pt-2 flex items-center justify-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 text-primary" /> Official website:{' '}
              <a
                href="https://www.zeroparadox.tech/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground"
              >
                https://www.zeroparadox.tech/
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-6 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} ZERO-PARADOX — Logic Meets Imagination.</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/" className="hover:text-foreground">Cortex AI</Link>
            <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <a href="mailto:zeroparadoxbyme@gmail.com" className="hover:text-foreground">zeroparadoxbyme@gmail.com</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
