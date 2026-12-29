import { Link } from 'react-router-dom'
import { ArrowLeft, Bot, FileText, Mail } from 'lucide-react'

const LAST_UPDATED = 'December 29, 2026'
const CONTACT_EMAIL = 'developerssphere@gmail.com'
const FRONTEND_URL = 'https://www.developersphere.dev'

const toc = [
  { id: 'acceptance', label: '1. Acceptance of Terms' },
  { id: 'description', label: '2. Description of Cortex AI' },
  { id: 'registration', label: '3. Registration & Account Security' },
  { id: 'connections', label: '4. Social Media Connections' },
  { id: 'oauth', label: '5. OAuth Permissions' },
  { id: 'ai-content', label: '6. AI-Generated Content' },
  { id: 'ownership', label: '7. Content Ownership & IP' },
  { id: 'prohibited', label: '8. Prohibited Activities' },
  { id: 'publishing', label: '9. Automated Publishing & Scheduling' },
  { id: 'platform-terms', label: '10. Third-Party Platform Terms' },
  { id: 'api-limits', label: '11. API Availability & Limitations' },
  { id: 'termination', label: '12. Suspension & Termination' },
  { id: 'disclaimers', label: '13. Disclaimers' },
  { id: 'liability', label: '14. Limitation of Liability' },
  { id: 'indemnification', label: '15. Indemnification' },
  { id: 'changes', label: '16. Changes to Terms' },
  { id: 'governing-law', label: '17. Governing Law & Disputes' },
  { id: 'contact', label: '18. Contact Information' },
]

export default function Terms() {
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
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav
              aria-label="Terms of service sections"
              className="rounded-xl border bg-card p-5 shadow-sm"
            >
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Table of Contents
              </p>
              <ul className="space-y-1 text-sm">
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
                <Link to="/privacy" className="block font-medium text-primary hover:underline">
                  View Privacy Policy →
                </Link>
                <a href={`mailto:${CONTACT_EMAIL}`} className="block hover:text-foreground break-all">
                  {CONTACT_EMAIL}
                </a>
              </div>
            </nav>
          </aside>

          <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="border-b bg-gradient-to-r from-primary/10 via-background to-background px-6 py-10 sm:px-10">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="h-6 w-6" />
              </div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                Legal &amp; Terms
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Terms of Service for Cortex AI
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
                These Terms govern your access to and use of Cortex AI (<a href={FRONTEND_URL} className="underline hover:text-foreground">{FRONTEND_URL}</a>) and its connected social media management services.
              </p>
              <p className="mt-4 text-xs font-medium text-muted-foreground">
                Last updated: {LAST_UPDATED}
              </p>
            </div>

            <div className="space-y-9 px-6 py-10 text-sm leading-relaxed text-muted-foreground sm:px-10 sm:text-base">
              <section id="acceptance" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
                <p>By accessing or using Cortex AI, you agree to be bound by these Terms of Service and our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>. If you do not agree, do not use the service.</p>
              </section>

              <section id="description" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">2. Description of Cortex AI</h2>
                <p>Cortex AI is an AI-powered social media management SaaS offering workspace collaboration, AI-assisted content drafting and moderation, media management, scheduling, publishing queues, analytics, link-in-bio pages, competitor snapshot tracking, and inbox tools across supported social networks.</p>
              </section>

              <section id="registration" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">3. User Registration and Account Security</h2>
                <p>You must provide accurate account information and safeguard your login credentials. You are responsible for all activity occurring within your workspace. Notify us promptly at <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">{CONTACT_EMAIL}</a> if you suspect unauthorized access.</p>
              </section>

              <section id="connections" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">4. Social Media Account Connections</h2>
                <p>You may only connect social media accounts, Pages, or channels that you own or are explicitly authorized to manage. You are responsible for maintaining valid permissions and disconnecting accounts when authorization ends.</p>
              </section>

              <section id="oauth" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">5. OAuth Permissions and Authorization</h2>
                <p>By completing an OAuth authorization flow, you grant Cortex AI permission to act within the requested scopes solely to deliver the features you initiate. You may revoke permissions at any time inside Cortex AI or directly from the connected platform’s security settings.</p>
              </section>

              <section id="ai-content" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">6. AI-Generated Content Responsibilities</h2>
                <p>AI-generated drafts, captions, hashtags, SEO descriptions, plans, and reply suggestions may contain errors or inaccuracies. You must review and approve all AI-generated content before publication. Cortex AI requires human approval for AI-generated scheduled posts before publishing.</p>
              </section>

              <section id="ownership" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">7. Content Ownership and Intellectual Property</h2>
                <p>You retain ownership of the content you upload and create. You grant Cortex AI a limited, non-exclusive license to store, process, display, and transmit your content solely to provide the service. Cortex AI’s software, branding, and interfaces remain the intellectual property of Cortex AI / [Insert legal entity name].</p>
              </section>

              <section id="prohibited" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">8. Prohibited Activities</h2>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>Violating any applicable law, regulation, or third-party rights (including copyright and privacy).</li>
                  <li>Sending spam, deceptive promotions, malware, or abusive automated interactions.</li>
                  <li>Attempting to bypass RBAC, tenant isolation, rate limits, usage quotas, or security controls.</li>
                  <li>Reverse-engineering, abusing, or overloading Cortex AI or connected third-party APIs.</li>
                </ul>
              </section>

              <section id="publishing" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">9. Automated Publishing and Scheduling</h2>
                <p>Scheduled publishing depends on valid OAuth tokens, active platform status, workspace quotas, and third-party API availability. Administrators may temporarily freeze an individual platform for maintenance, which pauses publishing to that platform until reactivated.</p>
              </section>

              <section id="platform-terms" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">10. Third-Party Platform Terms</h2>
                <p>By connecting and using social platforms through Cortex AI, you agree to comply with each respective platform’s terms of service and developer policies:</p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>YouTube: <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="text-primary underline">https://www.youtube.com/t/terms</a></li>
                  <li>Google: <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="text-primary underline">https://policies.google.com/terms</a></li>
                  <li>Meta / Facebook: <a href="https://www.facebook.com/terms.php" target="_blank" rel="noreferrer" className="text-primary underline">https://www.facebook.com/terms.php</a></li>
                  <li>Instagram: <a href="https://help.instagram.com/581066165581870" target="_blank" rel="noreferrer" className="text-primary underline">https://help.instagram.com/581066165581870</a></li>
                  <li>TikTok: <a href="https://www.tiktok.com/legal/terms-of-service" target="_blank" rel="noreferrer" className="text-primary underline">https://www.tiktok.com/legal/terms-of-service</a></li>
                  <li>LinkedIn: <a href="https://www.linkedin.com/legal/user-agreement" target="_blank" rel="noreferrer" className="text-primary underline">https://www.linkedin.com/legal/user-agreement</a></li>
                </ul>
              </section>

              <section id="api-limits" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">11. API Availability and Limitations</h2>
                <p>Supported post formats, analytics metrics, and rate limits are determined by each official provider API and your account’s permissions or app review status. Cortex AI does not guarantee uninterrupted access, delivery timing, reach, or engagement on any third-party network.</p>
              </section>

              <section id="termination" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">12. Account Suspension and Termination</h2>
                <p>You may stop using Cortex AI at any time. We may suspend or terminate accounts that breach these Terms, violate platform policies, or pose a security risk to the service or other users.</p>
              </section>

              <section id="disclaimers" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">13. Disclaimers</h2>
                <p>Cortex AI is provided “as is” and “as available”. To the maximum extent permitted by law, we disclaim all implied warranties, including merchantability, fitness for a particular purpose, and non-infringement.</p>
              </section>

              <section id="liability" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">14. Limitation of Liability</h2>
                <p>To the maximum extent permitted by law, Cortex AI and its operators shall not be liable for indirect, incidental, special, consequential, or punitive damages, or loss of profits, data, or audience reach arising from your use of Cortex AI or any connected platform.</p>
              </section>

              <section id="indemnification" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">15. Indemnification</h2>
                <p>You agree to indemnify and hold harmless Cortex AI and its operators from claims, liabilities, and expenses arising from your content, your violation of these Terms, or your violation of any third-party platform terms or rights.</p>
              </section>

              <section id="changes" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">16. Changes to Terms</h2>
                <p>We may update these Terms as the service evolves. Revised Terms will be posted on this page with an updated effective date. Continued use constitutes acceptance of the updated Terms.</p>
              </section>

              <section id="governing-law" className="scroll-mt-24 space-y-2">
                <h2 className="text-xl font-semibold text-foreground">17. Governing Law and Dispute Resolution</h2>
                <p className="rounded-lg border bg-muted/40 p-3 text-xs sm:text-sm">
                  <strong className="text-foreground">Jurisdiction Placeholder:</strong> These Terms are governed by the laws of [Insert jurisdiction/country], without regard to conflict-of-law principles. Disputes shall be resolved in the competent courts of [Insert city/jurisdiction] after good-faith negotiation.
                </p>
              </section>

              <section id="contact" className="scroll-mt-24 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">18. Contact Information</h2>
                <p>For questions about these Terms, contact:</p>
                <div className="flex flex-col gap-1 rounded-xl border bg-muted/40 p-4 text-sm">
                  <span className="font-semibold text-foreground">Cortex AI Support</span>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-2 text-primary hover:underline">
                    <Mail className="h-4 w-4" />
                    {CONTACT_EMAIL}
                  </a>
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
            <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link to="/terms" className="font-medium text-foreground">Terms of Service</Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
