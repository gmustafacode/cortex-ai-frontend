import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Bell,
  MessageSquare,
  Settings2,
  CheckCheck,
  Trash2,
  RefreshCw,
  Send,
  Paperclip,
  ExternalLink,
  Plus,
  Loader2,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'

const TOPIC_OPTIONS = [
  { value: 'platform_approval', label: 'Platform Approval' },
  { value: 'tester_invitation', label: 'Tester Invitations' },
  { value: 'api_permissions', label: 'API Permissions' },
  { value: 'business_verification', label: 'Business Verification' },
  { value: 'oauth_issue', label: 'OAuth Connection Issue' },
  { value: 'ad_account_access', label: 'Advertising Account Access' },
  { value: 'campaign_error', label: 'Campaign Error' },
  { value: 'billing_issue', label: 'Billing Issue' },
  { value: 'other', label: 'Other Platform Topic' },
]

export default function NotificationCenter() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') || 'notifications'
  const [activeTab, setActiveTab] = useState(initialTab)

  // Notifications state
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [categories, setCategories] = useState<string[]>([])
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const [catFilter, setCatFilter] = useState('all')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [notifSearch, setNotifSearch] = useState('')
  const [loadingNotifs, setLoadingNotifs] = useState(true)

  // Conversations state
  const [conversations, setConversations] = useState<any[]>([])
  const [selectedConv, setSelectedConv] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [loadingConvs, setLoadingConvs] = useState(true)
  const [replyText, setReplyText] = useState('')
  const [replyAttachments, setReplyAttachments] = useState<any[]>([])
  const [sendingReply, setSendingReply] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)

  // New conversation modal
  const [newConvOpen, setNewConvOpen] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const [newTopic, setNewTopic] = useState('platform_approval')
  const [newPlatform, setNewPlatform] = useState('')
  const [newRequestId, setNewRequestId] = useState('')
  const [newBody, setNewBody] = useState('')
  const [creatingConv, setCreatingConv] = useState(false)

  // Preferences state
  const [prefs, setPrefs] = useState<any>(null)
  const [savingPrefs, setSavingPrefs] = useState(false)

  const loadNotifications = async () => {
    setLoadingNotifs(true)
    try {
      const qs = new URLSearchParams({ limit: '50' })
      if (unreadOnly) qs.set('unreadOnly', 'true')
      if (catFilter !== 'all') qs.set('category', catFilter)
      if (notifSearch.trim()) qs.set('search', notifSearch.trim())
      const res = await api.get(`/notifications?${qs.toString()}`)
      setNotifications(res.data?.notifications || [])
      setUnreadCount(res.data?.unreadCount || 0)
      setCategories(res.data?.categories || [])
      setCategoryCounts(res.data?.categoryCounts || {})
    } catch {
      toast.error('Failed to load notifications')
    } finally {
      setLoadingNotifs(false)
    }
  }

  const loadConversations = async () => {
    setLoadingConvs(true)
    try {
      const res = await api.get('/admin-conversations')
      setConversations(res.data?.conversations || [])
    } catch {
      toast.error('Failed to load Super Admin conversations')
    } finally {
      setLoadingConvs(false)
    }
  }

  const loadPreferences = async () => {
    try {
      const res = await api.get('/notifications/preferences')
      setPrefs(res.data?.preferences || null)
    } catch {
      // ignore initial error
    }
  }

  const openThread = async (id: string) => {
    try {
      const res = await api.get(`/admin-conversations/${id}`)
      setSelectedConv(res.data?.conversation || null)
      setMessages(res.data?.messages || [])
      loadConversations()
    } catch {
      toast.error('Failed to open conversation')
    }
  }

  useEffect(() => {
    loadNotifications()
    loadConversations()
    loadPreferences()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadNotifications()
  }, [catFilter, unreadOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const reqId = searchParams.get('requestId')
    const plat = searchParams.get('platform')
    const code = searchParams.get('code')
    if (reqId) {
      setActiveTab('conversations')
      setNewRequestId(reqId)
      setNewPlatform(plat || '')
      setNewTopic('platform_approval')
      setNewSubject(`Follow-up on ${code || plat || 'Platform Access Request'}`)
      setNewConvOpen(true)
      setSearchParams({})
    }
  }, [searchParams, setSearchParams])

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      loadNotifications()
    } catch {
      toast.error('Failed to update notification')
    }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all', { category: catFilter })
      toast.success('Marked as read')
      loadNotifications()
    } catch {
      toast.error('Failed to mark all read')
    }
  }

  const deleteNotif = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`)
      loadNotifications()
    } catch {
      toast.error('Failed to dismiss notification')
    }
  }

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingFile(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('title', file.name)
      const res = await api.post('/admin-conversations/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      if (res.data?.attachment) {
        setReplyAttachments((prev) => [...prev, res.data.attachment])
        toast.success(`Attached ${file.name}`)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Attachment upload failed')
    } finally {
      setUploadingFile(false)
      e.target.value = ''
    }
  }

  const createConversation = async () => {
    if (!newSubject.trim() || !newBody.trim()) {
      return toast.error('Subject and message are required')
    }
    setCreatingConv(true)
    try {
      const res = await api.post('/admin-conversations', {
        subject: newSubject.trim(),
        topic: newTopic,
        platform: newPlatform.trim() || undefined,
        platformAccessRequestId: newRequestId || undefined,
        message: newBody.trim(),
      })
      toast.success('Conversation started with Super Admin')
      setNewConvOpen(false)
      setNewSubject('')
      setNewBody('')
      setNewPlatform('')
      setNewRequestId('')
      await loadConversations()
      if (res.data?.conversation?._id) {
        await openThread(res.data.conversation._id)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create conversation')
    } finally {
      setCreatingConv(false)
    }
  }

  const sendReply = async () => {
    if (!selectedConv || !replyText.trim()) return
    setSendingReply(true)
    try {
      await api.post(`/admin-conversations/${selectedConv._id}/messages`, {
        body: replyText.trim(),
        attachments: replyAttachments,
      })
      setReplyText('')
      setReplyAttachments([])
      await openThread(selectedConv._id)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to send reply')
    } finally {
      setSendingReply(false)
    }
  }

  const toggleMutedCategory = (cat: string) => {
    if (!prefs) return
    const muted: string[] = Array.isArray(prefs.mutedCategories) ? prefs.mutedCategories : []
    const nextMuted = muted.includes(cat) ? muted.filter((c) => c !== cat) : [...muted, cat]
    setPrefs({ ...prefs, mutedCategories: nextMuted })
  }

  const savePreferences = async () => {
    if (!prefs) return
    setSavingPrefs(true)
    try {
      const res = await api.put('/notifications/preferences', {
        inAppEnabled: Boolean(prefs.inAppEnabled),
        emailEnabled: Boolean(prefs.emailEnabled),
        mutedCategories: prefs.mutedCategories || [],
        budgetAlertThresholdPercent: Number(prefs.budgetAlertThresholdPercent) || 85,
        digestFrequency: prefs.digestFrequency || 'realtime',
      })
      setPrefs(res.data?.preferences)
      toast.success('Notification preferences saved')
    } catch {
      toast.error('Failed to save preferences')
    } finally {
      setSavingPrefs(false)
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" /> Notifications & Admin Support Center
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time platform access alerts, account events, campaign notifications, and direct threads with Super Admins.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { loadNotifications(); loadConversations() }} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="notifications" className="gap-1.5">
            <Bell className="h-3.5 w-3.5" /> Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
          </TabsTrigger>
          <TabsTrigger value="conversations" className="gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Admin Conversations ({conversations.length})
          </TabsTrigger>
          <TabsTrigger value="preferences" className="gap-1.5">
            <Settings2 className="h-3.5 w-3.5" /> Preferences
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Unified Notification Feed */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Search notifications..."
                  value={notifSearch}
                  onChange={(e) => setNotifSearch(e.target.value)}
                  className="w-52 h-8 text-xs"
                />
                <Select value={catFilter} onValueChange={setCatFilter}>
                  <SelectTrigger className="w-44 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c.replace(/_/g, ' ')} {categoryCounts[c] ? `(${categoryCounts[c]})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer pl-1">
                  <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} />
                  Unread only
                </label>
                <Button size="sm" variant="outline" onClick={loadNotifications} className="h-8 text-xs">Filter</Button>
              </div>
              <Button size="sm" variant="outline" onClick={markAllRead} className="h-8 text-xs gap-1.5">
                <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingNotifs ? (
                <div className="py-10 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground py-10 text-center">No notifications in this view.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`border rounded-lg p-3 flex flex-wrap items-start justify-between gap-3 text-xs ${
                      !n.read ? 'bg-primary/5 border-primary/30' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {!n.read && <span className="h-2 w-2 rounded-full bg-primary inline-block" />}
                        <span className="font-semibold text-sm">{n.title}</span>
                        <Badge variant="outline" className="text-[10px] capitalize">{(n.category || 'system').replace(/_/g, ' ')}</Badge>
                        <Badge variant={n.severity === 'error' ? 'destructive' : 'secondary'} className="text-[10px]">{n.severity}</Badge>
                      </div>
                      <p className="text-muted-foreground">{n.message}</p>
                      <p className="text-[11px] text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {n.link && (
                        <Button size="sm" variant="outline" asChild className="h-7 text-xs gap-1">
                          <Link to={n.link}>
                            Open <ExternalLink className="h-3 w-3" />
                          </Link>
                        </Button>
                      )}
                      {!n.read && (
                        <Button size="sm" variant="ghost" onClick={() => markRead(n._id)} className="h-7 text-xs">
                          Mark Read
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => deleteNotif(n._id)} className="h-7 text-xs text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Admin <-> Super Admin Conversations */}
        <TabsContent value="conversations" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="md:col-span-1">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-sm">Support Threads</CardTitle>
                  <CardDescription className="text-xs">Direct Super Admin helpdesk</CardDescription>
                </div>
                <Button size="sm" onClick={() => setNewConvOpen(true)} className="h-7 text-xs gap-1">
                  <Plus className="h-3.5 w-3.5" /> New
                </Button>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[520px] overflow-y-auto">
                {loadingConvs ? (
                  <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                ) : conversations.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">No support conversations yet.</p>
                ) : (
                  conversations.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => openThread(c._id)}
                      className={`w-full text-left border rounded-lg p-2.5 text-xs space-y-1 transition-colors ${
                        selectedConv?._id === c._id ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-primary font-semibold">{c.conversationCode}</span>
                        {c.unreadByUserCount > 0 && (
                          <Badge className="text-[10px] h-4 px-1.5">{c.unreadByUserCount} new</Badge>
                        )}
                      </div>
                      <p className="font-semibold line-clamp-1">{c.subject}</p>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="capitalize">{String(c.topic).replace(/_/g, ' ')}</span>
                        <Badge variant="outline" className="text-[10px]">{c.status}</Badge>
                      </div>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              {!selectedConv ? (
                <CardContent className="py-20 text-center text-xs text-muted-foreground space-y-3">
                  <MessageSquare className="h-8 w-8 mx-auto opacity-50" />
                  <p>Select a thread on the left or start a new conversation with a Super Admin.</p>
                  <Button size="sm" variant="outline" onClick={() => setNewConvOpen(true)} className="gap-1.5">
                    <Plus className="h-3.5 w-3.5" /> Start Conversation
                  </Button>
                </CardContent>
              ) : (
                <>
                  <CardHeader className="pb-3 border-b">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{selectedConv.subject}</CardTitle>
                        <CardDescription className="text-xs">
                          <span className="font-mono">{selectedConv.conversationCode}</span>
                          {selectedConv.platform ? ` · Platform: ${selectedConv.platform}` : ''}
                          {selectedConv.platformAccessRequestCode ? ` · Request: ${selectedConv.platformAccessRequestCode}` : ''}
                          {selectedConv.assignedAdminEmail ? ` · Assigned: ${selectedConv.assignedAdminEmail}` : ''}
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className="capitalize">{selectedConv.status.replace(/_/g, ' ')}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {messages.map((m) => {
                        const isMe = m.senderRole !== 'SUPER_ADMIN'
                        return (
                          <div
                            key={m._id}
                            className={`rounded-lg p-3 text-xs space-y-1.5 max-w-[88%] ${
                              isMe ? 'ml-auto bg-primary/10 border border-primary/20' : 'bg-muted border'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-semibold">
                                {m.senderName} {m.senderRole === 'SUPER_ADMIN' ? '(Super Admin)' : ''}
                              </span>
                              <span className="text-[10px] text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="whitespace-pre-wrap">{m.body}</p>
                            {m.attachments?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {m.attachments.map((att: any, idx: number) => (
                                  <a key={idx} href={att.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border rounded px-2 py-0.5 text-primary hover:underline text-[11px]">
                                    <FileText className="h-3 w-3" /> {att.title}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="border-t pt-3 space-y-2">
                      <Textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a message to the Super Admin team..."
                        className="text-xs"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 border rounded cursor-pointer hover:bg-muted text-xs">
                            {uploadingFile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
                            Attach File
                            <input type="file" accept="image/*,.pdf,.txt" className="hidden" onChange={handleUploadAttachment} disabled={uploadingFile} />
                          </label>
                          {replyAttachments.map((a, idx) => (
                            <Badge key={idx} variant="secondary" className="text-[11px]">{a.title}</Badge>
                          ))}
                        </div>
                        <Button size="sm" onClick={sendReply} disabled={sendingReply || !replyText.trim()} className="gap-1.5">
                          {sendingReply ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          Send Reply
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3: Notification Preferences */}
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notification Preferences</CardTitle>
              <CardDescription className="text-xs">Control which in-app and email alerts you receive across CortexAI.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {prefs ? (
                <>
                  <div className="flex items-center justify-between border rounded-lg p-3">
                    <div>
                      <p className="font-semibold">In-App Notifications</p>
                      <p className="text-muted-foreground">Receive alerts inside CortexAI notification bell and center.</p>
                    </div>
                    <Switch checked={Boolean(prefs.inAppEnabled)} onCheckedChange={(v) => setPrefs({ ...prefs, inAppEnabled: v })} />
                  </div>
                  <div className="flex items-center justify-between border rounded-lg p-3">
                    <div>
                      <p className="font-semibold">Email Notifications</p>
                      <p className="text-muted-foreground">Send critical Super Admin replies and campaign alerts by email when configured.</p>
                    </div>
                    <Switch checked={Boolean(prefs.emailEnabled)} onCheckedChange={(v) => setPrefs({ ...prefs, emailEnabled: v })} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Budget Alert Threshold (%)</Label>
                      <Input
                        type="number"
                        min={10}
                        max={100}
                        value={prefs.budgetAlertThresholdPercent ?? 85}
                        onChange={(e) => setPrefs({ ...prefs, budgetAlertThresholdPercent: Number(e.target.value) })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Digest Frequency</Label>
                      <Select value={prefs.digestFrequency || 'realtime'} onValueChange={(v) => setPrefs({ ...prefs, digestFrequency: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="realtime">Real-Time</SelectItem>
                          <SelectItem value="daily">Daily Summary</SelectItem>
                          <SelectItem value="weekly">Weekly Summary</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Category Subscriptions (toggle off to mute)</Label>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {categories.map((cat) => {
                        const isMuted = Array.isArray(prefs.mutedCategories) && prefs.mutedCategories.includes(cat)
                        return (
                          <div key={cat} className="border rounded px-3 py-2 flex items-center justify-between">
                            <span className="capitalize">{cat.replace(/_/g, ' ')}</span>
                            <Switch checked={!isMuted} onCheckedChange={() => toggleMutedCategory(cat)} />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                  <Button onClick={savePreferences} disabled={savingPrefs}>
                    {savingPrefs ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                    Save Notification Preferences
                  </Button>
                </>
              ) : (
                <p className="text-muted-foreground">Loading preferences...</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Support Conversation Dialog */}
      <Dialog open={newConvOpen} onOpenChange={setNewConvOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Message Super Admin</DialogTitle>
            <DialogDescription>Open a dedicated communication thread tracked cleanly under your workspace.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div>
              <Label>Topic</Label>
              <Select value={newTopic} onValueChange={setNewTopic}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TOPIC_OPTIONS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Platform (optional)</Label>
              <Input value={newPlatform} onChange={(e) => setNewPlatform(e.target.value)} placeholder="e.g. google_ads, facebook, tiktok_ads" className="mt-1" />
            </div>
            <div>
              <Label>Subject *</Label>
              <Input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="Brief summary of your question or issue" className="mt-1" />
            </div>
            <div>
              <Label>Message *</Label>
              <Textarea rows={4} value={newBody} onChange={(e) => setNewBody(e.target.value)} placeholder="Describe the issue (never include passwords, OTPs, or OAuth tokens)..." className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewConvOpen(false)}>Cancel</Button>
            <Button onClick={createConversation} disabled={creatingConv}>
              {creatingConv && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Create Thread
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
