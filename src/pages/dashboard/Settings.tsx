import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { useTheme } from '@/components/ThemeProvider'
import api from '@/lib/api'
import {
  detectBrowserTimeZone,
  formatInTimeZone,
  formatTimeZoneOptionLabel,
  getSupportedTimeZones,
  getUtcOffsetLabel,
  isValidTimeZone,
  setStoredPreferredTimeZone,
} from '@/lib/timezone'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button as UIButton } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2, Save, AlertTriangle, Copy, Check, Sun, Moon, Globe, LocateFixed, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

interface Prefs {
  schedulingEnabled: boolean
  timezone: string
  timezoneConfigured?: boolean
  shortlinkPreference: string
  autoLinkPreview: boolean
  sendSuccessEmails: boolean
  sendFailureEmails: boolean
  webhookUrl?: string
  n8nWebhookUrl?: string
  preferredAiModel?: string
  preferredAiProvider?: string
  aiQualityMode?: string
  aiOutputLength?: string
  aiLanguage?: string
  allowAiFallback?: boolean
  contentTone?: string
}

interface AiModelOption {
  id: string
  providerId: string
  displayName: string
  isDefault?: boolean
}

export default function Settings() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  const detectedTz = useMemo(() => detectBrowserTimeZone(), [])
  const timeZones = useMemo(() => {
    const all = getSupportedTimeZones()
    const pinned = ['UTC', 'Asia/Karachi', 'Asia/Dubai', 'Asia/Kolkata', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Australia/Sydney']
    const set = new Set([...pinned.filter((z) => isValidTimeZone(z)), detectedTz, ...all])
    return Array.from(set)
  }, [detectedTz])

  const [name, setName] = useState(user?.name || '')
  const [tzFilter, setTzFilter] = useState('')
  const [clockNow, setClockNow] = useState(() => new Date())
  const [prefs, setPrefs] = useState<Prefs>({
    schedulingEnabled: true,
    timezone: detectedTz,
    shortlinkPreference: 'ASK',
    autoLinkPreview: true,
    sendSuccessEmails: true,
    sendFailureEmails: true,
  })
  const [loading, setLoading] = useState(true)
  const [aiModels, setAiModels] = useState<AiModelOption[]>([])
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setClockNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    api.get('/preferences')
      .then((res) => {
        const data = res.data || {}
        const serverTz = isValidTimeZone(data.timezone) ? data.timezone : null
        const resolvedTz = data.timezoneConfigured && serverTz ? serverTz : detectedTz
        setPrefs((p) => ({
          ...p,
          ...data,
          timezone: resolvedTz,
          preferredAiModel: data.preferredAiModel || 'auto',
          aiQualityMode: data.aiQualityMode || 'free_first',
          aiOutputLength: data.aiOutputLength || 'medium',
          aiLanguage: data.aiLanguage || 'English',
          allowAiFallback: data.allowAiFallback !== false,
          contentTone: data.contentTone || 'Professional',
        }))
        if (resolvedTz) setStoredPreferredTimeZone(resolvedTz)
      })
      .catch(() => toast.error('Failed to load workspace settings'))
      .finally(() => setLoading(false))
    api.get('/ai/options')
      .then((res) => {
        if (Array.isArray(res.data?.models)) setAiModels(res.data.models)
      })
      .catch(() => {})
  }, [detectedTz])

  const filteredTimeZones = useMemo(() => {
    const q = tzFilter.trim().toLowerCase()
    if (!q) return timeZones.slice(0, 120)
    return timeZones.filter((tz) => tz.toLowerCase().includes(q)).slice(0, 120)
  }, [timeZones, tzFilter])

  const save = async () => {
    if (!isValidTimeZone(prefs.timezone)) {
      toast.error('Please select a valid IANA timezone (e.g., Asia/Karachi).')
      return
    }
    setSaving(true)
    try {
      const payload = {
        schedulingEnabled: prefs.schedulingEnabled,
        timezone: prefs.timezone,
        timezoneConfigured: true,
        shortlinkPreference: prefs.shortlinkPreference,
        autoLinkPreview: prefs.autoLinkPreview,
        sendSuccessEmails: prefs.sendSuccessEmails,
        sendFailureEmails: prefs.sendFailureEmails,
        webhookUrl: prefs.webhookUrl || '',
        preferredAiModel: prefs.preferredAiModel || 'auto',
        preferredAiProvider: prefs.preferredAiProvider || '',
        aiQualityMode: prefs.aiQualityMode || 'free_first',
        aiOutputLength: prefs.aiOutputLength || 'medium',
        aiLanguage: prefs.aiLanguage || 'English',
        allowAiFallback: prefs.allowAiFallback !== false,
        contentTone: prefs.contentTone || 'Professional',
      }
      await Promise.all([
        api.put('/preferences', payload),
        name.trim() && name.trim() !== user?.name
          ? api.patch('/user/profile', { name: name.trim(), timezone: prefs.timezone })
          : Promise.resolve(),
      ])
      setStoredPreferredTimeZone(prefs.timezone)
      toast.success(`Settings saved (Timezone: ${prefs.timezone})`)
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
                  <UIButton type="button" size="sm" variant={theme === 'dark' ? 'default' : 'ghost'} className="h-7 text-xs gap-1.5" onClick={() => setTheme('dark')}>
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </UIButton>
                  <UIButton type="button" size="sm" variant={theme === 'light' ? 'default' : 'ghost'} className="h-7 text-xs gap-1.5" onClick={() => setTheme('light')}>
                    <Sun className="h-3.5 w-3.5" /> Light
                  </UIButton>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Publishing & Timezone */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Publishing, Timezone &amp; Notifications</CardTitle>
          <CardDescription>All scheduled timestamps are stored in UTC and converted accurately to your IANA timezone (DST-aware).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!loading && (
            <>
              <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-primary" />
                    Preferred Scheduling Timezone (IANA)
                  </Label>
                  <UIButton
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] gap-1"
                    onClick={() => {
                      setPrefs((p) => ({ ...p, timezone: detectedTz, timezoneConfigured: true }))
                      setStoredPreferredTimeZone(detectedTz)
                      toast.info(`Detected browser timezone: ${detectedTz}`)
                    }}
                  >
                    <LocateFixed className="h-3 w-3" />
                    Use Detected ({detectedTz})
                  </UIButton>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <Input
                    value={tzFilter}
                    onChange={(e) => setTzFilter(e.target.value)}
                    placeholder="Filter timezones (e.g. Karachi, New_York, London)..."
                    className="h-9 text-xs bg-background"
                  />
                  <Select
                    value={prefs.timezone}
                    onValueChange={(v) => setPrefs((p) => ({ ...p, timezone: v, timezoneConfigured: true }))}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {!filteredTimeZones.includes(prefs.timezone) && isValidTimeZone(prefs.timezone) && (
                        <SelectItem value={prefs.timezone}>{formatTimeZoneOptionLabel(prefs.timezone)}</SelectItem>
                      )}
                      {filteredTimeZones.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {formatTimeZoneOptionLabel(tz)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <p className="text-[11px] text-muted-foreground">
                  Current time in <strong className="text-foreground">{prefs.timezone}</strong> ({getUtcOffsetLabel(prefs.timezone, clockNow)}):{' '}
                  <span className="font-mono text-foreground">{formatInTimeZone(clockNow, prefs.timezone)}</span>
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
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
                  <p className="text-xs text-muted-foreground">Automatically publish approved posts at scheduled UTC instants.</p>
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

      {/* AI Content & Quality Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI Generation &amp; Model Preferences
          </CardTitle>
          <CardDescription>
            Choose how Cortex AI routes requests across configured models, default tone, language, and length.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!loading && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Preferred Model</Label>
                  <Select
                    value={prefs.preferredAiModel || 'auto'}
                    onValueChange={(v) => {
                      const found = aiModels.find((m) => m.id === v)
                      setPrefs((p) => ({
                        ...p,
                        preferredAiModel: v,
                        preferredAiProvider: v === 'auto' ? '' : (found?.providerId || ''),
                      }))
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Automatic Smart Router (Recommended)</SelectItem>
                      {aiModels.map((m) => (
                        <SelectItem key={`${m.providerId}:${m.id}`} value={m.id}>
                          {m.displayName || m.id}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Routing Priority</Label>
                  <Select
                    value={prefs.aiQualityMode || 'free_first'}
                    onValueChange={(v) => setPrefs((p) => ({ ...p, aiQualityMode: v }))}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free_first">Balanced / Cost-Safe (Default)</SelectItem>
                      <SelectItem value="quality_first">Highest Quality Eligible Model</SelectItem>
                      <SelectItem value="lowest_latency">Fastest Response Latency</SelectItem>
                      <SelectItem value="highest_reliability">Highest Uptime &amp; Reliability</SelectItem>
                      <SelectItem value="user_selected">Strict Preferred Model</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Default Output Length</Label>
                  <Select
                    value={prefs.aiOutputLength || 'medium'}
                    onValueChange={(v) => setPrefs((p) => ({ ...p, aiOutputLength: v }))}
                  >
                    <SelectTrigger className="h-9 text-xs bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Concise / Short</SelectItem>
                      <SelectItem value="medium">Balanced / Standard</SelectItem>
                      <SelectItem value="long">Detailed / In-Depth</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Default Tone &amp; Language</Label>
                  <div className="flex gap-2">
                    <Select
                      value={prefs.contentTone || 'Professional'}
                      onValueChange={(v) => setPrefs((p) => ({ ...p, contentTone: v }))}
                    >
                      <SelectTrigger className="h-9 text-xs bg-background flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Professional">Professional</SelectItem>
                        <SelectItem value="Educational">Educational</SelectItem>
                        <SelectItem value="Conversational">Conversational</SelectItem>
                        <SelectItem value="Persuasive">Persuasive</SelectItem>
                        <SelectItem value="Storytelling">Storytelling</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={prefs.aiLanguage || 'English'}
                      onChange={(e) => setPrefs((p) => ({ ...p, aiLanguage: e.target.value }))}
                      placeholder="English"
                      className="h-9 text-xs w-28"
                    />
                  </div>
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm">Automatic Provider Fallback</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically switch to an equivalent eligible model if your selected model hits a temporary rate limit.
                  </p>
                </div>
                <Switch
                  checked={prefs.allowAiFallback !== false}
                  onCheckedChange={(v) => setPrefs((p) => ({ ...p, allowAiFallback: v }))}
                />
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
              <UIButton variant="outline" size="icon" onClick={copyWebhook}>
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </UIButton>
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
        <UIButton onClick={save} disabled={saving || loading}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Settings
        </UIButton>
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
            <UIButton variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              Delete Account
            </UIButton>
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
            <UIButton variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</UIButton>
            <UIButton variant="destructive" disabled={deleting} onClick={confirmDeleteAccount}>
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </UIButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
