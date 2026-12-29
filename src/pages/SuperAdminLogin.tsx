import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Lock, Loader2, KeyRound, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

export default function SuperAdminLogin() {
  const { superAdminLogin } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaCode, setMfaCode] = useState('')
  const [mfaRequired, setMfaRequired] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    api
      .get('/super-admin/auth/config')
      .then((r) => setMfaRequired(Boolean(r.data?.mfaRequired)))
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)
    try {
      const { destination } = await superAdminLogin(
        email.trim(),
        password,
        mfaCode.trim() || undefined,
        searchParams.get('redirect')
      )
      toast.success('Super Admin session verified')
      navigate(destination, { replace: true })
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Super Admin sign-in denied.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
            <ShieldCheck className="h-6 w-6 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Cortex AI Platform Administration</h1>
          <p className="text-xs text-slate-400">
            Dedicated Super Admin console authentication. Restricted to authorized operators.
          </p>
        </div>

        <Card className="bg-slate-900 border-slate-800 text-slate-100 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="h-4 w-4 text-indigo-400" /> Super Admin Sign In
            </CardTitle>
            <CardDescription className="text-slate-400 text-xs">
              Standard workspace users cannot access this portal. Failed attempts are rate-limited and audited.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-md bg-red-950/60 border border-red-700/60 px-3 py-2 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="sa-email" className="text-xs text-slate-300">Administrator Email</Label>
                <Input
                  id="sa-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@cortexai.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-950 border-slate-700 text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-password" className="text-xs text-slate-300">Password</Label>
                <Input
                  id="sa-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-950 border-slate-700 text-slate-100"
                />
              </div>

              {mfaRequired && (
                <div className="space-y-1.5">
                  <Label htmlFor="sa-mfa" className="text-xs text-slate-300 flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-indigo-400" /> Super Admin Verification Code (MFA)
                  </Label>
                  <Input
                    id="sa-mfa"
                    type="password"
                    required
                    placeholder="Enter verification code"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    className="bg-slate-950 border-slate-700 text-slate-100"
                  />
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                Sign In to Super Admin Console
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <Link to="/login" className="inline-flex items-center gap-1 hover:text-slate-200 transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" /> Workspace Login
              </Link>
              <span>No public registration</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
