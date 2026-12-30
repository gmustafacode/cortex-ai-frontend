import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
} from 'date-fns'
import api from '@/lib/api'
import {
  detectBrowserTimeZone,
  formatInTimeZone,
  getDateKeyInTimeZone,
  getLocalParts,
  getStoredPreferredTimeZone,
  getUtcOffsetLabel,
  isValidTimeZone,
  setStoredPreferredTimeZone,
  zonedLocalToUtcIso,
} from '@/lib/timezone'
import { getPlatformLabel } from '@/lib/platforms'
import PlatformIcon from '@/components/PlatformIcon'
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
  Globe,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface CalEvent {
  id: string
  _id: string
  date: string
  timezone?: string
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
  published: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
  scheduled: 'bg-primary/15 border-primary/40 text-primary',
  pending: 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300',
  awaiting_approval: 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300',
  queued: 'bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300',
  uploading: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300',
  processing: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300',
  publishing: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300',
  retrying: 'bg-orange-500/15 border-orange-500/40 text-orange-700 dark:text-orange-300',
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
  const [timeZone, setTimeZone] = useState<string>(() => getStoredPreferredTimeZone())

  const loadEvents = () => {
    setLoading(true)
    api.get('/calendar')
      .then((res) => setEvents(res.data.events || res.data || []))
      .catch(() => toast.error('Failed to load calendar'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEvents()
    api.get('/preferences')
      .then((res) => {
        const data = res.data || {}
        const tz = data.timezoneConfigured && isValidTimeZone(data.timezone)
          ? data.timezone
          : detectBrowserTimeZone()
        setTimeZone(tz)
        setStoredPreferredTimeZone(tz)
      })
      .catch(() => {})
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
    events.forEach((e) => (e.platforms?.length ? e.platforms : [e.platform || '']).forEach((p) => p && p !== 'general' && set.add(p)))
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

  const todayKey = useMemo(() => getDateKeyInTimeZone(new Date(), timeZone), [timeZone])
  const nowParts = useMemo(() => getLocalParts(new Date(), timeZone), [timeZone])
  const nowHour = nowParts?.hour ?? new Date().getHours()

  const buildLocalSlotString = (day: Date, hour: number, minute = 0) => {
    const ymd = format(day, 'yyyy-MM-dd')
    return `${ymd}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  const openComposerAt = (day: Date, hour = 10) => {
    const localStr = buildLocalSlotString(day, hour, 0)
    navigate(`/dashboard/composer?scheduledFor=${encodeURIComponent(localStr)}&tz=${encodeURIComponent(timeZone)}`)
  }

  const handleDropOnTarget = async (day: Date, hour = 10) => {
    if (!dragEventId) return
    const dragged = events.find((e) => e._id === dragEventId)
    setDragEventId(null)
    if (!dragged || dragged.type !== 'scheduled') {
      toast.info('Only scheduled queue posts can be dragged to reschedule.')
      return
    }
    const localStr = buildLocalSlotString(day, hour, 0)
    const utcIso = zonedLocalToUtcIso(localStr, timeZone)
    if (!utcIso) return
    try {
      await api.patch(`/posts/scheduled/${dragged._id}/reschedule`, {
        scheduledAt: utcIso,
        timezone: timeZone,
      })
      toast.success(`Rescheduled to ${formatInTimeZone(utcIso, timeZone)} (${timeZone})`)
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

  const eventPlatform = (ev: CalEvent) => ev.platforms?.[0] || ev.platform || 'general'

  return (
    <div className="p-5 sm:p-6 space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Content Calendar</h1>
            <Badge variant="outline" className="gap-1 text-[11px] font-normal">
              <Globe className="h-3 w-3 text-primary" />
              {timeZone} ({getUtcOffsetLabel(timeZone)})
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            All times shown in {timeZone}. Click any slot to schedule or drag scheduled cards to reschedule.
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

          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => openComposerAt(anchorDate, 10)}>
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
              className="h-7 text-xs gap-1"
              onClick={() => setPlatformFilter(p)}
            >
              <PlatformIcon platform={p} className="h-3 w-3" />
              {getPlatformLabel(p)}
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

      {loading ? (
        <Skeleton className="h-[540px] w-full rounded-lg" />
      ) : view === 'week' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b bg-muted/40">
                <div className="p-2 text-[10px] font-mono text-muted-foreground text-center border-r">TIME</div>
                {weekDays.map((day) => {
                  const dayKey = format(day, 'yyyy-MM-dd')
                  const isToday = dayKey === todayKey
                  return (
                    <div key={dayKey} className={cn('p-2 text-center border-r last:border-r-0', isToday && 'bg-primary/10')}>
                      <p className="text-[11px] text-muted-foreground uppercase">{format(day, 'EEE')}</p>
                      <p className={cn('text-sm font-bold', isToday && 'text-primary')}>{format(day, 'd')}</p>
                    </div>
                  )
                })}
              </div>

              <div className="divide-y max-h-[640px] overflow-y-auto">
                {WEEK_HOURS.map((hr) => (
                  <div key={hr} className={cn('grid grid-cols-[64px_repeat(7,minmax(0,1fr))] min-h-[72px]', hr === nowHour && 'bg-primary/[0.03]')}>
                    <div className="p-2 text-[11px] font-mono text-muted-foreground border-r flex items-start justify-end">
                      {String(hr).padStart(2, '0')}:00
                    </div>
                    {weekDays.map((day) => {
                      const dayKey = format(day, 'yyyy-MM-dd')
                      const slotEvents = filteredEvents.filter((ev) => {
                        const parts = getLocalParts(ev.date, timeZone)
                        if (!parts) return false
                        const evKey = `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
                        return evKey === dayKey && parts.hour === hr
                      })
                      return (
                        <div
                          key={`${dayKey}-${hr}`}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleDropOnTarget(day, hr)}
                          onClick={() => slotEvents.length === 0 && openComposerAt(day, hr)}
                          className="border-r last:border-r-0 p-1 space-y-1 hover:bg-muted/30 transition-colors cursor-pointer group"
                        >
                          {slotEvents.map((ev) => {
                            const plt = eventPlatform(ev)
                            return (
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
                                <div className="flex items-center justify-between gap-1 font-semibold text-[9px]">
                                  <span className="flex items-center gap-1 truncate">
                                    <PlatformIcon platform={plt} className="h-2.5 w-2.5 shrink-0" />
                                    {getPlatformLabel(plt)}
                                  </span>
                                  <span>{formatInTimeZone(ev.date, timeZone, { month: undefined, day: undefined, year: undefined, hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                                </div>
                                <p className="truncate font-medium">{ev.title || '(No text)'}</p>
                              </div>
                            )
                          })}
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
                const dayKey = format(day, 'yyyy-MM-dd')
                const dayEvents = filteredEvents.filter((e) => getDateKeyInTimeZone(e.date, timeZone) === dayKey)
                const isToday = dayKey === todayKey
                return (
                  <div
                    key={dayKey}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnTarget(day, 10)}
                    onClick={() => openComposerAt(day, 10)}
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
                        {formatInTimeZone(ev.date, timeZone, { month: undefined, day: undefined, year: undefined, hour: '2-digit', minute: '2-digit', hour12: false })} · {getPlatformLabel(eventPlatform(ev))} · {ev.title}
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
            {(() => {
              const anchorKey = format(anchorDate, 'yyyy-MM-dd')
              const dayEvents = filteredEvents
                .filter((e) => getDateKeyInTimeZone(e.date, timeZone) === anchorKey)
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
              if (dayEvents.length === 0) {
                return (
                  <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
                    <p>No posts scheduled for {format(anchorDate, 'EEEE, MMM d')} ({timeZone}).</p>
                    <Button size="sm" onClick={() => openComposerAt(anchorDate, 10)}>
                      <Plus className="h-3.5 w-3.5 mr-1.5" /> Schedule Post for This Day
                    </Button>
                  </div>
                )
              }
              return dayEvents.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => { setReviewUrl(null); setActiveEvent(ev) }}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3.5 hover:bg-muted/30 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="outline" className="gap-1 text-[10px]">
                        <PlatformIcon platform={eventPlatform(ev)} className="h-3 w-3" />
                        {(ev.platforms?.length ? ev.platforms : [ev.platform || 'general']).map(getPlatformLabel).join(', ')}
                      </Badge>
                      <span className="font-mono text-muted-foreground">
                        {formatInTimeZone(ev.date, timeZone, { month: undefined, day: undefined, year: undefined, hour: '2-digit', minute: '2-digit', hour12: true })} {timeZone}
                      </span>
                      <Badge variant="outline" className={STATUS_STYLE[ev.status] || STATUS_STYLE.draft}>{ev.status.replace('_', ' ')}</Badge>
                    </div>
                    <p className="text-sm font-medium truncate">{ev.contentText || ev.title}</p>
                  </div>
                </div>
              ))
            })()}
          </CardContent>
        </Card>
      )}

      {/* Post Inspector Dialog */}
      <Dialog open={Boolean(activeEvent)} onOpenChange={(o) => !o && setActiveEvent(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {activeEvent && (
                <>
                  <PlatformIcon platform={eventPlatform(activeEvent)} className="h-4 w-4" />
                  <span>{(activeEvent.platforms?.length ? activeEvent.platforms : [activeEvent.platform || 'general']).map(getPlatformLabel).join(', ')} Post</span>
                </>
              )}
              {activeEvent?.status && (
                <Badge variant="outline" className={STATUS_STYLE[activeEvent.status] || STATUS_STYLE.draft}>
                  {activeEvent.status.replace('_', ' ')}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs">
              <Clock className="h-3.5 w-3.5" />
              {activeEvent?.date ? `${formatInTimeZone(activeEvent.date, timeZone)} • ${timeZone} (${getUtcOffsetLabel(timeZone, activeEvent.date)})` : ''}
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
              {activeEvent && activeEvent.status !== 'published' && activeEvent.status !== 'cancelled' && (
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
