import { Link } from 'react-router-dom'
import { ArrowLeft, Bot, ShieldCheck, Mail } from 'lucide-react'

const LAST_UPDATED = 'December 29, 2026'
const CONTACT_EMAIL = 'developerssphere@gmail.com'
const FRONTEND_URL = 'https://www.developersphere.dev'
const BACKEND_URL = 'https://www.socialsync.developersphere.dev'

const toc = [
  { id: 'introduction', label: 'A. Introduction' },
  { id: 'information-collected', label: 'B. Information We Collect' },
  { id: 'social-integrations', label: 'C. Social Media Integrations' },
  { id: 'ai-processing', label: 'D. AI Processing' },
  { id: 'storage-security', label: 'E. Data Storage and Security' },
  { id: 'data-sharing', label: 'F. Data Sharing' },
  { id: 'retention-deletion', label: 'G. Data Retention and Deletion' },
  { id: 'cookies-services', label: 'H. Cookies and Third-Party Services' },
  { id: 'childrens-privacy', label: 'I. Children’s Privacy' },
  { id: 'international-transfers', label: 'J. International Data Transfers' },
  { id: 'policy-changes', label: 'K. Changes to This Privacy Policy' },
  { id: 'contact', label: 'L. Contact Information' },
]

export default function Privacy() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to home</span>
          </Link>
          <Link to="/" className="flex items-center gap-2 font-bold text-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </span>
            <span>Cortex AI</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
          {/* Table of Contents */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav
              aria-label="Privacy policy sections"
              className="rounded-xl border bg-card p-5 shadow-sm"
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Table of Contents
              </p>
              <ul className="space-y-1.5 text-sm">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-md px-2 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-5 border-t pt-4 text-xs text-muted-foreground space-y-2">
                <Link to="/terms" className="block font-medium text-primary hover:underline">
                  View Terms of Service →
                </Link>
                <a href={`mailto:${CONTACT_EMAIL}`} className="block hover:text-foreground break-all">
                  {CONTACT_EMAIL}
                </a>
              </div>
            </nav>
          </aside>

          {/* Policy Document */}
          <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="border-b bg-gradient-to-r from-primary/10 via-background to-background px-6 py-10 sm:px-10">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                Legal &amp; Privacy
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Privacy Policy for Cortex AI
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
                How Cortex AI (<a href={FRONTEND_URL} className="underline hover:text-foreground">{FRONTEND_URL}</a>)
                and its API (<a href={BACKEND_URL} className="underline hover:text-foreground">{BACKEND_URL}</a>)
                collect, use, protect, and delete your information, including Google, YouTube, Meta, Instagram, TikTok, LinkedIn, X, and Threads data.
              </p>
              <p className="mt-4 text-xs font-medium text-muted-foreground">
                Last updated: {LAST_UPDATED}
              </p>
            </div>

            <div className="space-y-10 px-6 py-10 text-sm leading-relaxed text-muted-foreground sm:px-10 sm:text-base">
              {/* A */}
              <section id="introduction" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">A. Introduction</h2>
                <p>
                  Cortex AI is an AI-powered digital presence and social media management platform. It helps creators, professionals, and businesses draft, review, approve, schedule, publish, and analyze social media content from a single workspace.
                </p>
                <p>
                  This Privacy Policy applies to all users of the Cortex AI web application, API services, and companion mobile application. By using Cortex AI, you acknowledge the practices described below.
                </p>
                <p className="rounded-lg border bg-muted/40 p-3 text-xs sm:text-sm">
                  <strong className="text-foreground">Legal Entity Notice:</strong> [Insert registered legal entity name and mailing address if operating as an incorporated entity.]
                </p>
              </section>

              {/* B */}
              <section id="information-collected" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">B. Information We Collect</h2>
                <p>Depending on the features you use, Cortex AI collects and processes:</p>
                <ul className="list-disc space-y-2 pl-5">
                  <li><strong className="text-foreground">Account information:</strong> Name, email address, hashed password (if you register with email/password), account role, workspace name, and account status.</li>
                  <li><strong className="text-foreground">OAuth sign-in profile data:</strong> When you sign in with Google or GitHub, we store your provider identifier, email address, display name, and profile image URL.</li>
                  <li><strong className="text-foreground">Connected social media account details:</strong> Platform user/channel/page IDs, usernames, display names, profile images, granted scopes, and (for Facebook) connected Page metadata.</li>
                  <li><strong className="text-foreground">OAuth access and refresh tokens:</strong> Tokens issued by connected social platforms so Cortex AI can perform actions you explicitly authorize.</li>
                  <li><strong className="text-foreground">Social media content and publishing data:</strong> Drafts, captions, titles, descriptions, tags, media URLs/files (images, videos, documents), target accounts, scheduled timestamps, approval decisions, publishing logs, and provider post IDs.</li>
                  <li><strong className="text-foreground">AI prompts and generated content:</strong> Topics, tone/audience preferences, prompt templates, business/brand profile inputs, and AI-generated drafts and safety moderation results.</li>
                  <li><strong className="text-foreground">Analytics and usage information:</strong> Publishing counts, AI usage quota counters, post status histories, manually entered competitor snapshots, bio-page view/click counts, and platform-provided post/channel analytics where authorized.</li>
                  <li><strong className="text-foreground">Device and technical information:</strong> IP address, browser/user-agent string, session metadata, and audit logs for security and troubleshooting.</li>
                </ul>
              </section>

              {/* C */}
              <section id="social-integrations" className="scroll-mt-24 space-y-6">
                <h2 className="text-xl font-semibold text-foreground">C. Social Media Integrations</h2>
                <p>
                  Cortex AI connects to social platforms only when you initiate OAuth authorization. You may disconnect an account at any time from your dashboard. Below are the exact permissions and purposes implemented in our codebase.
                </p>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">1. Google and YouTube Data API v3</h3>
                  <p>
                    <strong className="text-foreground">Requested scopes:</strong>{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">youtube.upload</code> and{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">youtube.readonly</code>{' '}
                    (plus <code className="rounded bg-muted px-1 py-0.5 text-xs">openid email profile</code> when using Google Sign-In).
                  </p>
                  <p>
                    <strong className="text-foreground">Data accessed &amp; purpose:</strong> Reading your YouTube channel ID, title, handle, thumbnail, and basic channel statistics (subscriber, video, and view counts), and uploading videos/Shorts with titles, descriptions, tags, privacy settings, and scheduled publish times at your explicit direction.
                  </p>
                  <p>
                    <strong className="text-foreground">Google API Services User Data Policy (Limited Use):</strong> Cortex AI’s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
                    <a
                      href="https://developers.google.com/terms/api-services-user-data-policy"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      Google API Services User Data Policy
                    </a>
                    , including the Limited Use requirements. We do <strong className="text-foreground">not</strong> sell Google user data, do <strong className="text-foreground">not</strong> use it to serve advertisements, and do <strong className="text-foreground">not</strong> transfer it to third parties except as necessary to provide or improve user-facing features you request, comply with law, or protect security.
                  </p>
                  <p>
                    <strong className="text-foreground">Token storage &amp; revocation:</strong> Google/YouTube OAuth tokens are encrypted at rest with AES-256-GCM. You can disconnect your channel inside Cortex AI and revoke access directly at{' '}
                    <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer" className="text-primary underline">
                      https://myaccount.google.com/permissions
                    </a>.
                  </p>
                  <p className="text-xs sm:text-sm">
                    Related policies:{' '}
                    <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="text-primary underline">Google Privacy Policy</a>
                    {' · '}
                    <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="text-primary underline">YouTube Terms of Service</a>
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">2. Facebook and Meta Graph API</h3>
                  <p>
                    <strong className="text-foreground">Requested permissions:</strong>{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_show_list</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_read_engagement</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_read_user_content</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_manage_posts</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_manage_engagement</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">pages_manage_metadata</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">publish_video</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">read_insights</code>, and{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">business_management</code>{' '}
                    (or the equivalent Meta Login for Business configuration ID when enabled).
                  </p>
                  <p>
                    <strong className="text-foreground">Data accessed &amp; purpose:</strong> Listing and syncing Facebook Pages you manage, publishing text/image/video/link posts, reading/managing comments on Page posts, and displaying Page analytics insights. User and Page access tokens are stored encrypted with AES-256-GCM.
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">3. Instagram Graph API</h3>
                  <p>
                    <strong className="text-foreground">Requested permissions:</strong>{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">instagram_business_basic</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">instagram_business_content_publish</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">instagram_business_manage_comments</code>, and{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">instagram_business_manage_insights</code>.
                  </p>
                  <p>
                    <strong className="text-foreground">Data accessed &amp; purpose:</strong> Retrieving your Instagram professional account profile, publishing images, videos, Reels, and carousels, managing comments, and retrieving account insights. Tokens are encrypted at rest with AES-256-GCM.
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">4. TikTok Developer API</h3>
                  <p>
                    <strong className="text-foreground">Requested scopes:</strong>{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">user.info.basic</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">video.publish</code>, and{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">video.upload</code>.
                  </p>
                  <p>
                    <strong className="text-foreground">Data accessed &amp; purpose:</strong> Reading basic TikTok profile info (open ID, display name, username, avatar) and initiating video/photo publishing via TikTok’s Content Posting API. Access and refresh tokens are encrypted at rest with AES-256-GCM.
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">5. LinkedIn API</h3>
                  <p>
                    <strong className="text-foreground">Requested scopes:</strong>{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">openid</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">profile</code>,{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">email</code>, and{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">w_member_social</code>.
                  </p>
                  <p>
                    <strong className="text-foreground">Data accessed &amp; purpose:</strong> Reading your LinkedIn profile identity (URN, name, email, avatar) and publishing text, image, video, article, and document posts to your feed at your direction. Tokens are encrypted at rest with AES-256-GCM.
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border p-4">
                  <h3 className="text-lg font-semibold text-foreground">6. Additional Adapters (X &amp; Threads)</h3>
                  <p>
                    <strong className="text-foreground">X (Twitter):</strong> Requests <code className="rounded bg-muted px-1 py-0.5 text-xs">tweet.read tweet.write users.read offline.access</code> (OAuth 2.0 PKCE) to read profile info and publish/delete posts.
                  </p>
                  <p>
                    <strong className="text-foreground">Threads:</strong> Requests <code className="rounded bg-muted px-1 py-0.5 text-xs">threads_basic, threads_content_publish, threads_manage_insights</code> to read profile info, publish text/media posts, and retrieve insights.
                  </p>
                </div>
              </section>

              {/* D */}
              <section id="ai-processing" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">D. AI Processing</h2>
                <p>
                  Cortex AI uses configurable third-party AI inference providers — specifically <strong className="text-foreground">Groq</strong> (default when configured), and optionally <strong className="text-foreground">OpenAI</strong> or <strong className="text-foreground">Google Gemini</strong> — to power:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>AI-generated captions, social posts, hashtags, SEO descriptions, and 7-day content plans.</li>
                  <li>Content refinement, rewriting, topic suggestions, and customer reply drafts.</li>
                  <li>Automated content safety moderation and sentiment classification.</li>
                </ul>
                <p>
                  When you invoke an AI feature, your prompt text and relevant brand/context instructions are transmitted over HTTPS to the active provider. Cortex AI does <strong className="text-foreground">not</strong> train its own foundation models on your data. Whether an external AI API provider retains or uses API submissions for training is governed by that provider’s current API data-usage terms and your active plan tier.
                </p>
                <p>
                  <strong className="text-foreground">Mandatory human approval:</strong> AI-generated scheduled posts are placed in an <code className="rounded bg-muted px-1 py-0.5 text-xs">awaiting_approval</code> state and are never automatically published without explicit user approval.
                </p>
              </section>

              {/* E */}
              <section id="storage-security" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">E. Data Storage and Security</h2>
                <p>The following technical controls are implemented in Cortex AI:</p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li><strong className="text-foreground">Database storage:</strong> Application data is stored in MongoDB via Mongoose schemas with workspace-level ownership scoping (<code className="rounded bg-muted px-1 py-0.5 text-xs">workspaceOwnerId</code>).</li>
                  <li><strong className="text-foreground">OAuth token encryption:</strong> Access and refresh tokens (including Facebook Page tokens) are encrypted at rest using <strong className="text-foreground">AES-256-GCM</strong> with a server-side encryption key.</li>
                  <li><strong className="text-foreground">Authentication &amp; passwords:</strong> Passwords are hashed using <code className="rounded bg-muted px-1 py-0.5 text-xs">bcryptjs</code> (salt rounds: 12). Sessions use signed JWTs with server-side revocation support on logout and password reset.</li>
                  <li><strong className="text-foreground">OAuth &amp; request security:</strong> OAuth flows use single-use, expiring MongoDB-backed CSRF <code className="rounded bg-muted px-1 py-0.5 text-xs">state</code> tokens (and PKCE where supported). The API enforces HTTP security headers, NoSQL operator sanitization, explicit CORS origin allowlists, rate limiting, and 50 MB / MIME-allowlisted file upload caps.</li>
                  <li><strong className="text-foreground">Access control:</strong> Role-based access control (RBAC) enforces strict tenant isolation so workspace admins can only access their own workspace data.</li>
                </ul>
                <p className="text-xs sm:text-sm">
                  No online system is 100% immune to risk. Backup frequency and disaster-recovery retention are determined by the configured MongoDB hosting tier (e.g., MongoDB Atlas).
                </p>
              </section>

              {/* F */}
              <section id="data-sharing" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">F. Data Sharing</h2>
                <p>
                  We do <strong className="text-foreground">not</strong> sell your personal data or social platform data. We share information only as needed to operate Cortex AI:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li><strong className="text-foreground">Connected social platforms:</strong> Content, media, and metadata you choose to publish or sync.</li>
                  <li><strong className="text-foreground">AI providers:</strong> Prompts and draft text submitted to AI features (Groq, and optionally OpenAI/Gemini).</li>
                  <li><strong className="text-foreground">Media &amp; infrastructure providers:</strong> Cloudinary (media upload/storage), MongoDB hosting, and application hosting (e.g., Vercel).</li>
                  <li><strong className="text-foreground">Email providers:</strong> Resend, when configured, to send verification and password reset emails.</li>
                  <li><strong className="text-foreground">Legal obligations:</strong> When required by applicable law, valid legal process, or to protect users and platform security.</li>
                </ul>
              </section>

              {/* G */}
              <section id="retention-deletion" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">G. Data Retention and Deletion</h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li><strong className="text-foreground">Account &amp; workspace data:</strong> Retained while your account remains active so your workspace, drafts, calendar, and history remain accessible.</li>
                  <li><strong className="text-foreground">Disconnecting social accounts:</strong> You can disconnect any connected platform from <em>Connect Platforms</em> in your dashboard, which removes the stored account record and tokens from Cortex AI.</li>
                  <li><strong className="text-foreground">Revoking Google access:</strong> Remove Cortex AI from your Google Account at{' '}
                    <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer" className="text-primary underline">
                      https://myaccount.google.com/permissions
                    </a>.
                  </li>
                  <li><strong className="text-foreground">Ephemeral security records:</strong> OAuth state records, expired sessions, and one-time verification/reset tokens expire automatically via MongoDB TTL indexes.</li>
                  <li><strong className="text-foreground">Data &amp; account deletion requests:</strong> To request permanent deletion of your Cortex AI account and associated data, email{' '}
                    <a href={`mailto:${CONTACT_EMAIL}?subject=Cortex%20AI%20Data%20Deletion%20Request`} className="text-primary underline">
                      {CONTACT_EMAIL}
                    </a>{' '}
                    from your registered email address with the subject “Cortex AI Data Deletion Request”.
                  </li>
                </ul>
              </section>

              {/* H */}
              <section id="cookies-services" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">H. Cookies and Third-Party Services</h2>
                <p>
                  The Cortex AI web application stores your authentication session JWT and basic user profile in browser <code className="rounded bg-muted px-1 py-0.5 text-xs">localStorage</code> to keep you signed in. Cortex AI does not currently embed third-party advertising trackers or cross-site ad cookies. Third-party OAuth providers (Google, Meta, TikTok, LinkedIn, X, GitHub) may set their own cookies during sign-in flows under their respective privacy policies.
                </p>
              </section>

              {/* I */}
              <section id="childrens-privacy" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">I. Children’s Privacy</h2>
                <p>
                  Cortex AI is not intended for individuals under 13 years of age (or the minimum age required in your jurisdiction). We do not knowingly collect personal data from children. If you believe a child has provided personal information, contact us to request prompt removal.
                </p>
              </section>

              {/* J */}
              <section id="international-transfers" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">J. International Data Transfers</h2>
                <p>
                  Because Cortex AI relies on cloud hosting, MongoDB, Cloudinary, AI APIs, and social platform APIs that may operate across multiple regions, your data may be processed outside your country of residence. We use HTTPS encryption in transit and work with reputable service providers.
                </p>
              </section>

              {/* K */}
              <section id="policy-changes" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">K. Changes to This Privacy Policy</h2>
                <p>
                  We may update this Privacy Policy as integrations, features, or legal requirements evolve. Any updates will be published at this URL with a revised “Last updated” date.
                </p>
              </section>

              {/* L */}
              <section id="contact" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">L. Contact Information</h2>
                <p>For privacy inquiries, Google/YouTube data questions, or deletion requests, please contact:</p>
                <div className="flex flex-col gap-1 rounded-xl border bg-muted/40 p-4 text-sm">
                  <span className="font-semibold text-foreground">Cortex AI Privacy &amp; Support</span>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="inline-flex items-center gap-2 text-primary hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    {CONTACT_EMAIL}
                  </a>
                  <span className="text-xs text-muted-foreground">
                    Website: <a href={FRONTEND_URL} className="underline hover:text-foreground">{FRONTEND_URL}</a>
                  </span>
                </div>
              </section>
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t py-6 px-4 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} Cortex AI</span>
          <div className="flex flex-wrap gap-4">
            <Link to="/privacy" className="font-medium text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
