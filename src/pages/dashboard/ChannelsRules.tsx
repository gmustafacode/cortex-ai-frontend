import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Sliders, Plus, Trash2, Edit2, ShieldAlert, Clock, Hash, RefreshCw, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface ChannelRule {
  _id: string
  name: string
  platform: string
  socialAccountId?: string | null
  enabled: boolean
  requireApproval: boolean
  defaultHashtags: string[]
  captionPrefix?: string
  captionSuffix?: string
  autoShortenLinks: boolean
  timezone: string
  quietHoursStart?: string
  quietHoursEnd?: string
  allowedDays: string[]
  maxPostsPerDay?: number | null
  retryPolicy?: { maxRetries: number; backoffMinutes: number }
  notes?: string
}

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export default function ChannelsRules() {
  const [rules, setRules] = useState<ChannelRule[]>([])
  const [channels, setChannels] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterPlatform, setFilterPlatform] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState('all')
  const [socialAccountId, setSocialAccountId] = useState<string>('any')
  const [enabled, setEnabled] = useState(true)
  const [requireApproval, setRequireApproval] = useState(false)
  const [hashtags, setHashtags] = useState('')
  const [captionPrefix, setCaptionPrefix] = useState('')
  const [captionSuffix, setCaptionSuffix] = useState('')
  const [autoShortenLinks, setAutoShortenLinks] = useState(false)
  const [timezone, setTimezone] = useState('UTC')
  const [quietStart, setQuietStart] = useState('')
  const [quietEnd, setQuietEnd] = useState('')
  const [allowedDays, setAllowedDays] = useState<string[]>(DAYS)
  const [maxPostsPerDay, setMaxPostsPerDay] = useState('')
  const [maxRetries, setMaxRetries] = useState('3')
  const [backoffMinutes, setBackoffMinutes] = useState('5')
  const [notes, setNotes] = useState('')

  const load = () => {
    setLoading(true)
    const qs = filterPlatform !== 'all' ? `?platform=${encodeURIComponent(filterPlatform)}` : ''
    api
      .get(`/channel-rules${qs}`)
      .then((res) => {
        setRules(res.data?.rules || [])
        setChannels(res.data?.channels || [])
      })
      .catch(() => toast.error('Failed to load channel rules'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [filterPlatform]) // eslint-disable-line react-hooks/exhaustive-deps

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setPlatform('all')
    setSocialAccountId('any')
    setEnabled(true)
    setRequireApproval(false)
    setHashtags('')
    setCaptionPrefix('')
    setCaptionSuffix('')
    setAutoShortenLinks(false)
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
    setQuietStart('')
    setQuietEnd('')
    setAllowedDays(DAYS)
    setMaxPostsPerDay('')
    setMaxRetries('3')
    setBackoffMinutes('5')
    setNotes('')
  }

  const openCreate = () => {
    resetForm()
    setModalOpen(true)
  }

  const openEdit = (r: ChannelRule) => {
    setEditingId(r._id)
    setName(r.name)
    setPlatform(r.platform || 'all')
    setSocialAccountId(r.socialAccountId || 'any')
    setEnabled(r.enabled)
    setRequireApproval(r.requireApproval)
    setHashtags((r.defaultHashtags || []).join(' '))
    setCaptionPrefix(r.captionPrefix || '')
    setCaptionSuffix(r.captionSuffix || '')
    setAutoShortenLinks(Boolean(r.autoShortenLinks))
    setTimezone(r.timezone || 'UTC')
    setQuietStart(r.quietHoursStart || '')
    setQuietEnd(r.quietHoursEnd || '')
    setAllowedDays(r.allowedDays?.length ? r.allowedDays : DAYS)
    setMaxPostsPerDay(r.maxPostsPerDay != null ? String(r.maxPostsPerDay) : '')
    setMaxRetries(String(r.retryPolicy?.maxRetries ?? 3))
    setBackoffMinutes(String(r.retryPolicy?.backoffMinutes ?? 5))
    setNotes(r.notes || '')
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!name.trim()) return toast.error('Rule name is required')
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        platform,
        socialAccountId: socialAccountId === 'any' ? null : socialAccountId,
        enabled,
        requireApproval,
        defaultHashtags: hashtags,
        captionPrefix,
        captionSuffix,
        autoShortenLinks,
        timezone,
        quietHoursStart: quietStart,
        quietHoursEnd: quietEnd,
        allowedDays,
        maxPostsPerDay: maxPostsPerDay ? Number(maxPostsPerDay) : null,
        retryPolicy: {
          maxRetries: Number(maxRetries) || 3,
          backoffMinutes: Number(backoffMinutes) || 5,
        },
        notes,
      }

      if (editingId) {
        await api.patch(`/channel-rules/${editingId}`, payload)
        toast.success('Channel rule updated')
      } else {
        await api.post('/channel-rules', payload)
        toast.success('Channel rule created')
      }
      setModalOpen(false)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save rule')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (id: string) => {
    try {
      await api.patch(`/channel-rules/${id}/toggle`)
      toast.success('Rule status updated')
      load()
    } catch {
      toast.error('Failed to toggle rule')
    }
  }

  const handleDelete = async (id: string, ruleName: string) => {
    if (!confirm(`Delete channel rule "${ruleName}"?`)) return
    try {
      await api.delete(`/channel-rules/${id}`)
      toast.success('Channel rule deleted')
      load()
    } catch {
      toast.error('Failed to delete rule')
    }
  }

  const toggleDay = (day: string) => {
    setAllowedDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sliders className="h-6 w-6 text-primary" /> Channels & Rules
          </h1>
          <p className="text-sm text-muted-foreground">
            Define automated publishing rules, approval gates, default hashtags, daily caps, quiet hours, and retry policies per channel.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={filterPlatform} onValueChange={setFilterPlatform}>
            <SelectTrigger className="w-40 h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Platforms</SelectItem>
              {['linkedin', 'facebook', 'instagram', 'x', 'youtube', 'tiktok', 'threads', 'bluesky', 'mastodon', 'reddit', 'pinterest'].map((p) => (
                <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load} className="h-9 gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" onClick={openCreate} className="h-9 gap-1.5">
            <Plus className="h-4 w-4" /> New Channel Rule
          </Button>
        </div>
      </div>

      {/* Connected channels quick summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Workspace Connected Channels ({channels.length})</CardTitle>
          <CardDescription className="text-xs">Rules below automatically apply when posts are scheduled or queued for matching channels.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {channels.length === 0 ? (
            <p className="text-xs text-muted-foreground">No channels connected yet. Visit Channels to connect your social accounts.</p>
          ) : (
            channels.map((c) => (
              <Badge key={c._id} variant="secondary" className="px-2.5 py-1 text-xs capitalize">
                {c.platform}: {c.name || c.username || 'Account'}
              </Badge>
            ))
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : rules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <Sliders className="h-8 w-8 mx-auto text-muted-foreground opacity-60" />
            <p className="text-sm font-medium">No channel rules configured</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Create reusable publishing rules to enforce mandatory team approval, append brand hashtags/signatures, or cap daily posting per platform.
            </p>
            <Button size="sm" onClick={openCreate} className="gap-1.5">
              <Plus className="h-4 w-4" /> Create First Rule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rules.map((r) => (
            <Card key={r._id} className={!r.enabled ? 'opacity-70' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {r.name}
                      <Badge variant="outline" className="text-[10px] capitalize">{r.platform}</Badge>
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Timezone: {r.timezone} · Max retries: {r.retryPolicy?.maxRetries ?? 3} ({r.retryPolicy?.backoffMinutes ?? 5}m backoff)
                    </CardDescription>
                  </div>
                  <Switch checked={r.enabled} onCheckedChange={() => handleToggle(r._id)} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {r.requireApproval && (
                    <Badge variant="secondary" className="gap-1 text-[10px]">
                      <ShieldAlert className="h-3 w-3 text-amber-600" /> Human Approval Required
                    </Badge>
                  )}
                  {r.maxPostsPerDay && (
                    <Badge variant="secondary" className="gap-1 text-[10px]">
                      <Clock className="h-3 w-3" /> Cap: {r.maxPostsPerDay}/day
                    </Badge>
                  )}
                  {r.quietHoursStart && r.quietHoursEnd && (
                    <Badge variant="secondary" className="text-[10px]">
                      Quiet {r.quietHoursStart}–{r.quietHoursEnd}
                    </Badge>
                  )}
                </div>

                {r.defaultHashtags?.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap text-muted-foreground">
                    <Hash className="h-3.5 w-3.5" />
                    <span>{r.defaultHashtags.join(' ')}</span>
                  </div>
                )}

                {(r.captionPrefix || r.captionSuffix) && (
                  <div className="bg-muted/40 rounded p-2 space-y-1 text-[11px]">
                    {r.captionPrefix && <p><strong>Prefix:</strong> {r.captionPrefix}</p>}
                    {r.captionSuffix && <p><strong>Suffix:</strong> {r.captionSuffix}</p>}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t">
                  <span className="text-muted-foreground uppercase text-[10px]">
                    Days: {(r.allowedDays || DAYS).join(', ')}
                  </span>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => openEdit(r)}>
                      <Edit2 className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => handleDelete(r._id, r.name)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Rule Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Channel Rule' : 'New Channel Rule'}</DialogTitle>
            <DialogDescription>Configure defaults, daily safety limits, and approval policies.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Rule Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. LinkedIn B2B Standard" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Platform Scope</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Platforms</SelectItem>
                    {['linkedin', 'facebook', 'instagram', 'x', 'youtube', 'tiktok', 'threads', 'bluesky', 'mastodon', 'reddit', 'pinterest'].map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Specific Channel (optional)</Label>
                <Select value={socialAccountId} onValueChange={setSocialAccountId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any Channel on Platform</SelectItem>
                    {channels.map((c) => (
                      <SelectItem key={c._id} value={c._id}>{c.platform}: {c.name || c.username}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Default Hashtags (space or comma separated)</Label>
              <Input value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="#SaaS #Marketing #Growth" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Caption Prefix (optional)</Label>
                <Input value={captionPrefix} onChange={(e) => setCaptionPrefix(e.target.value)} placeholder="[Update]" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Caption Suffix / Signature</Label>
                <Input value={captionSuffix} onChange={(e) => setCaptionSuffix(e.target.value)} placeholder="Follow us for daily tips" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Daily Post Cap</Label>
                <Input type="number" min="1" placeholder="No cap" value={maxPostsPerDay} onChange={(e) => setMaxPostsPerDay(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Max Retries</Label>
                <Input type="number" min="0" max="10" value={maxRetries} onChange={(e) => setMaxRetries(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Backoff (min)</Label>
                <Input type="number" min="1" max="120" value={backoffMinutes} onChange={(e) => setBackoffMinutes(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Timezone</Label>
                <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="UTC" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quiet Hours Start</Label>
                <Input value={quietStart} onChange={(e) => setQuietStart(e.target.value)} placeholder="22:00" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quiet Hours End</Label>
                <Input value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} placeholder="07:00" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Allowed Publishing Days</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => (
                  <label key={day} className="flex items-center gap-1 uppercase cursor-pointer">
                    <Checkbox checked={allowedDays.includes(day)} onCheckedChange={() => toggleDay(day)} />
                    <span>{day}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={requireApproval} onCheckedChange={(v) => setRequireApproval(Boolean(v))} />
                Require human approval before publishing
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={autoShortenLinks} onCheckedChange={(v) => setAutoShortenLinks(Boolean(v))} />
                Auto-shorten links
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={enabled} onCheckedChange={(v) => setEnabled(Boolean(v))} />
                Rule Enabled
              </label>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Notes</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional team guidance..." />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
              {editingId ? 'Save Changes' : 'Create Rule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
