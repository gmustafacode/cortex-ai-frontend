import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MessageSquare, RefreshCw, Send, Lock, Loader2, FileText } from 'lucide-react'
import { toast } from 'sonner'

export function SuperAdminConversationsTab() {
  const [conversations, setConversations] = useState<any[]>([])
  const [reviewers, setReviewers] = useState<any[]>([])
  const [unreadTotal, setUnreadTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  const [selected, setSelected] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [replyBody, setReplyBody] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [sending, setSending] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (statusFilter !== 'all') qs.set('status', statusFilter)
      if (search.trim()) qs.set('search', search.trim())
      const res = await api.get(`/super-admin/conversations?${qs.toString()}`)
      setConversations(res.data?.conversations || [])
      setReviewers(res.data?.reviewers || [])
      setUnreadTotal(res.data?.totalUnreadByAdmin || 0)
    } catch {
      toast.error('Failed to load Super Admin conversations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const openThread = async (id: string) => {
    try {
      const res = await api.get(`/super-admin/conversations/${id}`)
      setSelected(res.data?.conversation || null)
      setMessages(res.data?.messages || [])
      load()
    } catch {
      toast.error('Failed to open conversation thread')
    }
  }

  const assignAdmin = async (adminId: string) => {
    if (!selected) return
    try {
      const res = await api.patch(`/super-admin/conversations/${selected._id}/assign`, { adminId })
      setSelected(res.data?.conversation)
      toast.success('Assignee updated')
      load()
    } catch {
      toast.error('Failed to assign admin')
    }
  }

  const updateStatus = async (status: string) => {
    if (!selected) return
    try {
      const res = await api.patch(`/super-admin/conversations/${selected._id}/status`, { status })
      setSelected(res.data?.conversation)
      toast.success(`Status updated to ${status}`)
      load()
    } catch {
      toast.error('Failed to update status')
    }
  }

  const sendMessage = async () => {
    if (!selected || !replyBody.trim()) return
    setSending(true)
    try {
      await api.post(`/super-admin/conversations/${selected._id}/messages`, {
        body: replyBody.trim(),
        visibility: isInternalNote ? 'internal_note' : 'public',
      })
      setReplyBody('')
      toast.success(isInternalNote ? 'Internal note recorded (hidden from user)' : 'Reply sent & user notified')
      await openThread(selected._id)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="md:col-span-1">
        <CardHeader className="space-y-2 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-indigo-600" /> Admin Conversations ({unreadTotal} unread)
            </CardTitle>
            <Button size="sm" variant="ghost" onClick={load} className="h-7 w-7 p-0">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Input
              placeholder="Search code or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-7 text-xs"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="awaiting_admin">Awaiting Admin</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="awaiting_user">Awaiting User</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[540px] overflow-y-auto">
          {loading ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-muted-foreground py-8 text-center">No support threads.</p>
          ) : (
            conversations.map((c) => (
              <button
                key={c._id}
                type="button"
                onClick={() => openThread(c._id)}
                className={`w-full text-left border rounded-lg p-2.5 text-xs space-y-1 ${
                  selected?._id === c._id ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20' : 'hover:bg-muted/40'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] font-semibold text-indigo-600">{c.conversationCode}</span>
                  {c.unreadByAdminCount > 0 && <Badge className="text-[10px] h-4 px-1.5">{c.unreadByAdminCount} new</Badge>}
                </div>
                <p className="font-semibold line-clamp-1">{c.subject}</p>
                <p className="text-[11px] text-muted-foreground truncate">{c.createdByEmail} · {c.workspaceName}</p>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="md:col-span-2">
        {!selected ? (
          <CardContent className="py-24 text-center text-xs text-muted-foreground">
            Select a conversation thread to inspect messages, assign an admin, post internal notes, or reply.
          </CardContent>
        ) : (
          <>
            <CardHeader className="pb-3 border-b space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{selected.subject}</CardTitle>
                  <CardDescription className="text-xs">
                    {selected.conversationCode} · {selected.createdByEmail} · Topic: {String(selected.topic).replace(/_/g, ' ')}
                    {selected.platform ? ` · ${selected.platform}` : ''}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={selected.assignedAdminId || ''} onValueChange={assignAdmin}>
                    <SelectTrigger className="w-44 h-7 text-xs"><SelectValue placeholder="Assign Admin" /></SelectTrigger>
                    <SelectContent>
                      {reviewers.map((r) => (
                        <SelectItem key={r._id} value={r._id}>{r.email}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selected.status} onValueChange={updateStatus}>
                    <SelectTrigger className="w-32 h-7 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['open', 'awaiting_admin', 'awaiting_user', 'resolved', 'closed'].map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {messages.map((m) => {
                  const internal = m.visibility === 'internal_note'
                  const isSuper = m.senderRole === 'SUPER_ADMIN'
                  return (
                    <div
                      key={m._id}
                      className={`rounded-lg p-3 text-xs space-y-1 max-w-[90%] ${
                        internal
                          ? 'ml-auto bg-amber-50 border border-amber-300 dark:bg-amber-950/30'
                          : isSuper
                            ? 'ml-auto bg-indigo-50 border border-indigo-200 dark:bg-indigo-950/20'
                            : 'bg-muted border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold flex items-center gap-1.5">
                          {internal && <Lock className="h-3 w-3 text-amber-600" />}
                          {m.senderName} ({m.senderRole})
                          {internal && <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-700">INTERNAL ONLY</Badge>}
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
                <div className="flex items-center justify-between">
                  <Label className="text-xs flex items-center gap-2 cursor-pointer">
                    <Switch checked={isInternalNote} onCheckedChange={setIsInternalNote} />
                    {isInternalNote ? (
                      <span className="text-amber-700 font-semibold flex items-center gap-1"><Lock className="h-3 w-3" /> Internal Note Mode (Hidden from user)</span>
                    ) : (
                      <span>User-Visible Public Reply</span>
                    )}
                  </Label>
                </div>
                <Textarea
                  rows={3}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={isInternalNote ? 'Write an internal note for Super Admins only...' : 'Write a reply visible to the workspace requester...'}
                  className="text-xs"
                />
                <div className="flex justify-end">
                  <Button size="sm" onClick={sendMessage} disabled={sending || !replyBody.trim()} className="gap-1.5">
                    {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    {isInternalNote ? 'Save Internal Note' : 'Send Public Reply'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
