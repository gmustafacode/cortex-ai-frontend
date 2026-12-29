import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Building2, Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

export default function Onboarding() {
  const { user, refreshSession } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name ? `${user.name}'s Workspace` : '')
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  const [brandVoice, setBrandVoice] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Workspace name is required')
    setSaving(true)
    try {
      await api.put('/workspace', {
        name: name.trim(),
        timezone: timezone.trim() || 'UTC',
        settings: {
          brandVoice: brandVoice.trim() || null,
          notificationsEnabled: true,
        },
      })
      await refreshSession()
      toast.success('Workspace created')
      navigate('/dashboard', { replace: true })
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save workspace')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-lg shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Cortex AI Setup</span>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" /> Create Your Workspace
          </CardTitle>
          <CardDescription>
            Configure your organization workspace to start connecting channels and scheduling content.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ws-name">Workspace Name</Label>
              <Input
                id="ws-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Growth Studio"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ws-tz">Default Timezone</Label>
              <Input
                id="ws-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="UTC"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ws-voice">Brand Voice (optional)</Label>
              <Input
                id="ws-voice"
                value={brandVoice}
                onChange={(e) => setBrandVoice(e.target.value)}
                placeholder="e.g. Clear, concise, practical B2B SaaS insights"
              />
            </div>

            <Button type="submit" disabled={saving} className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Complete Setup & Enter Workspace
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
