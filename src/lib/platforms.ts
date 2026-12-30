export interface PlatformMeta {
    id: string;
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    accentClass: string;
    softBgClass: string;
    borderClass: string;
    dotColor: string;
    maxTextChars: number;
    maxTitleChars?: number;
    maxHashtags: number;
    maxMediaBytes: number;
    maxImageBytes?: number;
    maxDocumentBytes?: number;
    maxThumbnailBytes?: number;
    formats: string[];
    requiresMedia: boolean;
}

export const CORE_COMPOSER_PLATFORMS = ["facebook", "instagram", "youtube", "tiktok", "linkedin"] as const;
export type CoreComposerPlatform = (typeof CORE_COMPOSER_PLATFORMS)[number];

export const YOUTUBE_CATEGORIES = [
    { id: "1", label: "Film & Animation" },
    { id: "2", label: "Autos & Vehicles" },
    { id: "10", label: "Music" },
    { id: "15", label: "Pets & Animals" },
    { id: "17", label: "Sports" },
    { id: "19", label: "Travel & Events" },
    { id: "20", label: "Gaming" },
    { id: "22", label: "People & Blogs" },
    { id: "23", label: "Comedy" },
    { id: "24", label: "Entertainment" },
    { id: "25", label: "News & Politics" },
    { id: "26", label: "Howto & Style" },
    { id: "27", label: "Education" },
    { id: "28", label: "Science & Technology" },
    { id: "29", label: "Nonprofits & Activism" },
];

export const TIKTOK_PRIVACY_OPTIONS = [
    { value: "PUBLIC_TO_EVERYONE", label: "Public (Everyone)" },
    { value: "MUTUAL_FOLLOW_FRIENDS", label: "Friends (Mutual Followers)" },
    { value: "FOLLOWER_OF_CREATOR", label: "Followers Only" },
    { value: "SELF_ONLY", label: "Private (Only Me)" },
];

export const PLATFORM_META: Record<string, PlatformMeta> = {
    facebook: {
        id: "facebook",
        label: "Facebook",
        shortLabel: "FB",
        description: "Posts, images, videos, Reels & links to Facebook Pages.",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
        accentClass: "text-[#1877F2] dark:text-blue-400",
        softBgClass: "bg-blue-50/70 dark:bg-blue-950/35",
        borderClass: "border-blue-200 dark:border-blue-800/70",
        dotColor: "#1877F2",
        maxTextChars: 63206,
        maxHashtags: 30,
        maxMediaBytes: 1024 * 1024 * 1024,
        maxImageBytes: 10 * 1024 * 1024,
        formats: ["text", "image", "video", "reel", "article"],
        requiresMedia: false,
    },
    instagram: {
        id: "instagram",
        label: "Instagram",
        shortLabel: "IG",
        description: "Photos, videos, Reels & carousels for Business/Creator accounts.",
        badgeClass: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-500/30",
        accentClass: "text-[#E1306C] dark:text-pink-400",
        softBgClass: "bg-pink-50/70 dark:bg-pink-950/30",
        borderClass: "border-pink-200 dark:border-pink-800/70",
        dotColor: "#E1306C",
        maxTextChars: 2200,
        maxHashtags: 30,
        maxMediaBytes: 1024 * 1024 * 1024,
        maxImageBytes: 8 * 1024 * 1024,
        formats: ["image", "video", "reel", "carousel"],
        requiresMedia: true,
    },
    youtube: {
        id: "youtube",
        label: "YouTube",
        shortLabel: "YT",
        description: "Videos & Shorts with resumable upload, SEO metadata, thumbnail & playlists.",
        badgeClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
        accentClass: "text-[#FF0000] dark:text-red-400",
        softBgClass: "bg-red-50/70 dark:bg-red-950/30",
        borderClass: "border-red-200 dark:border-red-800/70",
        dotColor: "#FF0000",
        maxTextChars: 5000,
        maxTitleChars: 100,
        maxHashtags: 15,
        maxMediaBytes: 2 * 1024 * 1024 * 1024,
        maxThumbnailBytes: 2 * 1024 * 1024,
        formats: ["video", "short"],
        requiresMedia: true,
    },
    tiktok: {
        id: "tiktok",
        label: "TikTok",
        shortLabel: "TT",
        description: "Short-form videos & photos with privacy, comment, duet & stitch settings.",
        badgeClass: "bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-500/20 dark:text-zinc-200 dark:border-zinc-500/40",
        accentClass: "text-zinc-900 dark:text-zinc-100",
        softBgClass: "bg-zinc-50 dark:bg-zinc-900/60",
        borderClass: "border-zinc-200 dark:border-zinc-700",
        dotColor: "#111827",
        maxTextChars: 2200,
        maxTitleChars: 90,
        maxHashtags: 30,
        maxMediaBytes: 1024 * 1024 * 1024,
        maxImageBytes: 20 * 1024 * 1024,
        formats: ["video", "image"],
        requiresMedia: true,
    },
    linkedin: {
        id: "linkedin",
        label: "LinkedIn",
        shortLabel: "LI",
        description: "Professional text, images, videos, PDF documents & article links.",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
        accentClass: "text-[#0A66C2] dark:text-sky-400",
        softBgClass: "bg-sky-50/70 dark:bg-sky-950/35",
        borderClass: "border-sky-200 dark:border-sky-800/70",
        dotColor: "#0A66C2",
        maxTextChars: 3000,
        maxTitleChars: 200,
        maxHashtags: 15,
        maxMediaBytes: 200 * 1024 * 1024,
        maxImageBytes: 10 * 1024 * 1024,
        maxDocumentBytes: 100 * 1024 * 1024,
        formats: ["text", "image", "video", "document", "article"],
        requiresMedia: false,
    },
    x: {
        id: "x",
        label: "X",
        shortLabel: "X",
        description: "Short-form posts & images on X (Twitter).",
        badgeClass: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-500/40",
        accentClass: "text-slate-900 dark:text-slate-100",
        softBgClass: "bg-slate-50 dark:bg-slate-900/60",
        borderClass: "border-slate-200 dark:border-slate-700",
        dotColor: "#0F172A",
        maxTextChars: 280,
        maxHashtags: 10,
        maxMediaBytes: 5 * 1024 * 1024,
        formats: ["text", "image"],
        requiresMedia: false,
    },
    threads: {
        id: "threads",
        label: "Threads",
        shortLabel: "TH",
        description: "Conversational text, images & short videos on Threads.",
        badgeClass: "bg-neutral-100 text-neutral-800 border-neutral-300 dark:bg-neutral-500/20 dark:text-neutral-200 dark:border-neutral-500/40",
        accentClass: "text-neutral-900 dark:text-neutral-100",
        softBgClass: "bg-neutral-50 dark:bg-neutral-900/60",
        borderClass: "border-neutral-200 dark:border-neutral-700",
        dotColor: "#171717",
        maxTextChars: 500,
        maxHashtags: 10,
        maxMediaBytes: 100 * 1024 * 1024,
        formats: ["text", "image", "video"],
        requiresMedia: false,
    },
};

export function normalizePlatformId(platform?: string | null): string {
    const clean = String(platform || "").trim().toLowerCase();
    if (clean === "twitter") return "x";
    if (clean === "yt") return "youtube";
    if (clean === "ig") return "instagram";
    if (clean === "fb") return "facebook";
    if (clean === "li") return "linkedin";
    return clean;
}

export function getPlatformMeta(platform?: string | null): PlatformMeta {
    const id = normalizePlatformId(platform);
    if (PLATFORM_META[id]) return PLATFORM_META[id];
    const label = !id || id === "general"
        ? "Unspecified Platform"
        : id.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
        id: id || "unspecified",
        label,
        shortLabel: label.slice(0, 2).toUpperCase(),
        description: `Publish to ${label}.`,
        badgeClass: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
        accentClass: "text-violet-600 dark:text-violet-400",
        softBgClass: "bg-violet-50/70 dark:bg-violet-950/30",
        borderClass: "border-violet-200 dark:border-violet-800/70",
        dotColor: "#7C3AED",
        maxTextChars: 3000,
        maxHashtags: 20,
        maxMediaBytes: 100 * 1024 * 1024,
        formats: ["text", "image", "video"],
        requiresMedia: false,
    };
}

export function getPlatformLabel(platform?: string | null): string {
    return getPlatformMeta(platform).label;
}

export function getPublicationLabel(platform?: string | null): string {
    const label = getPlatformLabel(platform);
    return label === "Unspecified Platform" ? "Publication (Platform unspecified)" : `Publication to ${label}`;
}

export function getPlatformPostUrl(
    platform?: string | null,
    externalPostId?: string | null,
    options?: { isShort?: boolean; postType?: string }
): string | null {
    if (!externalPostId) return null;
    const id = String(externalPostId).trim();
    if (!id) return null;
    if (/^https?:\/\//i.test(id)) return id;

    const plt = normalizePlatformId(platform);
    const shortFlag = Boolean(options?.isShort) || ["short", "shorts"].includes(String(options?.postType || "").toLowerCase());

    switch (plt) {
        case "youtube":
            return shortFlag
                ? `https://www.youtube.com/shorts/${encodeURIComponent(id)}`
                : `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
        case "facebook":
            return `https://www.facebook.com/${encodeURIComponent(id)}`;
        case "linkedin":
            return `https://www.linkedin.com/feed/update/${id}`;
        case "x":
            return `https://x.com/i/web/status/${encodeURIComponent(id)}`;
        default:
            return null;
    }
}

export function formatBytes(bytes: number): string {
    if (!bytes || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}
