import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { useTheme } from '@/components/ThemeProvider'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2, Save, AlertTriangle, Copy, Check, Sun, Moon } from 'lucide-react'
import { toast } from 'sonner'

interface Prefs {
  schedulingEnabled: boolean
  timezone: string
  shortlinkPreference: string
  autoLinkPreview: boolean
  sendSuccessEmails: boolean
  sendFailureEmails: boolean
  webhookUrl?: string
  n8nWebhookUrl?: string
}

export default function Settings() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const [name, setName] = useState(user?.name || '')
  const [prefs, setPrefs] = useState<Prefs>({
    schedulingEnabled: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    shortlinkPreference: 'ASK',
    autoLinkPreview: true,
    sendSuccessEmails: true,
    sendFailureEmails: true,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  // Account self-deletion dialog
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api.get('/preferences')
      .then((res) => setPrefs((p) => ({ ...p, ...res.data })))
      .catch(() => toast.error('Failed to load workspace settings'))
      .finally(() => setLoading(false))
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await Promise.all([
        api.put('/preferences', prefs),
        name.trim() && name.trim() !== user?.name ? api.patch('/user/profile', { name: name.trim(), timezone: prefs.timezone }) : Promise.resolve(),
      ])
      toast.success('Settings saved')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const copyWebhook = () => {
    const url = prefs.n8nWebhookUrl || prefs.webhookUrl || ''
    if (url) {
      navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const confirmDeleteAccount = async () => {
    setDeleting(true)
    try {
      await api.delete('/user/account', { data: { password: deletePassword } })
      toast.success('Your Cortex AI account has been permanently deleted.')
      setDeleteOpen(false)
      await logout()
      navigate('/login')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete account')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-sm text-muted-foreground">Configure profile identity, appearance, timezone, notifications, and security.</p>
      </div>

      {/* Appearance & Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile &amp; Theme</CardTitle>
          <CardDescription>Manage your Cortex AI operator identity and studio appearance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Display Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Email</Label>
                  <Input value={user?.email || ''} disabled />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <div>
                  <Label className="text-sm">Studio Theme</Label>
                  <p className="text-xs text-muted-foreground">Switch between Obsidian Dark and Crisp Light workspace themes.</p>
                </div>
                <div className="flex rounded-md border p-0.5 gap-1">
                  <Button type="button" size="sm" variant={theme === 'dark' ? 'default' : 'ghost'} className="h-7 text-xs gap-1.5" onClick={() => setTheme('dark')}>
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </Button>
                  <Button type="button" size="sm" variant={theme === 'light' ? 'default' : 'ghost'} className="h-7 text-xs gap-1.5" onClick={() => setTheme('light')}>
                    <Sun className="h-3.5 w-3.5" /> Light
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Publishing & Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Publishing, Timezone &amp; Notifications</CardTitle>
          <CardDescription>AI-generated posts always require human approval prior to publishing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!loading && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Default Timezone</Label>
                  <Input value={prefs.timezone} onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })} placeholder="UTC" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Shortlink Prompt</Label>
                  <Select value={prefs.shortlinkPreference} onValueChange={(v) => setPrefs({ ...prefs, shortlinkPreference: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ASK">Ask Before Shortening</SelectItem>
                      <SelectItem value="YES">Always Shorten Links</SelectItem>
                      <SelectItem value="NO">Never Shorten Links</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Background Scheduling Worker</Label>
                  <p className="text-xs text-muted-foreground">Automatically publish approved posts at scheduled timestamps.</p>
                </div>
                <Switch checked={prefs.schedulingEnabled} onCheckedChange={(v) => setPrefs({ ...prefs, schedulingEnabled: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Success Email Alerts</Label>
                  <p className="text-xs text-muted-foreground">Receive confirmation emails when scheduled posts publish.</p>
                </div>
                <Switch checked={prefs.sendSuccessEmails} onCheckedChange={(v) => setPrefs({ ...prefs, sendSuccessEmails: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">Failure Email Alerts</Label>
                  <p className="text-xs text-muted-foreground">Receive immediate alerts if a token expires or upload fails.</p>
                </div>
                <Switch checked={prefs.sendFailureEmails} onCheckedChange={(v) => setPrefs({ ...prefs, sendFailureEmails: v })} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* External Automation Webhook */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">External Workflow Webhook</CardTitle>
          <CardDescription>Use this webhook URL with Cortex AI automation triggers (n8n / Zapier / Make).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Inbound Endpoint</Label>
            <div className="flex gap-2">
              <Input value={prefs.n8nWebhookUrl || prefs.webhookUrl || 'Configure below or in Webhooks & API'} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={copyWebhook}>
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Custom Webhook URL</Label>
            <Input
              placeholder="https://n8n.yourdomain.com/webhook/..."
              value={prefs.webhookUrl || ''}
              onChange={(e) => setPrefs({ ...prefs, webhookUrl: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <div>
        <Button onClick={save} disabled={saving || loading}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Settings
        </Button>
      </div>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-destructive">
            <AlertTriangle className="h-4 w-4" /> Danger Zone
          </CardTitle>
          <CardDescription>Permanently remove your account, sessions, and encrypted social tokens.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-sm">Delete Account</p>
              <p className="text-xs text-muted-foreground">This action cannot be undone.</p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Account Deletion</DialogTitle>
            <DialogDescription>
              All connected OAuth credentials, sessions, and preferences for <strong>{user?.email}</strong> will be deleted permanently.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs">Enter your current password to confirm</Label>
            <Input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} placeholder="Current password" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={deleting} onClick={confirmDeleteAccount}>
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
