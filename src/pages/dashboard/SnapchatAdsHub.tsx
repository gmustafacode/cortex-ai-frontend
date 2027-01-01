import { ProviderAdsHub } from '@/components/ads/ProviderAdsHub'

export default function SnapchatAdsHub() {
  return (
    <ProviderAdsHub
      config={{
        providerKey: 'snapchat_ads',
        apiBase: '/ads/snapchat',
        title: 'Snapchat Ads Manager',
        subtitle: 'Manage Snapchat Marketing API Campaigns, Ad Squads, Audience Segments & Snap Pixels.',
        vettingTitle: 'Snapchat Business Organization Authorization Notice',
        audiencesEndpoint: 'segments',
        audiencesKey: 'segments',
        supportsAudienceCreate: true,
        pixelsEndpoint: 'pixels',
        pixelsKey: 'pixels',
      }}
    />
  )
}
