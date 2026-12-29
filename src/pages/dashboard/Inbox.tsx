import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Inbox as InboxIcon, Bell, CheckCheck, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

interface NotificationItem {
  _id: string
  type: string
  title: string
  message: string
  severity: string
  read: boolean
  createdAt: string
}

interface Thread {
  _id: string
  platform: string
  authorName: string
  message: string
  status: string
}

export default function Inbox() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [threads, setThreads] = useState<Thread[]>([])
  const [replyMap, setReplyMap] = useState<Record<string, string>>({})

  const load = () => {
    api.get('/notifications').then((r) => setNotifications(r.data?.notifications || [])).catch(() => {})
    api.get('/inbox').then((r) => setThreads(r.data?.threads || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const markAllRead = async () => {
    await api.patch('/notifications/read-all')
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    toast.success('All notifications marked read')
  }

  const suggestReply = async (id: string) => {
    try {
      const res = await api.post(`/inbox/${id}/suggest-reply`)
      setReplyMap((prev) => ({ ...prev, [id]: res.data?.suggestion || '' }))
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'AI suggestion failed')
    }
  }

  const sendReply = async (id: string) => {
    const message = replyMap[id]?.trim()
    if (!message) return
    try {
      await api.post(`/inbox/${id}/reply`, { message })
      setReplyMap((prev) => ({ ...prev, [id]: '' }))
      toast.success('Reply saved')
      load()
    } catch {
      toast.error('Failed to save reply')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><InboxIcon className="h-6 w-6 text-primary" /> Inbox & Notifications</h1>
        <p className="text-sm text-muted-foreground">Monitor publishing alerts, account health, and customer comment threads.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notifications</CardTitle>
              <CardDescription>Real-time workspace alerts</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-4 w-4 mr-1" /> Read All</Button>
          </CardHeader>
          <CardContent className="space-y-2 max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            ) : notifications.map((n) => (
              <div key={n._id} className={`rounded-md border p-3 ${n.read ? 'opacity-70' : 'border-primary/40 bg-primary/5'}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{n.title}</p>
                  <Badge variant="outline">{n.severity}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{n.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Comment Threads</CardTitle>
            <CardDescription>Synced social comments & AI reply drafts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-96 overflow-y-auto">
            {threads.length === 0 ? (
              <p className="text-sm text-muted-foreground">No customer comments synced yet.</p>
            ) : threads.map((t) => (
              <div key={t._id} className="rounded-md border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{t.authorName}</span>
                  <Badge variant="outline">{t.platform}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{t.message}</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Write reply..."
                    value={replyMap[t._id] || ''}
                    onChange={(e) => setReplyMap((prev) => ({ ...prev, [t._id]: e.target.value }))}
                  />
                  <Button variant="outline" size="sm" onClick={() => suggestReply(t._id)}><Sparkles className="h-4 w-4" /></Button>
                  <Button size="sm" onClick={() => sendReply(t._id)}>Reply</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
