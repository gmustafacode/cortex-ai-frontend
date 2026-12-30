import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Layers, Loader2, Check } from 'lucide-react'
import { toast } from 'sonner'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      const { destination } = await register(name, email, password)
      navigate(destination, { replace: true })
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed.')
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
          <h1 className="text-3xl font-bold tracking-tight">Create workspace</h1>
          <p className="text-sm text-muted-foreground">Set up your Cortex AI publishing account in seconds.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-medium">Full Name</Label>
            <Input id="name" type="text" placeholder="Alex Rivera" value={name} onChange={(e) => setName(e.target.value)} required className="h-10" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium">Work Email</Label>
            <Input id="email" type="email" placeholder="alex@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-10" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-medium">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="h-10"
            />
          </div>

          <Button type="submit" className="w-full h-10 font-medium" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Account
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-center text-xs text-muted-foreground">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline font-medium">Sign in</Link>
          </p>
          <p>
            By registering, you agree to our <Link to="/terms" className="underline">Terms of Service</Link> and{' '}
            <Link to="/privacy" className="underline">Privacy Policy</Link> &middot;{' '}
            <Link to="/pricing" className="underline">Pricing</Link> &middot;{' '}
            <Link to="/zero-paradox" className="underline">Zero Paradox</Link>.
          </p>
        </div>
      </div>

      <div className="hidden lg:flex flex-col justify-center border-l bg-card p-12">
        <div className="max-w-md space-y-5">
          <p className="text-xs font-mono uppercase tracking-wider text-primary">Included in every workspace</p>
          <h2 className="text-2xl font-bold tracking-tight">Built for agencies, creators, and teams.</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {[
              'Direct OAuth integrations for Facebook, Instagram, YouTube, TikTok & LinkedIn',
              'One post = one credit across multiple connected destinations',
              'RSS blog autoposting, content sets, signatures & engagement plugs',
              'AES-256-GCM encrypted OAuth token vault & role-based workspace isolation',
              'Outbound HMAC webhooks & metered x-api-key public API endpoints',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
