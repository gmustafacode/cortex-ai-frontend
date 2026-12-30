import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import PlatformIcon from '@/components/PlatformIcon'
import { getPlatformMeta } from '@/lib/platforms'
import { cn } from '@/lib/utils'
import { FileText, Globe, Heart, MessageCircle, Play, Repeat2, Send, Share2, ThumbsUp, Bookmark } from 'lucide-react'

export interface PreviewProps {
    platform: string
    accountName?: string
    accountHandle?: string
    postType: string
    text: string
    title?: string
    description?: string
    hashtags?: string
    linkUrl?: string
    mediaPreviewUrls: { url: string; kind: 'image' | 'video' | 'document'; name?: string }[]
    coverPreviewUrl?: string | null
    privacyStatus?: string
    isShort?: boolean
}

function mergeCaptionAndTags(text: string, hashtags?: string) {
    const cleanText = (text || '').trim()
    const cleanTags = (hashtags || '').trim()
    if (!cleanTags) return cleanText
    if (cleanText.includes(cleanTags)) return cleanText
    return cleanText ? `${cleanText}\n\n${cleanTags}` : cleanTags
}

export const ComposerPlatformPreview: React.FC<PreviewProps> = ({
    platform,
    accountName,
    accountHandle,
    postType,
    text,
    title,
    description,
    hashtags,
    linkUrl,
    mediaPreviewUrls,
    coverPreviewUrl,
    privacyStatus,
    isShort,
}) => {
    const meta = getPlatformMeta(platform)
    const bodyText = mergeCaptionAndTags(platform === 'youtube' ? (description || text) : text, hashtags)
    const firstMedia = mediaPreviewUrls[0]
    const displayName = accountName || `${meta.label} Account`
    const handle = accountHandle || `@${meta.label.toLowerCase().replace(/\s+/g, '')}`

    if (platform === 'youtube') {
        return (
            <Card className="overflow-hidden border bg-card">
                <div className="px-3 py-2 border-b bg-muted/40 flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                        <PlatformIcon platform="youtube" className="h-3.5 w-3.5 text-[#FF0000]" />
                        YouTube {isShort || postType === 'short' ? 'Short' : 'Video'} Preview
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize">{privacyStatus || 'public'}</Badge>
                </div>
                <CardContent className="p-0">
                    <div className={cn('relative bg-black flex items-center justify-center overflow-hidden', (isShort || postType === 'short') ? 'aspect-[9/14] max-h-72 mx-auto' : 'aspect-video')}>
                        {coverPreviewUrl ? (
                            <img src={coverPreviewUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
                        ) : firstMedia?.kind === 'video' ? (
                            <video src={firstMedia.url} className="w-full h-full object-cover opacity-85" muted />
                        ) : (
                            <div className="text-zinc-400 text-xs flex flex-col items-center gap-1.5">
                                <Play className="h-8 w-8 opacity-60" />
                                <span>Upload a video to preview</span>
                            </div>
                        )}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="h-11 w-11 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-lg">
                                <Play className="h-5 w-5 ml-0.5 fill-white" />
                            </div>
                        </div>
                    </div>
                    <div className="p-3 space-y-1.5">
                        <p className="text-sm font-semibold leading-snug line-clamp-2 text-foreground">
                            {title || text.split('\n')[0] || 'Your searchable YouTube title appears here'}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{displayName} · {privacyStatus || 'public'}</p>
                        <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-3">
                            {bodyText || 'SEO description, links, chapters, and #hashtags appear below the player.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (platform === 'tiktok') {
        return (
            <Card className="overflow-hidden border bg-card">
                <div className="px-3 py-2 border-b bg-muted/40 flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                        <PlatformIcon platform="tiktok" className="h-3.5 w-3.5" />
                        TikTok Preview
                    </span>
                    <Badge variant="outline" className="text-[10px]">{privacyStatus || 'PUBLIC_TO_EVERYONE'}</Badge>
                </div>
                <CardContent className="p-3 flex justify-center">
                    <div className="relative w-full max-w-[240px] aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-950 text-white border border-zinc-800 shadow-lg">
                        {coverPreviewUrl ? (
                            <img src={coverPreviewUrl} alt="TikTok cover" className="w-full h-full object-cover" />
                        ) : firstMedia?.kind === 'video' ? (
                            <video src={firstMedia.url} className="w-full h-full object-cover" muted />
                        ) : firstMedia?.kind === 'image' ? (
                            <img src={firstMedia.url} alt="TikTok photo" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs px-4 text-center">
                                Vertical 9:16 video or photo preview
                            </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-3 space-y-1">
                            <p className="text-xs font-semibold">{handle}</p>
                            <p className="text-[11px] leading-snug line-clamp-3 text-white/90">
                                {bodyText || 'Searchable TikTok caption & hashtags…'}
                            </p>
                        </div>
                        <div className="absolute right-2.5 bottom-16 flex flex-col items-center gap-3 text-white/90">
                            <Heart className="h-4 w-4" />
                            <MessageCircle className="h-4 w-4" />
                            <Bookmark className="h-4 w-4" />
                            <Share2 className="h-4 w-4" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (platform === 'instagram') {
        return (
            <Card className="overflow-hidden border bg-card">
                <div className="px-3 py-2 border-b bg-muted/40 flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                        <PlatformIcon platform="instagram" className="h-3.5 w-3.5 text-[#E1306C]" />
                        Instagram {postType === 'carousel' ? 'Carousel' : postType === 'reel' ? 'Reel' : 'Feed'} Preview
                    </span>
                    {mediaPreviewUrls.length > 1 && (
                        <Badge variant="outline" className="text-[10px]">1/{mediaPreviewUrls.length}</Badge>
                    )}
                </div>
                <CardContent className="p-0">
                    <div className="flex items-center gap-2 p-2.5">
                        <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 p-0.5">
                            <div className="h-full w-full rounded-full bg-card flex items-center justify-center text-[10px] font-bold">
                                {displayName.slice(0, 1).toUpperCase()}
                            </div>
                        </div>
                        <span className="text-xs font-semibold text-foreground">{handle.replace(/^@/, '')}</span>
                    </div>
                    <div className={cn('bg-black flex items-center justify-center overflow-hidden', postType === 'reel' ? 'aspect-[9/14] max-h-72 mx-auto' : 'aspect-square max-h-72 w-full')}>
                        {coverPreviewUrl && postType === 'reel' ? (
                            <img src={coverPreviewUrl} alt="Reel cover" className="w-full h-full object-cover" />
                        ) : firstMedia?.kind === 'video' ? (
                            <video src={firstMedia.url} className="w-full h-full object-cover" muted controls />
                        ) : firstMedia?.kind === 'image' ? (
                            <img src={firstMedia.url} alt="Instagram media" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-xs text-zinc-400">Image or video required for Instagram</span>
                        )}
                    </div>
                    <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-foreground">
                            <div className="flex items-center gap-3">
                                <Heart className="h-4 w-4" />
                                <MessageCircle className="h-4 w-4" />
                                <Send className="h-4 w-4" />
                            </div>
                            <Bookmark className="h-4 w-4" />
                        </div>
                        <p className="text-xs whitespace-pre-line line-clamp-4 text-foreground">
                            <span className="font-semibold mr-1">{handle.replace(/^@/, '')}</span>
                            {bodyText || 'Your caption and hashtags will appear here.'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // LinkedIn, Facebook, X, Threads, and extended channels
    return (
        <Card className="overflow-hidden border bg-card">
            <div className="px-3 py-2 border-b bg-muted/40 flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                    <PlatformIcon platform={platform} className={cn('h-3.5 w-3.5', meta.accentClass)} />
                    {meta.label} Preview
                </span>
                <span className="text-[10px] text-muted-foreground capitalize">{postType}</span>
            </div>
            <CardContent className="p-3.5 space-y-3">
                <div className="flex items-center gap-2.5">
                    <div className={cn('h-9 w-9 rounded-full flex items-center justify-center border text-xs font-bold', meta.badgeClass)}>
                        {displayName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            Just now · <Globe className="h-2.5 w-2.5" /> Public
                        </p>
                    </div>
                </div>

                <p className="text-xs whitespace-pre-line leading-relaxed text-foreground/95 line-clamp-6">
                    {bodyText || `Write your ${meta.label} post to see a live preview…`}
                </p>

                {firstMedia?.kind === 'image' && (
                    <div className="rounded-lg overflow-hidden border bg-muted/20">
                        <img src={firstMedia.url} alt="Post preview" className="w-full max-h-56 object-cover" />
                    </div>
                )}
                {firstMedia?.kind === 'video' && (
                    <div className="rounded-lg overflow-hidden border bg-black">
                        <video src={firstMedia.url} controls className="w-full max-h-56 object-contain" />
                    </div>
                )}
                {firstMedia?.kind === 'document' && (
                    <div className="rounded-lg border bg-muted/40 p-3 flex items-center gap-2.5 text-xs">
                        <FileText className="h-6 w-6 text-sky-600 dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                            <p className="font-semibold truncate">{title || firstMedia.name || 'PDF Document'}</p>
                            <p className="text-[10px] text-muted-foreground">Document attachment</p>
                        </div>
                    </div>
                )}

                {linkUrl && (
                    <div className="rounded-lg border bg-muted/30 p-2.5 text-xs space-y-0.5">
                        <p className="font-semibold text-foreground truncate">{title || linkUrl}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{linkUrl}</p>
                    </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" /> Like</span>
                    <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> Comment</span>
                    <span className="flex items-center gap-1"><Repeat2 className="h-3.5 w-3.5" /> Repost</span>
                    <span className="flex items-center gap-1"><Send className="h-3.5 w-3.5" /> Share</span>
                </div>
            </CardContent>
        </Card>
    )
}

export default ComposerPlatformPreview
