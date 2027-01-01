import { ProviderAdsHub } from '@/components/ads/ProviderAdsHub'

export default function MicrosoftAdsHub() {
  return (
    <ProviderAdsHub
      config={{
        providerKey: 'microsoft_ads',
        apiBase: '/ads/microsoft',
        title: 'Microsoft Advertising Hub',
        subtitle: 'Manage Bing Search & Microsoft Audience Network Campaigns, RSA Keywords, Audiences & UET Tags.',
        vettingTitle: 'Microsoft Advertising Developer Token & Entra Notice',
        audiencesEndpoint: 'audiences',
        audiencesKey: 'audiences',
        pixelsEndpoint: 'uet-tags',
        pixelsKey: 'uetTags',
        supportsUetCreate: true,
      }}
    />
  )
}
