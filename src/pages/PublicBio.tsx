import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '@/lib/api'
import { ExternalLink } from 'lucide-react'

export default function PublicBio() {
  const { slug } = useParams<{ slug: string }>()
  const [page, setPage] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!slug) return
    api.get(`/bio/public/${slug}`)
      .then((r) => setPage(r.data?.page))
      .catch(() => setError('This bio page does not exist or is unpublished.'))
  }, [slug])

  const openLink = async (link: any) => {
    try {
      await api.post(`/bio/public/${slug}/click/${link._id}`)
    } catch { /* non-blocking */ }
    window.open(link.url, '_blank', 'noopener,noreferrer')
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center p-6 text-sm text-muted-foreground">{error}</div>
  }
  if (!page) {
    return <div className="min-h-screen flex items-center justify-center p-6 text-sm text-muted-foreground">Loading...</div>
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: page.backgroundColor || '#0f172a' }}>
      <div className="w-full max-w-md space-y-5 text-center text-white">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">{page.title}</h1>
          {page.bio && <p className="text-sm text-white/80">{page.bio}</p>}
        </div>
        <div className="space-y-3">
          {(page.links || []).map((l: any) => (
            <button
              key={l._id}
              onClick={() => openLink(l)}
              className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: page.themeColor || '#6366f1' }}
            >
              {l.title} <ExternalLink className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
        <p className="text-xs text-white/50 pt-4">Powered by Cortex AI</p>
      </div>
    </div>
  )
}
