import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Building2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface Business {
  _id: string
  name: string
  category: string
  description: string
  website?: string
  brandIdentity?: { tone?: string; targetAudience?: string; valueProposition?: string }
  products: { _id: string; name: string; description?: string; price?: number; currency?: string }[]
}

export default function BusinessProfile() {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [tone, setTone] = useState('Professional')
  const [productName, setProductName] = useState('')
  const [productPrice, setProductPrice] = useState('')

  const load = () => {
    api.get('/businesses').then((r) => setBusinesses(r.data?.businesses || [])).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const createBusiness = async () => {
    if (!name.trim()) return toast.error('Business name required')
    try {
      await api.post('/businesses', { name, category: category || 'General', description, brandIdentity: { tone } })
      setName(''); setCategory(''); setDescription('')
      toast.success('Business profile created')
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create business')
    }
  }

  const addProduct = async (businessId: string) => {
    if (!productName.trim()) return toast.error('Product name required')
    try {
      await api.post(`/businesses/${businessId}/products`, {
        name: productName,
        price: productPrice ? Number(productPrice) : null,
      })
      setProductName(''); setProductPrice('')
      toast.success('Product added')
      load()
    } catch {
      toast.error('Failed to add product')
    }
  }

  const deleteBusiness = async (id: string) => {
    try {
      await api.delete(`/businesses/${id}`)
      setBusinesses((prev) => prev.filter((b) => b._id !== id))
      toast.success('Business deleted')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Building2 className="h-6 w-6 text-primary" /> Business Profiles</h1>
        <p className="text-sm text-muted-foreground">Manage brand identity, tone, and product catalogs for brand-aware AI generation.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Add Business Profile</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <Input placeholder="Business name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input placeholder="Category (e.g. SaaS, Retail)" value={category} onChange={(e) => setCategory(e.target.value)} />
            <Input placeholder="Brand tone" value={tone} onChange={(e) => setTone(e.target.value)} />
          </div>
          <Textarea placeholder="Short description and value proposition..." value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button onClick={createBusiness}><Plus className="h-4 w-4 mr-1" /> Create Business</Button>
        </CardContent>
      </Card>

      {businesses.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No business profiles yet.</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {businesses.map((b) => (
            <Card key={b._id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>{b.name}</CardTitle>
                  <CardDescription>{b.category} · Tone: {b.brandIdentity?.tone || 'Professional'}</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteBusiness(b._id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {b.description && <p className="text-sm text-muted-foreground">{b.description}</p>}
                <div className="border-t pt-3 space-y-2">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Product Catalog ({b.products?.length || 0})</p>
                  <div className="flex gap-2">
                    <Input placeholder="Product name" value={productName} onChange={(e) => setProductName(e.target.value)} />
                    <Input placeholder="Price (USD)" type="number" className="w-32" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} />
                    <Button variant="outline" onClick={() => addProduct(b._id)}>Add</Button>
                  </div>
                  {(b.products || []).map((p) => (
                    <div key={p._id} className="flex items-center justify-between text-sm border rounded px-3 py-1.5">
                      <span>{p.name}</span>
                      <span className="text-muted-foreground">{p.price != null ? `$${p.price}` : '—'}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
