import { ProviderAdsHub } from '@/components/ads/ProviderAdsHub'

export default function PinterestAdsHub() {
  return (
    <ProviderAdsHub
      config={{
        providerKey: 'pinterest_ads',
        apiBase: '/ads/pinterest',
        title: 'Pinterest Ads Manager',
        subtitle: 'Manage Pinterest API v5 Promoted Pins, Ad Groups, Audiences & Conversion Tags.',
        vettingTitle: 'Pinterest Business API v5 Approval Notice',
        audiencesEndpoint: 'audiences',
        audiencesKey: 'audiences',
        supportsAudienceCreate: true,
        pixelsEndpoint: 'conversion-tags',
        pixelsKey: 'conversionTags',
        extraEndpoint: 'pins',
        extraKey: 'pins',
        extraLabel: 'Organic Pins Ready for Promotion',
      }}
    />
  )
}
