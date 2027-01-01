import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/lib/auth'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ProtectedRoute, OnboardingRoute, SuperAdminRoute, GuestOnlyRoute } from '@/components/ProtectedRoute'
import DashboardLayout from '@/layouts/DashboardLayout'
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import SuperAdminLogin from '@/pages/SuperAdminLogin'
import Onboarding from '@/pages/Onboarding'
import ForgotPassword from '@/pages/ForgotPassword'
import ResetPassword from '@/pages/ResetPassword'
import Terms from '@/pages/Terms'
import Privacy from '@/pages/Privacy'
import FacebookPrivacy from '@/pages/FacebookPrivacy'
import PublicBio from '@/pages/PublicBio'
import ClientReview from '@/pages/ClientReview'
import Pricing from '@/pages/Pricing'
import ZeroParadox from '@/pages/ZeroParadox'
import Dashboard from '@/pages/dashboard/Dashboard'
import Composer from '@/pages/dashboard/Composer'
import Calendar from '@/pages/dashboard/Calendar'
import Analytics from '@/pages/dashboard/Analytics'
import Connect from '@/pages/dashboard/Connect'
import Queue from '@/pages/dashboard/Queue'
import Settings from '@/pages/dashboard/Settings'
import Automation from '@/pages/dashboard/Automation'
import AIStudio from '@/pages/dashboard/AIStudio'
import BusinessProfile from '@/pages/dashboard/BusinessProfile'
import MediaLibrary from '@/pages/dashboard/MediaLibrary'
import Campaigns from '@/pages/dashboard/Campaigns'
import Inbox from '@/pages/dashboard/Inbox'
import Billing from '@/pages/dashboard/Billing'
import Usage from '@/pages/dashboard/Usage'
import Team from '@/pages/dashboard/Team'
import SuperAdmin from '@/pages/dashboard/SuperAdmin'
import LinkInBio from '@/pages/dashboard/LinkInBio'
import Competitors from '@/pages/dashboard/Competitors'
import SetsAndSignatures from '@/pages/dashboard/SetsAndSignatures'
import Autopost from '@/pages/dashboard/Autopost'
import Developer from '@/pages/dashboard/Developer'
import Plugs from '@/pages/dashboard/Plugs'
import ChannelsRules from '@/pages/dashboard/ChannelsRules'
import PlatformAccess from '@/pages/dashboard/PlatformAccess'
import NotificationCenter from '@/pages/dashboard/NotificationCenter'
import AdAccounts from '@/pages/dashboard/AdAccounts'
import AdsOverview from '@/pages/dashboard/AdsOverview'
import AdCampaigns from '@/pages/dashboard/AdCampaigns'
import CreateAdCampaign from '@/pages/dashboard/CreateAdCampaign'
import MetaAdsHub from '@/pages/dashboard/MetaAdsHub'
import GoogleAdsHub from '@/pages/dashboard/GoogleAdsHub'
import TikTokAdsHub from '@/pages/dashboard/TikTokAdsHub'
import LinkedInAdsHub from '@/pages/dashboard/LinkedInAdsHub'
import XAdsHub from '@/pages/dashboard/XAdsHub'
import PinterestAdsHub from '@/pages/dashboard/PinterestAdsHub'
import SnapchatAdsHub from '@/pages/dashboard/SnapchatAdsHub'
import MicrosoftAdsHub from '@/pages/dashboard/MicrosoftAdsHub'
import RedditAdsHub from '@/pages/dashboard/RedditAdsHub'
import AdsSuiteHub from '@/pages/dashboard/AdsSuiteHub'
import AdsIntelligenceHub from '@/pages/dashboard/AdsIntelligenceHub'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<GuestOnlyRoute><Landing /></GuestOnlyRoute>} />
            <Route path="/login" element={<GuestOnlyRoute><Login /></GuestOnlyRoute>} />
            <Route path="/register" element={<GuestOnlyRoute><Register /></GuestOnlyRoute>} />
            <Route path="/super-admin/login" element={<GuestOnlyRoute><SuperAdminLogin /></GuestOnlyRoute>} />
            <Route path="/onboarding" element={<OnboardingRoute><Onboarding /></OnboardingRoute>} />
            <Route
              path="/super-admin/*"
              element={
                <SuperAdminRoute>
                  <SuperAdminLayout>
                    <SuperAdmin />
                  </SuperAdminLayout>
                </SuperAdminRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/zero-paradox" element={<ZeroParadox />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/privary" element={<Navigate to="/privacy" replace />} />
            <Route path="/facebook/privacy" element={<FacebookPrivacy />} />
            <Route path="/bio/:slug" element={<PublicBio />} />
            <Route path="/review/:token" element={<ClientReview />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="composer" element={<Composer />} />
              <Route path="ai-studio" element={<AIStudio />} />
              <Route path="media" element={<MediaLibrary />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="connect" element={<Connect />} />
              <Route path="queue" element={<Queue />} />
              <Route path="campaigns" element={<Campaigns />} />
              <Route path="competitors" element={<Competitors />} />
              <Route path="bio" element={<LinkInBio />} />
              <Route path="inbox" element={<Inbox />} />
              <Route path="business" element={<BusinessProfile />} />
              <Route path="platform-access" element={<PlatformAccess />} />
              <Route path="ads" element={<AdsOverview />} />
              <Route path="ads/accounts" element={<AdAccounts />} />
              <Route path="ads/meta" element={<MetaAdsHub />} />
              <Route path="ads/google" element={<GoogleAdsHub />} />
              <Route path="ads/tiktok" element={<TikTokAdsHub />} />
              <Route path="ads/linkedin" element={<LinkedInAdsHub />} />
              <Route path="ads/x" element={<XAdsHub />} />
              <Route path="ads/pinterest" element={<PinterestAdsHub />} />
              <Route path="ads/snapchat" element={<SnapchatAdsHub />} />
              <Route path="ads/microsoft" element={<MicrosoftAdsHub />} />
              <Route path="ads/reddit" element={<RedditAdsHub />} />
              <Route path="ads/campaigns" element={<AdCampaigns />} />
              <Route path="ads/campaigns/new" element={<CreateAdCampaign />} />
              <Route path="ads/ad-groups" element={<AdCampaigns />} />
              <Route path="ads/creatives" element={<AdsSuiteHub />} />
              <Route path="ads/audiences" element={<AdsSuiteHub />} />
              <Route path="ads/conversions" element={<AdsSuiteHub />} />
              <Route path="ads/analytics" element={<AdsSuiteHub />} />
              <Route path="ads/intelligence" element={<AdsIntelligenceHub />} />
              <Route path="ads/experiments" element={<AdsIntelligenceHub />} />
              <Route path="ads/competitors" element={<AdsIntelligenceHub />} />
              <Route path="ads/automation" element={<AdsIntelligenceHub />} />
              <Route path="ads/spend" element={<AdsIntelligenceHub />} />
              <Route path="ads/settings" element={<AdCampaigns />} />
              <Route path="notifications" element={<NotificationCenter />} />
              <Route path="support" element={<Navigate to="/dashboard/notifications?tab=conversations" replace />} />
              <Route path="automation" element={<Automation />} />
              <Route path="plugs" element={<Plugs />} />
              <Route path="channels-rules" element={<ChannelsRules />} />
              <Route path="sets" element={<SetsAndSignatures />} />
              <Route path="autopost" element={<Autopost />} />
              <Route path="developer" element={<Developer />} />
              <Route path="team" element={<Team />} />
              <Route path="usage" element={<Usage />} />
              <Route path="billing" element={<Billing />} />
              <Route path="settings" element={<Settings />} />
              <Route path="admin" element={<Navigate to="/super-admin" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>

          <Toaster position="top-right" richColors expand={false} duration={4000} />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
