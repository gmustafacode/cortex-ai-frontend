export interface PlatformMeta {
    id: string;
    label: string;
    shortLabel: string;
    category?: string;
    authType?: string;
    description: string;
    badgeClass: string;
    accentClass: string;
    softBgClass: string;
    borderClass: string;
    dotColor: string;
    maxTextChars: number;
    maxTitleChars?: number;
    maxHashtags: number;
    maxTagCount?: number;
    maxMediaBytes: number;
    maxImageBytes?: number;
    maxDocumentBytes?: number;
    maxThumbnailBytes?: number;
    formats: string[];
    requiresMedia: boolean;
    targetIdLabel?: string;
    targetIdPlaceholder?: string;
    targetIdRequired?: boolean;
    supports?: {
        title?: boolean;
        description?: boolean;
        thumbnail?: boolean;
        hashtags?: boolean;
        tags?: boolean;
        links?: boolean;
        mentions?: boolean;
        altText?: boolean;
        pageSelect?: boolean;
        orgSelect?: boolean;
        category?: boolean;
        playlist?: boolean;
        privacy?: boolean;
        madeForKids?: boolean;
        commentToggle?: boolean;
        duetToggle?: boolean;
        stitchToggle?: boolean;
        documents?: boolean;
        targetId?: boolean;
        markdown?: boolean;
    };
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

const extStyle = (badgeClass: string, accentClass: string, softBgClass: string, borderClass: string, dotColor: string) => ({
    badgeClass,
    accentClass,
    softBgClass,
    borderClass,
    dotColor,
});

const indigoStyle = extStyle(
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
    "text-indigo-600 dark:text-indigo-400",
    "bg-indigo-50/70 dark:bg-indigo-950/30",
    "border-indigo-200 dark:border-indigo-800/70",
    "#4F46E5"
);
const orangeStyle = extStyle(
    "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30",
    "text-orange-600 dark:text-orange-400",
    "bg-orange-50/70 dark:bg-orange-950/30",
    "border-orange-200 dark:border-orange-800/70",
    "#EA580C"
);
const roseStyle = extStyle(
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
    "text-rose-600 dark:text-rose-400",
    "bg-rose-50/70 dark:bg-rose-950/30",
    "border-rose-200 dark:border-rose-800/70",
    "#E11D48"
);
const tealStyle = extStyle(
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30",
    "text-teal-600 dark:text-teal-400",
    "bg-teal-50/70 dark:bg-teal-950/30",
    "border-teal-200 dark:border-teal-800/70",
    "#0D9488"
);
const purpleStyle = extStyle(
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30",
    "text-purple-600 dark:text-purple-400",
    "bg-purple-50/70 dark:bg-purple-950/30",
    "border-purple-200 dark:border-purple-800/70",
    "#9333EA"
);
const cyanStyle = extStyle(
    "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
    "text-cyan-600 dark:text-cyan-400",
    "bg-cyan-50/70 dark:bg-cyan-950/30",
    "border-cyan-200 dark:border-cyan-800/70",
    "#0891B2"
);
const emeraldStyle = extStyle(
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    "text-emerald-600 dark:text-emerald-400",
    "bg-emerald-50/70 dark:bg-emerald-950/30",
    "border-emerald-200 dark:border-emerald-800/70",
    "#059669"
);
const neutralStyle = extStyle(
    "bg-neutral-100 text-neutral-800 border-neutral-300 dark:bg-neutral-500/20 dark:text-neutral-200 dark:border-neutral-500/40",
    "text-neutral-900 dark:text-neutral-100",
    "bg-neutral-50 dark:bg-neutral-900/60",
    "border-neutral-200 dark:border-neutral-700",
    "#262626"
);

export const PLATFORM_META: Record<string, PlatformMeta> = {
    facebook: {
        id: "facebook",
        label: "Facebook",
        shortLabel: "FB",
        category: "core",
        authType: "oauth2",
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
        supports: { title: false, description: false, thumbnail: false, hashtags: true, links: true, pageSelect: true },
    },
    instagram: {
        id: "instagram",
        label: "Instagram",
        shortLabel: "IG",
        category: "core",
        authType: "oauth2",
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
        supports: { title: false, description: false, thumbnail: true, hashtags: true, links: false, mentions: true, altText: true },
    },
    youtube: {
        id: "youtube",
        label: "YouTube",
        shortLabel: "YT",
        category: "core",
        authType: "oauth2",
        description: "Videos & Shorts with resumable upload, SEO metadata, thumbnail & playlists.",
        badgeClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
        accentClass: "text-[#FF0000] dark:text-red-400",
        softBgClass: "bg-red-50/70 dark:bg-red-950/30",
        borderClass: "border-red-200 dark:border-red-800/70",
        dotColor: "#FF0000",
        maxTextChars: 5000,
        maxTitleChars: 100,
        maxHashtags: 15,
        maxTagCount: 30,
        maxMediaBytes: 2 * 1024 * 1024 * 1024,
        maxThumbnailBytes: 2 * 1024 * 1024,
        formats: ["video", "short"],
        requiresMedia: true,
        supports: { title: true, description: true, thumbnail: true, hashtags: true, tags: true, category: true, playlist: true, privacy: true, madeForKids: true },
    },
    tiktok: {
        id: "tiktok",
        label: "TikTok",
        shortLabel: "TT",
        category: "core",
        authType: "oauth2",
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
        supports: { title: false, description: false, thumbnail: true, hashtags: true, privacy: true, commentToggle: true, duetToggle: true, stitchToggle: true },
    },
    linkedin: {
        id: "linkedin",
        label: "LinkedIn",
        shortLabel: "LI",
        category: "core",
        authType: "oauth2",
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
        supports: { title: true, description: true, thumbnail: false, hashtags: true, links: true, orgSelect: true, documents: true },
    },
    x: {
        id: "x",
        label: "X (Twitter)",
        shortLabel: "X",
        category: "core",
        authType: "oauth2",
        description: "Short-form posts & links on X (Twitter) via OAuth 2.0 PKCE.",
        ...neutralStyle,
        maxTextChars: 280,
        maxHashtags: 8,
        maxMediaBytes: 5 * 1024 * 1024,
        maxImageBytes: 5 * 1024 * 1024,
        formats: ["text", "image"],
        requiresMedia: false,
        supports: { hashtags: true, links: true },
    },
    threads: {
        id: "threads",
        label: "Threads",
        shortLabel: "TH",
        category: "core",
        authType: "oauth2",
        description: "Conversational text, images & short videos on Meta Threads.",
        ...neutralStyle,
        maxTextChars: 500,
        maxHashtags: 10,
        maxMediaBytes: 100 * 1024 * 1024,
        formats: ["text", "image", "video"],
        requiresMedia: false,
        supports: { hashtags: true, links: true },
    },
    reddit: {
        id: "reddit",
        label: "Reddit",
        shortLabel: "RD",
        category: "community",
        authType: "oauth2",
        description: "Submit self posts, links, images & discussions to target subreddits.",
        ...orangeStyle,
        maxTitleChars: 300,
        maxTextChars: 40000,
        maxHashtags: 0,
        maxMediaBytes: 50 * 1024 * 1024,
        formats: ["text", "article", "image", "video"],
        requiresMedia: false,
        targetIdLabel: "Subreddit (without r/)",
        targetIdPlaceholder: "e.g. SaaS, entrepreneur, webdev",
        targetIdRequired: true,
        supports: { title: true, links: true, targetId: true },
    },
    pinterest: {
        id: "pinterest",
        label: "Pinterest",
        shortLabel: "PI",
        category: "visual",
        authType: "oauth2",
        description: "Publish high-intent vertical image & video Pins with destination links.",
        ...roseStyle,
        maxTitleChars: 100,
        maxTextChars: 800,
        maxHashtags: 10,
        maxMediaBytes: 32 * 1024 * 1024,
        maxImageBytes: 20 * 1024 * 1024,
        formats: ["image", "video"],
        requiresMedia: true,
        targetIdLabel: "Board ID",
        targetIdPlaceholder: "Pinterest Board ID (auto-selected if synced or override)",
        targetIdRequired: true,
        supports: { title: true, hashtags: true, links: true, targetId: true },
    },
    bluesky: {
        id: "bluesky",
        label: "Bluesky",
        shortLabel: "BS",
        category: "microblog",
        authType: "app_password",
        description: "AT Protocol posts & images connected cleanly with Handle + App Password.",
        ...cyanStyle,
        maxTextChars: 300,
        maxHashtags: 8,
        maxMediaBytes: 50 * 1024 * 1024,
        maxImageBytes: 1024 * 1024,
        formats: ["text", "image", "video"],
        requiresMedia: false,
        supports: { hashtags: true, links: true, altText: true },
    },
    mastodon: {
        id: "mastodon",
        label: "Mastodon",
        shortLabel: "MA",
        category: "microblog",
        authType: "oauth2",
        description: "Fediverse statuses, images, videos & content warnings via OAuth 2.0.",
        ...indigoStyle,
        maxTextChars: 500,
        maxHashtags: 10,
        maxMediaBytes: 40 * 1024 * 1024,
        formats: ["text", "image", "video"],
        requiresMedia: false,
        targetIdLabel: "Content Warning (Optional)",
        targetIdPlaceholder: "Optional spoiler/summary warning",
        supports: { hashtags: true, links: true, privacy: true, targetId: true },
    },
    discord: {
        id: "discord",
        label: "Discord",
        shortLabel: "DC",
        category: "community",
        authType: "webhook",
        description: "Publish rich announcements & embedded images to Discord channels.",
        ...indigoStyle,
        maxTextChars: 2000,
        maxHashtags: 0,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["text", "image", "article"],
        requiresMedia: false,
        supports: { title: true, links: true },
    },
    slack: {
        id: "slack",
        label: "Slack",
        shortLabel: "SL",
        category: "community",
        authType: "oauth2",
        description: "Send formatted updates & announcements to workspace Slack channels.",
        ...purpleStyle,
        maxTextChars: 4000,
        maxHashtags: 0,
        maxMediaBytes: 50 * 1024 * 1024,
        formats: ["text", "image", "article"],
        requiresMedia: false,
        targetIdLabel: "Channel ID",
        targetIdPlaceholder: "e.g. C012AB34CD (optional if default saved)",
        targetIdRequired: false,
        supports: { title: true, links: true, targetId: true },
    },
    telegram: {
        id: "telegram",
        label: "Telegram",
        shortLabel: "TG",
        category: "messaging",
        authType: "bot_token",
        description: "Broadcast text, photos, videos & documents to Telegram channels/groups.",
        ...cyanStyle,
        maxTextChars: 4096,
        maxHashtags: 10,
        maxMediaBytes: 50 * 1024 * 1024,
        formats: ["text", "image", "video", "document"],
        requiresMedia: false,
        targetIdLabel: "Override Chat ID (Optional)",
        targetIdPlaceholder: "Defaults to connected channel/chat ID",
        supports: { hashtags: true, links: true, documents: true, targetId: true },
    },
    twitch: {
        id: "twitch",
        label: "Twitch",
        shortLabel: "TW",
        category: "streaming",
        authType: "oauth2",
        description: "Post Helix broadcaster announcements into your Twitch channel chat.",
        ...purpleStyle,
        maxTextChars: 500,
        maxHashtags: 0,
        maxMediaBytes: 0,
        formats: ["text"],
        requiresMedia: false,
        supports: {},
    },
    kick: {
        id: "kick",
        label: "Kick",
        shortLabel: "KK",
        category: "streaming",
        authType: "oauth2",
        description: "Publish chat messages on Kick using Official OAuth 2.0 PKCE API v1.",
        ...emeraldStyle,
        maxTextChars: 500,
        maxHashtags: 0,
        maxMediaBytes: 0,
        formats: ["text"],
        requiresMedia: false,
        supports: {},
    },
    wordpress: {
        id: "wordpress",
        label: "WordPress",
        shortLabel: "WP",
        category: "publishing",
        authType: "app_password",
        description: "Publish SEO-structured blog articles & featured images to WordPress sites.",
        ...cyanStyle,
        maxTitleChars: 200,
        maxTextChars: 100000,
        maxHashtags: 0,
        maxTagCount: 15,
        maxMediaBytes: 50 * 1024 * 1024,
        formats: ["article", "text", "image"],
        requiresMedia: false,
        supports: { title: true, tags: true, links: true, markdown: true, privacy: true },
    },
    medium: {
        id: "medium",
        label: "Medium",
        shortLabel: "MD",
        category: "publishing",
        authType: "api_key",
        description: "Publish Markdown stories with canonical URLs & topic tags on Medium.",
        ...neutralStyle,
        maxTitleChars: 150,
        maxTextChars: 100000,
        maxHashtags: 0,
        maxTagCount: 5,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["article", "text"],
        requiresMedia: false,
        supports: { title: true, tags: true, links: true, markdown: true },
    },
    devto: {
        id: "devto",
        label: "Dev.to",
        shortLabel: "DV",
        category: "publishing",
        authType: "api_key",
        description: "Publish developer Markdown articles, cover images & canonical links on Dev.to.",
        ...neutralStyle,
        maxTitleChars: 150,
        maxTextChars: 100000,
        maxHashtags: 0,
        maxTagCount: 4,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["article", "text", "image"],
        requiresMedia: false,
        supports: { title: true, tags: true, links: true, markdown: true },
    },
    hashnode: {
        id: "hashnode",
        label: "Hashnode",
        shortLabel: "HN",
        category: "publishing",
        authType: "api_key",
        description: "Publish technical engineering articles & cover images via Hashnode GraphQL.",
        ...indigoStyle,
        maxTitleChars: 150,
        maxTextChars: 100000,
        maxHashtags: 0,
        maxTagCount: 5,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["article", "text", "image"],
        requiresMedia: false,
        targetIdLabel: "Publication ID (Optional override)",
        targetIdPlaceholder: "Auto-loaded from account",
        supports: { title: true, tags: true, links: true, markdown: true, targetId: true },
    },
    dribbble: {
        id: "dribbble",
        label: "Dribbble",
        shortLabel: "DR",
        category: "visual",
        authType: "oauth2",
        description: "Publish 4:3 portfolio shots & design descriptions to Dribbble.",
        ...roseStyle,
        maxTitleChars: 100,
        maxTextChars: 4000,
        maxHashtags: 0,
        maxTagCount: 12,
        maxMediaBytes: 10 * 1024 * 1024,
        formats: ["image"],
        requiresMedia: true,
        supports: { title: true, tags: true },
    },
    gmb: {
        id: "gmb",
        label: "Google Business Profile",
        shortLabel: "GB",
        category: "business",
        authType: "oauth2",
        description: "Share local updates, photos & CTA links on Google Business locations.",
        ...emeraldStyle,
        maxTextChars: 1500,
        maxHashtags: 5,
        maxMediaBytes: 5 * 1024 * 1024,
        formats: ["text", "image", "article"],
        requiresMedia: false,
        targetIdLabel: "Location Resource Name",
        targetIdPlaceholder: "accounts/{id}/locations/{locationId}",
        targetIdRequired: true,
        supports: { hashtags: true, links: true, targetId: true },
    },
    vk: {
        id: "vk",
        label: "VK",
        shortLabel: "VK",
        category: "social",
        authType: "oauth2",
        description: "Publish wall posts & link attachments on VK profiles or communities.",
        ...indigoStyle,
        maxTextChars: 15895,
        maxHashtags: 10,
        maxMediaBytes: 50 * 1024 * 1024,
        formats: ["text", "image", "article"],
        requiresMedia: false,
        targetIdLabel: "Owner / Group ID (Optional)",
        targetIdPlaceholder: "Personal wall if blank, negative Group ID for communities",
        supports: { hashtags: true, links: true, targetId: true },
    },
    lemmy: {
        id: "lemmy",
        label: "Lemmy",
        shortLabel: "LM",
        category: "community",
        authType: "credentials",
        description: "Publish links & discussions to federated Lemmy communities.",
        ...tealStyle,
        maxTitleChars: 200,
        maxTextChars: 50000,
        maxHashtags: 0,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["text", "article"],
        requiresMedia: false,
        targetIdLabel: "Community ID or Name",
        targetIdPlaceholder: "e.g. technology or 123",
        targetIdRequired: true,
        supports: { title: true, links: true, markdown: true, targetId: true },
    },
    nostr: {
        id: "nostr",
        label: "Nostr",
        shortLabel: "NO",
        category: "decentralized",
        authType: "api_key",
        description: "Decentralized NIP-01 notes (drafting supported; live relay publish requires NIP-46 signer).",
        ...purpleStyle,
        maxTextChars: 65000,
        maxHashtags: 10,
        maxMediaBytes: 0,
        formats: ["text"],
        requiresMedia: false,
        supports: { hashtags: true, links: true },
    },
    farcaster: {
        id: "farcaster",
        label: "Farcaster / Warpcast",
        shortLabel: "FC",
        category: "decentralized",
        authType: "api_key",
        description: "Publish crisp casts, embeds & channel updates via Neynar v2 API.",
        ...purpleStyle,
        maxTextChars: 320,
        maxHashtags: 5,
        maxMediaBytes: 10 * 1024 * 1024,
        formats: ["text", "image", "article"],
        requiresMedia: false,
        targetIdLabel: "Channel ID (Optional)",
        targetIdPlaceholder: "e.g. founders, ai, dev",
        supports: { hashtags: true, links: true, targetId: true },
    },
    tumblr: {
        id: "tumblr",
        label: "Tumblr",
        shortLabel: "TB",
        category: "publishing",
        authType: "oauth2",
        description: "Publish tagged visual, text & video posts to Tumblr blogs via NPF API v2.",
        ...indigoStyle,
        maxTitleChars: 200,
        maxTextChars: 50000,
        maxHashtags: 0,
        maxTagCount: 30,
        maxMediaBytes: 100 * 1024 * 1024,
        formats: ["text", "image", "video", "article"],
        requiresMedia: false,
        targetIdLabel: "Blog Hostname (Optional)",
        targetIdPlaceholder: "Auto-loaded primary blog or custom hostname",
        supports: { title: true, tags: true, links: true, targetId: true },
    },
    whop: {
        id: "whop",
        label: "Whop",
        shortLabel: "WH",
        category: "community",
        authType: "oauth2",
        description: "Whop creator account OAuth identity (feed write APIs await official partner release).",
        ...orangeStyle,
        maxTextChars: 4000,
        maxHashtags: 0,
        maxMediaBytes: 0,
        formats: ["text"],
        requiresMedia: false,
        supports: { title: true, links: true },
    },
    skool: {
        id: "skool",
        label: "Skool",
        shortLabel: "SK",
        category: "community",
        authType: "credentials",
        description: "Community copy studio (no official public OAuth/publishing API exists yet).",
        ...orangeStyle,
        maxTitleChars: 150,
        maxTextChars: 10000,
        maxHashtags: 0,
        maxMediaBytes: 0,
        formats: ["text"],
        requiresMedia: false,
        supports: { title: true, links: true },
    },
    listmonk: {
        id: "listmonk",
        label: "Listmonk",
        shortLabel: "LN",
        category: "newsletter",
        authType: "app_password",
        description: "Create & launch Markdown email newsletter campaigns via self-hosted Listmonk.",
        ...tealStyle,
        maxTitleChars: 200,
        maxTextChars: 100000,
        maxHashtags: 0,
        maxTagCount: 10,
        maxMediaBytes: 0,
        formats: ["article", "text"],
        requiresMedia: false,
        targetIdLabel: "List ID (Optional)",
        targetIdPlaceholder: "Defaults to connected list ID",
        supports: { title: true, tags: true, markdown: true, targetId: true },
    },
    mewe: {
        id: "mewe",
        label: "MeWe",
        shortLabel: "MW",
        category: "social",
        authType: "credentials",
        description: "MeWe partner API channel (awaiting official developer credentials).",
        ...cyanStyle,
        maxTextChars: 63206,
        maxHashtags: 10,
        maxMediaBytes: 25 * 1024 * 1024,
        formats: ["text", "image"],
        requiresMedia: false,
        supports: { hashtags: true, links: true },
    },
    moltbook: {
        id: "moltbook",
        label: "Moltbook",
        shortLabel: "MB",
        category: "community",
        authType: "api_key",
        description: "Publish agent/community posts to submolts via Moltbook v1 API.",
        ...orangeStyle,
        maxTitleChars: 200,
        maxTextChars: 10000,
        maxHashtags: 0,
        maxMediaBytes: 0,
        formats: ["text", "article"],
        requiresMedia: false,
        targetIdLabel: "Submolt",
        targetIdPlaceholder: "e.g. general",
        supports: { title: true, links: true, targetId: true },
    },
};

export const UNIVERSAL_PLATFORM_IDS = Object.keys(PLATFORM_META);

export interface ServerCapabilityItem {
    platform: string;
    label: string;
    category?: string;
    authType?: string;
    configured?: boolean;
    statusCategory?: string;
    apiVersion?: string;
    scopes?: string;
    envVars?: string[];
    credentialFields?: string[];
    oauthPath?: string | null;
    connectCredentialsPath?: string | null;
    portalUrl?: string | null;
    approvalNote?: string | null;
    isEnabled?: boolean;
    allowNewConnections?: boolean;
    allowPublishing?: boolean;
    operationalStatus?: string;
    maintenanceMessage?: string | null;
    composerSchema?: Partial<PlatformCapabilityInfo> & {
        targetIdLabel?: string;
        targetIdPlaceholder?: string;
        targetIdRequired?: boolean;
        seoNotes?: string;
    };
    capabilities?: Record<string, boolean>;
}

/**
 * Dynamically hydrates/extends PLATFORM_META & capability matrix from `/api/social/capabilities`
 * so any newly registered backend platform immediately works without frontend code edits.
 */
export function hydrateDynamicPlatformMeta(serverPlatforms: ServerCapabilityItem[] = []) {
    for (const sp of serverPlatforms) {
        const id = normalizePlatformId(sp.platform);
        if (!id) continue;
        const schema = sp.composerSchema || {};
        if (!PLATFORM_META[id]) {
            PLATFORM_META[id] = {
                id,
                label: sp.label || id,
                shortLabel: (sp.label || id).slice(0, 2).toUpperCase(),
                category: sp.category || "social",
                authType: sp.authType || "oauth2",
                description: sp.approvalNote || `Publish directly to ${sp.label || id}.`,
                ...neutralStyle,
                maxTextChars: schema.maxTextChars || 3000,
                maxTitleChars: schema.maxTitleChars,
                maxHashtags: schema.maxHashtags ?? 10,
                maxTagCount: schema.maxTagCount,
                maxMediaBytes: schema.maxMediaBytes ?? 50 * 1024 * 1024,
                formats: Array.isArray(schema.formats) && schema.formats.length > 0 ? schema.formats : ["text", "image"],
                requiresMedia: Boolean((schema as any).requiresMedia),
                targetIdLabel: schema.targetIdLabel,
                targetIdPlaceholder: schema.targetIdPlaceholder,
                targetIdRequired: schema.targetIdRequired,
                supports: schema.supports,
            };
        } else {
            PLATFORM_META[id] = {
                ...PLATFORM_META[id],
                ...(schema.formats?.length ? { formats: schema.formats } : {}),
                ...(schema.maxTextChars ? { maxTextChars: schema.maxTextChars } : {}),
                ...(schema.maxTitleChars ? { maxTitleChars: schema.maxTitleChars } : {}),
                ...(schema.targetIdLabel ? { targetIdLabel: schema.targetIdLabel } : {}),
                ...(schema.targetIdPlaceholder ? { targetIdPlaceholder: schema.targetIdPlaceholder } : {}),
                ...(schema.supports ? { supports: { ...PLATFORM_META[id].supports, ...schema.supports } } : {}),
            };
        }

        if (!PLATFORM_CAPABILITY_MATRIX_INFO[id] && schema) {
            PLATFORM_CAPABILITY_MATRIX_INFO[id] = {
                id,
                label: sp.label || id,
                formats: PLATFORM_META[id].formats,
                maxTextChars: PLATFORM_META[id].maxTextChars,
                maxTitleChars: PLATFORM_META[id].maxTitleChars,
                maxHashtags: PLATFORM_META[id].maxHashtags,
                maxTagCount: PLATFORM_META[id].maxTagCount,
                maxMediaBytes: PLATFORM_META[id].maxMediaBytes,
                acceptedMimes: schema.acceptedMimes || [],
                aspectRatios: schema.aspectRatios || {},
                supports: PLATFORM_META[id].supports || {},
            };
        }
    }
}

export function normalizePlatformId(platform?: string | null): string {
    const clean = String(platform || "").trim().toLowerCase();
    if (clean === "twitter") return "x";
    if (clean === "yt") return "youtube";
    if (clean === "ig") return "instagram";
    if (clean === "fb") return "facebook";
    if (clean === "li") return "linkedin";
    if (clean === "warpcast") return "farcaster";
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
        case "pinterest":
            return `https://www.pinterest.com/pin/${encodeURIComponent(id)}/`;
        case "reddit":
            return `https://www.reddit.com/comments/${encodeURIComponent(id.replace(/^t3_/, ""))}`;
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

export interface PlatformCapabilityInfo {
    id: string;
    label: string;
    formats: string[];
    maxTextChars: number;
    maxTitleChars?: number;
    maxHashtags?: number;
    maxTagCount?: number;
    maxMediaBytes: number;
    maxImageBytes?: number;
    maxThumbnailBytes?: number;
    maxDocumentBytes?: number;
    maxVideoDurationSec?: number;
    acceptedMimes: string[];
    aspectRatios: Record<string, string>;
    supports: NonNullable<PlatformMeta["supports"]> & {
        commentToggle?: boolean;
        duetToggle?: boolean;
        stitchToggle?: boolean;
    };
}

export const PLATFORM_CAPABILITY_MATRIX_INFO: Record<string, PlatformCapabilityInfo> = Object.fromEntries(
    Object.values(PLATFORM_META).map((m) => [
        m.id,
        {
            id: m.id,
            label: m.label,
            formats: m.formats,
            maxTextChars: m.maxTextChars,
            maxTitleChars: m.maxTitleChars,
            maxHashtags: m.maxHashtags,
            maxTagCount: m.maxTagCount,
            maxMediaBytes: m.maxMediaBytes,
            maxImageBytes: m.maxImageBytes,
            maxThumbnailBytes: m.maxThumbnailBytes,
            maxDocumentBytes: m.maxDocumentBytes,
            acceptedMimes: [],
            aspectRatios: (m.id === "youtube" ? { video: "16:9", short: "9:16" } : m.id === "instagram" ? { image: "1:1 / 4:5", reel: "9:16" } : {}) as Record<string, string>,
            supports: m.supports || {},
        },
    ])
);

export interface FormatCompatibilityResult {
    supported: boolean;
    allowedFormats: string[];
    reason?: string;
}

export function validateFormatCompatibility(platform: string, requestedFormat: string): FormatCompatibilityResult {
    const id = normalizePlatformId(platform);
    const meta = getPlatformMeta(id);
    const matrix = PLATFORM_CAPABILITY_MATRIX_INFO[id];
    const allowed = matrix?.formats?.length ? matrix.formats : meta.formats;
    const fmt = String(requestedFormat || "text").toLowerCase();
    if (allowed.includes(fmt)) {
        return { supported: true, allowedFormats: allowed };
    }
    return {
        supported: false,
        allowedFormats: allowed,
        reason: `${meta.label} does not support "${fmt}" format via its official API. Supported formats: ${allowed.join(", ")}.`,
    };
}
