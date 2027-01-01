import { ProviderAdsHub } from '@/components/ads/ProviderAdsHub'

export default function XAdsHub() {
  return (
    <ProviderAdsHub
      config={{
        providerKey: 'x_ads',
        apiBase: '/ads/x',
        title: 'X Ads Manager',
        subtitle: 'Manage X Ads API v12 Campaigns, Line Items, Promoted Posts, Tailored Audiences & Web Event Tags.',
        vettingTitle: 'X Ads API Developer Whitelist Notice',
        audiencesEndpoint: 'audiences',
        audiencesKey: 'audiences',
        supportsAudienceCreate: true,
        pixelsEndpoint: 'pixels',
        pixelsKey: 'pixels',
        extraEndpoint: 'funding-instruments',
        extraKey: 'fundingInstruments',
        extraLabel: 'Funding Instruments',
      }}
    />
  )
}
