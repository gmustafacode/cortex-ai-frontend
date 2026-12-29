import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Image as ImageIcon, Trash2, Upload, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Asset {
  _id: string
  publicId: string
  url: string
  resourceType: string
  title?: string
  format?: string
  bytes?: number
}

export default function MediaLibrary() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const load = () => {
    setLoading(true)
    api.get('/media-library')
      .then((r) => setAssets(r.data?.assets || []))
      .catch(() => toast.error('Failed to load media library'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const up = await api.post('/media/upload', form)
      const url = up.data?.url || up.data?.secure_url
      const publicId = up.data?.publicId || up.data?.public_id
      if (url && publicId) {
        await api.post('/media-library', {
          publicId,
          url,
          resourceType: file.type.startsWith('video') ? 'video' : 'image',
          title: file.name,
          bytes: file.size,
        })
        toast.success('Media added to library')
        load()
      } else {
        toast.error('Upload did not return a valid asset URL')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const remove = async (id: string) => {
    try {
      await api.delete(`/media-library/${id}`)
      setAssets((prev) => prev.filter((a) => a._id !== id))
      toast.success('Asset deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><ImageIcon className="h-6 w-6 text-primary" /> Media Library</h1>
          <p className="text-sm text-muted-foreground">Reusable Cloudinary-backed images and videos for your workspace.</p>
        </div>
        <label className="cursor-pointer">
          <input type="file" accept="image/*,video/*" className="hidden" onChange={onUpload} disabled={uploading} />
          <Button asChild disabled={uploading}>
            <span>
              {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
              Upload Asset
            </span>
          </Button>
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading assets...</p>
      ) : assets.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No saved assets yet. Upload images or videos to reuse across campaigns.</CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {assets.map((a) => (
            <Card key={a._id} className="overflow-hidden">
              <div className="aspect-video bg-muted flex items-center justify-center overflow-hidden">
                {a.resourceType === 'video' ? (
                  <video src={a.url} className="w-full h-full object-cover" controls />
                ) : (
                  <img src={a.url} alt={a.title || 'Media asset'} className="w-full h-full object-cover" />
                )}
              </div>
              <CardHeader className="p-3">
                <CardTitle className="text-sm truncate">{a.title || a.publicId}</CardTitle>
                <div className="flex items-center justify-between pt-1">
                  <Badge variant="outline">{a.resourceType}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => remove(a._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
