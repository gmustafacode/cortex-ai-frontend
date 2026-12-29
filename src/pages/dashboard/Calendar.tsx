import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  setHours,
  setMinutes,
} from 'date-fns'
import api from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  CheckCircle2,
  Send,
  Share2,
  XCircle,
  Clock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface CalEvent {
  id: string
  _id: string
  date: string
  title: string
  contentText?: string
  status: string
  approvalStatus?: string
  postType?: string
  mediaUrl?: string | null
  platform?: string
  platforms: string[]
  type: 'scheduled' | 'standard' | 'linkedin'
}

const WEEK_HOURS = Array.from({ length: 16 }, (_, idx) => idx + 7) // 07:00 .. 22:00

const STATUS_STYLE: Record<string, string> = {
  published: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400',
  scheduled: 'bg-primary/15 border-primary/40 text-primary',
  pending: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
  awaiting_approval: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
  queued: 'bg-sky-500/15 border-sky-500/40 text-sky-400',
  failed: 'bg-destructive/15 border-destructive/40 text-destructive',
  needs_action: 'bg-destructive/15 border-destructive/40 text-destructive',
  draft: 'bg-muted border-border text-muted-foreground',
  cancelled: 'bg-muted/60 border-border text-muted-foreground line-through',
}

export default function Calendar() {
  const navigate = useNavigate()
  const [view, setView] = useState<'week' | 'month' | 'day'>('week')
  const [anchorDate, setAnchorDate] = useState(new Date())
  const [events, setEvents] = useState<CalEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [platformFilter, setPlatformFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [activeEvent, setActiveEvent] = useState<CalEvent | null>(null)
  const [dragEventId, setDragEventId] = useState<string | null>(null)
  const [reviewUrl, setReviewUrl] = useState<string | null>(null)

  const loadEvents = () => {
    setLoading(true)
    api.get('/calendar')
      .then((res) => setEvents(res.data.events || res.data || []))
      .catch(() => toast.error('Failed to load calendar'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEvents()
  }, [])

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const plats = ev.platforms?.length ? ev.platforms : [ev.platform || '']
      if (platformFilter !== 'all' && !plats.includes(platformFilter)) return false
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false
      return true
    })
  }, [events, platformFilter, statusFilter])

  const allPlatforms = useMemo(() => {
    const set = new Set<string>()
    events.forEach((e) => (e.platforms?.length ? e.platforms : [e.platform || '']).forEach((p) => p && set.add(p)))
    return Array.from(set)
  }, [events])

  const stepPeriod = (dir: -1 | 1) => {
    if (view === 'month') setAnchorDate((d) => (dir === 1 ? addMonths(d, 1) : subMonths(d, 1)))
    else if (view === 'week') setAnchorDate((d) => (dir === 1 ? addWeeks(d, 1) : subWeeks(d, 1)))
    else setAnchorDate((d) => (dir === 1 ? addDays(d, 1) : subDays(d, 1)))
  }

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate, { weekStartsOn: 1 })
    const end = endOfWeek(anchorDate, { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [anchorDate])

  const monthDays = useMemo(() => {
    return eachDayOfInterval({ start: startOfMonth(anchorDate), end: endOfMonth(anchorDate) })
  }, [anchorDate])

  const firstDayOffset = useMemo(() => {
    const day = startOfMonth(anchorDate).getDay()
    return day === 0 ? 6 : day - 1
  }, [anchorDate])

  const openComposerAt = (targetDate: Date) => {
    const localIso = format(targetDate, "yyyy-MM-dd'T'HH:mm")
    navigate(`/dashboard/composer?scheduledFor=${encodeURIComponent(localIso)}`)
  }

  const handleDropOnTarget = async (targetDate: Date) => {
    if (!dragEventId) return
    const dragged = events.find((e) => e._id === dragEventId)
    setDragEventId(null)
    if (!dragged || dragged.type !== 'scheduled') {
      toast.info('Only scheduled queue posts can be dragged to reschedule.')
      return
    }
    try {
      await api.patch(`/posts/scheduled/${dragged._id}/reschedule`, {
        scheduledAt: targetDate.toISOString(),
      })
      toast.success(`Rescheduled to ${format(targetDate, 'MMM d, HH:mm')}`)
      loadEvents()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Reschedule failed')
    }
  }

  const approvePost = async (id: string) => {
    try {
      await api.patch(`/posts/scheduled/${id}/approve`)
      toast.success('Post approved for publishing')
      setActiveEvent(null)
      loadEvents()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Approval failed')
    }
  }

  const publishNow = async (id: string) => {
    try {
      await api.post(`/posts/${id}/publish`)
      toast.success('Published now')
      setActiveEvent(null)
      loadEvents()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Publish failed')
    }
  }

  const duplicatePost = async (id: string) => {
    try {
      await api.post(`/posts/${id}/duplicate`)
      toast.success('Post duplicated as draft')
      setActiveEvent(null)
      loadEvents()
    } catch {
      toast.error('Duplicate failed')
    }
  }

  const cancelPost = async (id: string) => {
    try {
      await api.patch(`/posts/scheduled/${id}/cancel`)
      toast.success('Scheduled post cancelled')
      setActiveEvent(null)
      loadEvents()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Cancel failed')
    }
  }

  const createReviewLink = async (id: string) => {
    try {
      const res = await api.post(`/posts/${id}/review-link`, { expiresInHours: 72 })
      setReviewUrl(res.data?.reviewUrl || null)
      toast.success('Client approval link created')
    } catch {
      toast.error('Only scheduled posts support shareable review links')
    }
  }

  const nowHour = new Date().getHours()

  return (
    <div className="p-5 sm:p-6 space-y-4 max-w-[1440px] mx-auto">
      {/* Studio Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content Calendar</h1>
          <p className="text-xs text-muted-foreground">
            Click any slot to create a post, or drag scheduled cards across dates to reschedule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border bg-card p-0.5 text-xs">
            {(['week', 'month', 'day'] as const).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={view === m ? 'default' : 'ghost'}
                className="h-7 px-2.5 text-xs capitalize"
                onClick={() => setView(m)}
              >
                {m}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md border bg-card px-1.5 py-0.5">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => stepPeriod(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs font-medium" onClick={() => setAnchorDate(new Date())}>
              Today
            </Button>
            <span className="text-xs font-semibold px-2 min-w-[130px] text-center">
              {view === 'month'
                ? format(anchorDate, 'MMMM yyyy')
                : view === 'week'
                  ? `${format(weekDays[0], 'MMM d')} – ${format(weekDays[6], 'MMM d, yyyy')}`
                  : format(anchorDate, 'EEEE, MMM d, yyyy')}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => stepPeriod(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => openComposerAt(setMinutes(setHours(anchorDate, 10), 0))}>
            <Plus className="h-3.5 w-3.5" /> Schedule Post
          </Button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant={platformFilter === 'all' ? 'secondary' : 'ghost'} className="h-7 text-xs" onClick={() => setPlatformFilter('all')}>
            All Channels
          </Button>
          {allPlatforms.map((p) => (
            <Button
              key={p}
              size="sm"
              variant={platformFilter === p ? 'secondary' : 'ghost'}
              className="h-7 text-xs capitalize"
              onClick={() => setPlatformFilter(p)}
            >
              {p}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['all', 'scheduled', 'awaiting_approval', 'published', 'failed'].map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? 'secondary' : 'ghost'}
              className="h-7 text-[11px] capitalize"
              onClick={() => setStatusFilter(st)}
            >
              {st.replace('_', ' ')}
            </Button>
          ))}
        </div>
      </div>

      {/* Calendar Canvas */}
      {loading ? (
        <Skeleton className="h-[540px] w-full rounded-lg" />
      ) : view === 'week' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              {/* Day Headers */}
              <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b bg-muted/40">
                <div className="p-2 text-[10px] font-mono text-muted-foreground text-center border-r">TIME</div>
                {weekDays.map((day) => {
                  const isToday = isSameDay(day, new Date())
                  return (
                    <div key={day.toISOString()} className={cn('p-2 text-center border-r last:border-r-0', isToday && 'bg-primary/10')}>
                      <p className="text-[11px] text-muted-foreground uppercase">{format(day, 'EEE')}</p>
                      <p className={cn('text-sm font-bold', isToday && 'text-primary')}>{format(day, 'd')}</p>
                    </div>
                  )
                })}
              </div>

              {/* Hour Grid */}
              <div className="divide-y max-h-[640px] overflow-y-auto">
                {WEEK_HOURS.map((hr) => (
                  <div key={hr} className={cn('grid grid-cols-[64px_repeat(7,minmax(0,1fr))] min-h-[72px]', hr === nowHour && 'bg-primary/[0.03]')}>
                    <div className="p-2 text-[11px] font-mono text-muted-foreground border-r flex items-start justify-end">
                      {String(hr).padStart(2, '0')}:00
                    </div>
                    {weekDays.map((day) => {
                      const slotDate = setMinutes(setHours(day, hr), 0)
                      const slotEvents = filteredEvents.filter((ev) => {
                        const d = new Date(ev.date)
                        return isSameDay(d, day) && d.getHours() === hr
                      })
                      return (
                        <div
                          key={`${day.toISOString()}-${hr}`}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleDropOnTarget(slotDate)}
                          onClick={() => slotEvents.length === 0 && openComposerAt(slotDate)}
                          className="border-r last:border-r-0 p-1 space-y-1 hover:bg-muted/30 transition-colors cursor-pointer group"
                        >
                          {slotEvents.map((ev) => (
                            <div
                              key={ev.id}
                              draggable={ev.type === 'scheduled'}
                              onDragStart={(e) => {
                                e.stopPropagation()
                                setDragEventId(ev._id)
                              }}
                              onClick={(e) => {
                                e.stopPropagation()
                                setReviewUrl(null)
                                setActiveEvent(ev)
                              }}
                              className={cn(
                                'rounded border px-2 py-1 text-[11px] cursor-pointer space-y-0.5',
                                STATUS_STYLE[ev.status] || STATUS_STYLE.draft
                              )}
                            >
                              <div className="flex items-center justify-between gap-1 font-semibold uppercase text-[9px]">
                                <span>{ev.platforms?.[0] || ev.platform}</span>
                                <span>{format(new Date(ev.date), 'HH:mm')}</span>
                              </div>
                              <p className="truncate font-medium">{ev.title || '(No text)'}</p>
                            </div>
                          ))}
                          {slotEvents.length === 0 && (
                            <div className="opacity-0 group-hover:opacity-100 h-full flex items-center justify-center text-[10px] text-muted-foreground">
                              + Add
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      ) : view === 'month' ? (
        <Card>
          <CardContent className="p-0 overflow-hidden rounded-lg">
            <div className="grid grid-cols-7 border-b bg-muted/40">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2 border-r last:border-r-0">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`pad-${i}`} className="min-h-[110px] bg-muted/20" />
              ))}
              {monthDays.map((day) => {
                const dayEvents = filteredEvents.filter((e) => isSameDay(new Date(e.date), day))
                const isToday = isSameDay(day, new Date())
                return (
                  <div
                    key={day.toISOString()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnTarget(setMinutes(setHours(day, 10), 0))}
                    onClick={() => openComposerAt(setMinutes(setHours(day, 10), 0))}
                    className={cn(
                      'min-h-[110px] p-2 hover:bg-muted/30 transition-colors cursor-pointer space-y-1',
                      !isSameMonth(day, anchorDate) && 'opacity-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'text-xs font-semibold inline-flex h-6 w-6 items-center justify-center rounded-full',
                          isToday && 'bg-primary text-primary-foreground'
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        draggable={ev.type === 'scheduled'}
                        onDragStart={(e) => {
                          e.stopPropagation()
                          setDragEventId(ev._id)
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          setReviewUrl(null)
                          setActiveEvent(ev)
                        }}
                        className={cn('text-[11px] px-1.5 py-0.5 rounded border truncate', STATUS_STYLE[ev.status] || STATUS_STYLE.draft)}
                      >
                        {format(new Date(ev.date), 'HH:mm')} · {ev.platforms?.[0] || 'post'} · {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] text-muted-foreground pl-1">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 space-y-2.5">
            {filteredEvents.filter((e) => isSameDay(new Date(e.date), anchorDate)).length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
                <p>No posts scheduled for {format(anchorDate, 'EEEE, MMM d')}.</p>
                <Button size="sm" onClick={() => openComposerAt(setMinutes(setHours(anchorDate, 10), 0))}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" /> Schedule Post for This Day
                </Button>
              </div>
            ) : (
              filteredEvents
                .filter((e) => isSameDay(new Date(e.date), anchorDate))
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                .map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => { setReviewUrl(null); setActiveEvent(ev) }}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3.5 hover:bg-muted/30 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className="uppercase text-[10px]">{ev.platforms?.join(', ')}</Badge>
                        <span className="font-mono text-muted-foreground">{format(new Date(ev.date), 'HH:mm')}</span>
                        <Badge variant="outline" className={STATUS_STYLE[ev.status] || STATUS_STYLE.draft}>{ev.status}</Badge>
                      </div>
                      <p className="text-sm font-medium truncate">{ev.contentText || ev.title}</p>
                    </div>
                  </div>
                ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Post Inspector Dialog */}
      <Dialog open={Boolean(activeEvent)} onOpenChange={(o) => !o && setActiveEvent(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 capitalize">
              {activeEvent?.platforms?.join(', ')} Post
              {activeEvent?.status && (
                <Badge variant="outline" className={STATUS_STYLE[activeEvent.status] || STATUS_STYLE.draft}>
                  {activeEvent.status}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs">
              <Clock className="h-3.5 w-3.5" />
              {activeEvent?.date ? format(new Date(activeEvent.date), 'PPpp') : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-md border bg-muted/30 p-3 whitespace-pre-wrap text-xs max-h-52 overflow-auto">
              {activeEvent?.contentText || activeEvent?.title || '(No text content)'}
            </div>
            {activeEvent?.mediaUrl && (
              <p className="text-xs text-muted-foreground truncate">Media: {activeEvent.mediaUrl}</p>
            )}
            {reviewUrl && (
              <div className="rounded-md border bg-primary/10 p-2.5 text-xs space-y-1">
                <p className="font-medium">Client Review Link (72h):</p>
                <code className="block break-all">{reviewUrl}</code>
              </div>
            )}
          </div>
          <DialogFooter className="flex flex-wrap gap-2 sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {activeEvent?.type === 'scheduled' && activeEvent.status === 'awaiting_approval' && (
                <Button size="sm" onClick={() => approvePost(activeEvent._id)} className="gap-1 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </Button>
              )}
              {activeEvent && activeEvent.status !== 'published' && (
                <Button size="sm" onClick={() => publishNow(activeEvent._id)} className="gap-1 text-xs">
                  <Send className="h-3.5 w-3.5" /> Publish Now
                </Button>
              )}
              {activeEvent?.type === 'scheduled' && (
                <Button size="sm" variant="outline" onClick={() => createReviewLink(activeEvent._id)} className="gap-1 text-xs">
                  <Share2 className="h-3.5 w-3.5" /> Review Link
                </Button>
              )}
            </div>
            <div className="flex gap-1.5">
              {activeEvent && (
                <Button size="sm" variant="outline" onClick={() => duplicatePost(activeEvent._id)} className="gap-1 text-xs">
                  <Copy className="h-3.5 w-3.5" /> Duplicate
                </Button>
              )}
              {activeEvent?.type === 'scheduled' && activeEvent.status !== 'published' && activeEvent.status !== 'cancelled' && (
                <Button size="sm" variant="destructive" onClick={() => cancelPost(activeEvent._id)} className="gap-1 text-xs">
                  <XCircle className="h-3.5 w-3.5" /> Cancel
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
