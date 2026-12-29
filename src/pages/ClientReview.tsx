import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, XCircle } from 'lucide-react'
import { toast } from 'sonner'

export default function ClientReview() {
  const { token } = useParams<{ token: string }>()
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) return
    api.get(`/review/${token}`)
      .then((r) => setData(r.data))
      .catch(() => setError('This review link is invalid or has expired.'))
  }, [token])

  const decide = async (decision: 'approved' | 'rejected') => {
    setSubmitting(true)
    try {
      await api.post(`/review/${token}/decision`, { decision, reviewerName: reviewerName || 'External Reviewer', note })
      toast.success(`Post ${decision}`)
      const refreshed = await api.get(`/review/${token}`)
      setData(refreshed.data)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to submit decision')
    } finally {
      setSubmitting(false)
    }
  }

  if (error) return <div className="min-h-screen flex items-center justify-center p-6 text-sm text-destructive">{error}</div>
  if (!data) return <div className="min-h-screen flex items-center justify-center p-6 text-sm text-muted-foreground">Loading review...</div>

  const { post, review } = data
  const alreadyDecided = review.status !== 'active'

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Content Approval Review</CardTitle>
            <Badge variant="outline" className="uppercase">{post.platform}</Badge>
          </div>
          <CardDescription>Status: {review.status}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {post.mediaUrl && (
            <img src={post.mediaUrl} alt="Post preview" className="rounded-md max-h-64 w-full object-cover border" />
          )}
          <div className="rounded-md border p-4 text-sm whitespace-pre-wrap bg-muted/30">
            {post.contentText}
          </div>
          {alreadyDecided ? (
            <p className="text-sm text-muted-foreground">
              Decided as <strong>{review.status}</strong> by {review.reviewerName || 'Reviewer'}.
              {review.reviewerNote ? ` Note: "${review.reviewerNote}"` : ''}
            </p>
          ) : (
            <div className="space-y-3">
              <Input placeholder="Your name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} />
              <Textarea placeholder="Optional feedback note..." value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex gap-3">
                <Button className="flex-1" disabled={submitting} onClick={() => decide('approved')}>
                  <CheckCircle2 className="h-4 w-4 mr-1.5" /> Approve Post
                </Button>
                <Button variant="destructive" className="flex-1" disabled={submitting} onClick={() => decide('rejected')}>
                  <XCircle className="h-4 w-4 mr-1.5" /> Request Changes
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
