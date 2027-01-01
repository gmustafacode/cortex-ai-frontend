import React, { useMemo, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { getPlatformLabel, getPlatformMeta } from '@/lib/platforms'
import { CheckCircle2, AlertTriangle, Hash, Sparkles, Search, Wand2, ShieldCheck, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface SeoPanelProps {
    platform: string
    title?: string
    text: string
    description?: string
    hashtags?: string
    tags?: string
    onApplyTitle?: (title: string) => void
    onApplyText?: (text: string) => void
    onApplyHashtags?: (hashtags: string) => void
    onApplyTags?: (tags: string) => void
}

interface QualityCheck {
    label: string
    ok: boolean
    tip: string
}

export const ComposerSeoPanel: React.FC<SeoPanelProps> = ({
    platform,
    title = '',
    text,
    description = '',
    hashtags = '',
    tags = '',
    onApplyTitle,
    onApplyText,
    onApplyHashtags,
    onApplyTags,
}) => {
    const [keywords, setKeywords] = useState('')
    const [loading, setLoading] = useState<'seo' | 'hashtags' | 'refine' | 'moderate' | null>(null)
    const [seoResult, setSeoResult] = useState<any>(null)
    const [suggestedTags, setSuggestedTags] = useState<string[]>([])
    const [safetyNote, setSafetyNote] = useState<{ safe: boolean; summary: string } | null>(null)

    const bodyForCheck = platform === 'youtube' ? (description || text) : text
    const hashtagList = useMemo(
        () => (hashtags || '').match(/#[A-Za-z0-9_]+/g) || [],
        [hashtags]
    )

    const checks: QualityCheck[] = useMemo(() => {
        const len = bodyForCheck.trim().length
        const kwTokens = keywords.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean)
        const combined = `${title} ${bodyForCheck}`.toLowerCase()
        const kwMatched = kwTokens.length === 0 ? len >= 40 : kwTokens.some((k) => combined.includes(k))
        const firstLine = (bodyForCheck.trim().split('\n')[0] || '').trim()
        const hasCta = /\b(comment|share|subscribe|follow|save|learn|read|check|try|watch|click|dm|link|thoughts|what do you think)\b/i.test(bodyForCheck)

        if (platform === 'youtube') {
            return [
                { label: 'Searchable Title (20–70 chars)', ok: title.trim().length >= 20 && title.trim().length <= 70, tip: `${title.trim().length}/70 ideal chars` },
                { label: 'Rich Description (100+ chars)', ok: len >= 100, tip: `${len} chars written` },
                { label: 'Video Tags Added (3+)', ok: tags.split(',').filter((t) => t.trim()).length >= 3, tip: `${tags.split(',').filter((t) => t.trim()).length} tags` },
                { label: 'Target Keyword Included', ok: kwMatched, tip: kwTokens.length ? (kwMatched ? 'Found in title/desc' : 'Add target keyword') : 'Add optional keyword above' },
            ]
        }
        if (platform === 'instagram') {
            return [
                { label: 'Strong Hook Opening', ok: firstLine.length >= 15 && firstLine.length <= 125, tip: firstLine.length ? `${firstLine.length} char hook` : 'Add opening line' },
                { label: 'Discoverable Hashtags (3–15)', ok: hashtagList.length >= 3 && hashtagList.length <= 15, tip: `${hashtagList.length} hashtags` },
                { label: 'Clear Call-to-Action', ok: hasCta, tip: hasCta ? 'CTA detected' : 'Ask viewers to save/comment' },
                { label: 'Readable Caption Length', ok: len >= 40 && len <= 2200, tip: `${len}/2200 chars` },
            ]
        }
        if (platform === 'tiktok') {
            return [
                { label: 'Searchable Caption (25–300 chars)', ok: len >= 25 && len <= 300, tip: `${len} chars` },
                { label: 'Concise Hashtags (2–6)', ok: hashtagList.length >= 2 && hashtagList.length <= 6, tip: `${hashtagList.length} hashtags` },
                { label: 'Keyword Signal', ok: kwMatched, tip: kwMatched ? 'Keywords present' : 'Weave search phrase naturally' },
            ]
        }
        if (platform === 'linkedin') {
            return [
                { label: 'Executive Hook (first line)', ok: firstLine.length >= 20 && firstLine.length <= 150, tip: firstLine.length ? `${firstLine.length} chars` : 'Lead with insight' },
                { label: 'Substantive Structure (120+ chars)', ok: len >= 120 && len <= 3000, tip: `${len}/3000 chars` },
                { label: 'Industry Hashtags (2–5)', ok: hashtagList.length >= 2 && hashtagList.length <= 5, tip: `${hashtagList.length} hashtags` },
                { label: 'Conversation CTA', ok: hasCta, tip: hasCta ? 'Engagement cue found' : 'Invite perspective/comments' },
            ]
        }
        const meta = getPlatformMeta(platform)
        const dynamicChecks: QualityCheck[] = [
            { label: 'Engaging Opening / Hook', ok: firstLine.length >= 12, tip: firstLine.length ? `${firstLine.length} chars` : 'Add opening line' },
            { label: `Within ${meta.label} Length (${meta.maxTextChars.toLocaleString()})`, ok: len >= 15 && len <= meta.maxTextChars, tip: `${len}/${meta.maxTextChars.toLocaleString()}` },
        ]
        if (meta.maxTitleChars) {
            dynamicChecks.push({ label: `SEO Title (<= ${meta.maxTitleChars} chars)`, ok: title.trim().length >= 8 && title.trim().length <= meta.maxTitleChars, tip: `${title.trim().length}/${meta.maxTitleChars}` })
        }
        if (meta.maxTagCount) {
            const tCount = tags.split(',').filter((t) => t.trim()).length
            dynamicChecks.push({ label: `Topic Tags (1–${meta.maxTagCount})`, ok: tCount >= 1 && tCount <= meta.maxTagCount, tip: `${tCount}/${meta.maxTagCount} tags` })
        } else if (meta.maxHashtags > 0) {
            dynamicChecks.push({ label: `Hashtags (<= ${meta.maxHashtags})`, ok: hashtagList.length >= 1 && hashtagList.length <= meta.maxHashtags, tip: `${hashtagList.length} hashtags` })
        }
        if (meta.maxTextChars >= 400) {
            dynamicChecks.push({ label: 'Clear Call-to-Action', ok: hasCta, tip: hasCta ? 'CTA found' : 'Invite response / click' })
        }
        return dynamicChecks
    }, [platform, title, bodyForCheck, hashtagList.length, tags, keywords])

    const score = checks.length ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0

    const runSeo = async () => {
        const subject = (title || bodyForCheck || '').trim()
        if (!subject) {
            toast.error('Enter a topic, title, or draft first to generate SEO recommendations.')
            return
        }
        setLoading('seo')
        try {
            const res = await api.post('/ai/seo', {
                topic: subject,
                platform,
                keywords: keywords.split(',').map((k) => k.trim()).filter(Boolean),
            })
            setSeoResult(res.data?.seo || null)
            toast.success(`SEO suggestions ready for ${getPlatformLabel(platform)}`)
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'AI SEO assistant unavailable. Check AI provider settings.')
        } finally {
            setLoading(null)
        }
    }

    const runHashtags = async () => {
        const subject = (title || bodyForCheck || keywords).trim()
        if (!subject) {
            toast.error('Write a short draft or target keyword first.')
            return
        }
        setLoading('hashtags')
        try {
            const count = platform === 'linkedin' ? 5 : platform === 'tiktok' ? 6 : 10
            const res = await api.post('/ai/hashtags', { topic: subject, platform, count })
            const list: string[] = Array.isArray(res.data?.hashtags) ? res.data.hashtags : []
            setSuggestedTags(list)
            toast.success(`Generated ${list.length} ${getPlatformLabel(platform)} hashtags`)
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Hashtag suggestion failed.')
        } finally {
            setLoading(null)
        }
    }

    const runRefine = async () => {
        if (!bodyForCheck.trim()) {
            toast.error('Write a draft caption/description first.')
            return
        }
        setLoading('refine')
        try {
            const res = await api.post('/ai/refine', {
                content: bodyForCheck,
                platform,
                instruction: `Improve clarity, hook, discoverability, and formatting for ${getPlatformLabel(platform)}. Keep claims factual and do not invent statistics.`,
            })
            const refined = res.data?.refinedContent || res.data?.content || res.data?.text
            if (refined && onApplyText) {
                onApplyText(refined)
                toast.success(`Applied refined ${getPlatformLabel(platform)} copy`)
            } else {
                toast.error('AI returned no refined content.')
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Refine failed.')
        } finally {
            setLoading(null)
        }
    }

    const runModerate = async () => {
        const sample = `${title}\n${bodyForCheck}`.trim()
        if (!sample) {
            toast.error('Nothing to check yet.')
            return
        }
        setLoading('moderate')
        try {
            const res = await api.post('/ai/moderate', { content: sample, platform })
            const safe = res.data?.isSafe !== false && res.data?.flagged !== true
            const summary = res.data?.reason || res.data?.message || (safe ? 'Content passes safety & policy checks.' : 'Review recommended before publishing.')
            setSafetyNote({ safe, summary })
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Quality check failed.')
        } finally {
            setLoading(null)
        }
    }

    const appendHashtag = (tag: string) => {
        if (!onApplyHashtags) return
        const clean = tag.startsWith('#') ? tag : `#${tag.replace(/\s+/g, '')}`
        const current = (hashtags || '').trim()
        if (current.toLowerCase().includes(clean.toLowerCase())) return
        onApplyHashtags(current ? `${current} ${clean}` : clean)
    }

    return (
        <Card className="border bg-card">
            <CardHeader className="pb-2.5">
                <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm flex items-center gap-1.5">
                        <Search className="h-4 w-4 text-primary" />
                        SEO &amp; Content Quality ({getPlatformLabel(platform)})
                    </CardTitle>
                    <Badge
                        variant="outline"
                        className={cn(
                            'text-[11px] font-semibold',
                            score >= 75
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                : score >= 50
                                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                    : 'border-border text-muted-foreground'
                        )}
                    >
                        Readiness: {score}%
                    </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                    Improves structure and searchability using each platform&apos;s publishing best practices (does not guarantee views).
                </p>
            </CardHeader>
            <CardContent className="space-y-3">
                {/* Deterministic Quality Checklist */}
                <div className="space-y-1.5">
                    {checks.map((c) => (
                        <div key={c.label} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="flex items-center gap-1.5 text-foreground/90">
                                {c.ok
                                    ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    : <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                                {c.label}
                            </span>
                            <span className="text-muted-foreground shrink-0">{c.tip}</span>
                        </div>
                    ))}
                </div>

                {/* Target Keywords */}
                <Input
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="Target keywords (comma-separated, e.g. AI marketing, SaaS tips)"
                    className="h-8 text-xs bg-background"
                />

                {/* AI Action Buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                    <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={runSeo} disabled={loading !== null}>
                        {loading === 'seo' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                        SEO Suggestions
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={runHashtags} disabled={loading !== null}>
                        {loading === 'hashtags' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Hash className="h-3 w-3" />}
                        Suggest Hashtags
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={runRefine} disabled={loading !== null}>
                        {loading === 'refine' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                        Improve Copy
                    </Button>
                    <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={runModerate} disabled={loading !== null}>
                        {loading === 'moderate' ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                        Policy Check
                    </Button>
                </div>

                {/* Safety Notice */}
                {safetyNote && (
                    <div
                        className={cn(
                            'rounded-md border px-2.5 py-2 text-[11px]',
                            safetyNote.safe
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                        )}
                    >
                        {safetyNote.summary}
                    </div>
                )}

                {/* AI SEO Recommendations */}
                {seoResult && (
                    <div className="rounded-lg border bg-muted/30 p-2.5 space-y-2 text-[11px]">
                        {seoResult.title && (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">Suggested Title</span>
                                    {onApplyTitle && (
                                        <Button type="button" size="sm" variant="ghost" className="h-5 px-1.5 text-[10px]" onClick={() => onApplyTitle(seoResult.title)}>
                                            Apply
                                        </Button>
                                    )}
                                </div>
                                <p className="text-muted-foreground">{seoResult.title}</p>
                            </div>
                        )}
                        {seoResult.longDescription && (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">Suggested Description</span>
                                    {onApplyText && (
                                        <Button type="button" size="sm" variant="ghost" className="h-5 px-1.5 text-[10px]" onClick={() => onApplyText(seoResult.longDescription)}>
                                            Apply
                                        </Button>
                                    )}
                                </div>
                                <p className="text-muted-foreground">{seoResult.longDescription}</p>
                            </div>
                        )}
                        {Array.isArray(seoResult.tags) && seoResult.tags.length > 0 && onApplyTags && (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">Suggested Tags</span>
                                    <Button type="button" size="sm" variant="ghost" className="h-5 px-1.5 text-[10px]" onClick={() => onApplyTags(seoResult.tags.join(', '))}>
                                        Apply All
                                    </Button>
                                </div>
                                <p className="text-muted-foreground">{seoResult.tags.join(', ')}</p>
                            </div>
                        )}
                        {Array.isArray(seoResult.hashtags) && seoResult.hashtags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                                {seoResult.hashtags.map((tag: string) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => appendHashtag(tag)}
                                        className="px-1.5 py-0.5 rounded border border-border bg-background hover:bg-muted text-[10px] inline-flex items-center gap-0.5"
                                    >
                                        <Plus className="h-2.5 w-2.5" />
                                        {tag.startsWith('#') ? tag : `#${tag}`}
                                    </button>
                                ))}
                            </div>
                        )}
                        {Array.isArray(seoResult.recommendations) && seoResult.recommendations.length > 0 && (
                            <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                                {seoResult.recommendations.map((tip: string, i: number) => (
                                    <li key={i}>{tip}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {/* Hashtag Pills */}
                {suggestedTags.length > 0 && (
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-foreground">Click hashtags to append</span>
                            {onApplyHashtags && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 px-1.5 text-[10px]"
                                    onClick={() => suggestedTags.forEach(appendHashtag)}
                                >
                                    Add All
                                </Button>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {suggestedTags.map((tag) => (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => appendHashtag(tag)}
                                    className="px-2 py-0.5 rounded-full border border-primary/30 bg-primary/5 hover:bg-primary/15 text-[10px] text-primary"
                                >
                                    {tag.startsWith('#') ? tag : `#${tag}`}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

export default ComposerSeoPanel
