import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Layers, Loader2, ShieldCheck, Calendar, BarChart3 } from 'lucide-react'
import { toast } from 'sonner'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { destination } = await login(email, password, searchParams.get('redirect'))
      navigate(destination, { replace: true })
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background text-foreground">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 max-w-lg mx-auto w-full">
        <Link to="/" className="flex items-center gap-2.5 mb-10 w-fit">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-bold text-lg tracking-tight">Cortex AI</span>
        </Link>

        <div className="space-y-1.5 mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground">Access your multi-channel publishing workspace.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-xs font-medium">Password</Label>
              <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="h-10"
            />
          </div>

          <Button type="submit" className="w-full h-10 font-medium" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign in to workspace
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-center text-xs text-muted-foreground">
          <p>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-primary hover:underline font-medium">
              Create workspace
            </Link>
          </p>
          <p>
            Protected by <Link to="/terms" className="underline">Terms</Link>,{' '}
            <Link to="/privacy" className="underline">Privacy Policy</Link> &middot;{' '}
            <Link to="/pricing" className="underline">PKR Plans</Link> &middot;{' '}
            Built by <Link to="/zero-paradox" className="underline">Zero Paradox</Link>
          </p>
        </div>
      </div>

      <div className="hidden lg:flex flex-col justify-between border-l bg-card p-12">
        <div className="space-y-3 max-w-md">
          <p className="text-xs font-mono uppercase tracking-wider text-primary">Cortex AI Studio</p>
          <h2 className="text-2xl font-bold tracking-tight">One control plane for your 5 core social channels.</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Schedule YouTube Shorts &amp; Long Videos with custom thumbnails, publish across Facebook, Instagram, LinkedIn, and TikTok, and manage team approvals cleanly.
          </p>
        </div>

        <div className="grid gap-3 max-w-md">
          {[
            { icon: Calendar, title: 'Visual Calendar & Queues', desc: 'Week, day, and month views with timezone-aware background workers.' },
            { icon: ShieldCheck, title: 'Workspace RBAC & Approval', desc: 'Human-in-the-loop review links and encrypted OAuth credentials.' },
            { icon: BarChart3, title: 'Live Provider Analytics', desc: 'Channel metrics, post performance, and CSV exports without mock numbers.' },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-lg border bg-background/60 p-3.5">
              <item.icon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
