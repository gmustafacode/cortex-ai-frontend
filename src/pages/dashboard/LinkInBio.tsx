import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Link2, Plus, Trash2, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'

interface BioLink {
  _id?: string
  title: string
  url: string
  clicks?: number
}

interface BioPage {
  _id: string
  slug: string
  title: string
  bio: string
  views: number
  published: boolean
  links: BioLink[]
}

export default function LinkInBio() {
  const [pages, setPages] = useState<BioPage[]>([])
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [bio, setBio] = useState('')
  const [linkTitle, setLinkTitle] = useState('')
  const [linkUrl, setLinkUrl] = useState('')

  const load = () => {
    api.get('/bio').then((r) => setPages(r.data?.pages || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const createPage = async () => {
    if (!slug.trim() || !title.trim()) return toast.error('Slug and title required')
    try {
      await api.post('/bio', { slug: slug.trim().toLowerCase(), title: title.trim(), bio })
      setSlug(''); setTitle(''); setBio('')
      toast.success('Link-in-bio page created')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create bio page')
    }
  }

  const addLink = async (page: BioPage) => {
    if (!linkTitle.trim() || !/^https?:\/\//i.test(linkUrl.trim())) {
      return toast.error('Enter a link title and a valid https:// URL')
    }
    try {
      await api.put(`/bio/${page._id}`, {
        links: [...(page.links || []), { title: linkTitle.trim(), url: linkUrl.trim() }],
      })
      setLinkTitle(''); setLinkUrl('')
      toast.success('Link added')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add link')
    }
  }

  const deletePage = async (id: string) => {
    try {
      await api.delete(`/bio/${id}`)
      setPages((prev) => prev.filter((p) => p._id !== id))
      toast.success('Bio page deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Link2 className="h-6 w-6 text-primary" /> Link-in-Bio Hub</h1>
        <p className="text-sm text-muted-foreground">Build shareable landing pages for Instagram, TikTok, YouTube, and X bios with real click tracking.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Create Bio Page</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Slug (e.g. my-brand)" value={slug} onChange={(e) => setSlug(e.target.value)} />
            <Input placeholder="Page Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <Textarea placeholder="Short bio description..." value={bio} onChange={(e) => setBio(e.target.value)} />
          <Button onClick={createPage}><Plus className="h-4 w-4 mr-1" /> Create Page</Button>
        </CardContent>
      </Card>

      {pages.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No bio pages yet.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {pages.map((p) => (
            <Card key={p._id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {p.title}
                    <Badge variant="outline">{p.views} views</Badge>
                  </CardTitle>
                  <CardDescription>
                    <a href={`/bio/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      /bio/{p.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deletePage(p._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {p.bio && <p className="text-sm text-muted-foreground">{p.bio}</p>}
                <div className="flex flex-wrap gap-2">
                  <Input className="flex-1 min-w-[160px]" placeholder="Link title" value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
                  <Input className="flex-1 min-w-[200px]" placeholder="https://example.com" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
                  <Button variant="outline" onClick={() => addLink(p)}>Add Link</Button>
                </div>
                {(p.links || []).map((l, idx) => (
                  <div key={l._id || idx} className="flex items-center justify-between text-sm border rounded px-3 py-1.5">
                    <span className="truncate">{l.title} — <span className="text-muted-foreground">{l.url}</span></span>
                    <Badge variant="outline">{l.clicks || 0} clicks</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
