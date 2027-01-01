import { ProviderAdsHub } from '@/components/ads/ProviderAdsHub'

export default function RedditAdsHub() {
  return (
    <ProviderAdsHub
      config={{
        providerKey: 'reddit_ads',
        apiBase: '/ads/reddit',
        title: 'Reddit Ads Manager',
        subtitle: 'Manage Reddit Ads v3 Campaigns, Subreddit & Interest Targeting, Custom Audiences & Conversions API.',
        vettingTitle: 'Reddit Ads Developer Enrollment Notice',
        audiencesEndpoint: 'audiences',
        audiencesKey: 'audiences',
        pixelsEndpoint: 'pixels',
        pixelsKey: 'pixels',
        extraLabel: 'Subreddit Targeting Lookup',
        supportsSubredditSearch: true,
      }}
    />
  )
}
