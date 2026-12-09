'use client';
import { useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileUploader } from '@/components/file-uploader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { CatalogFilter } from '@/components/forms/catalog-filter';
import { testimonialImageTypes, uploadTestimonialImage } from '@/lib/upload';
import { testimonialsQueryOptions } from './api/queries';
import { deleteTestimonial, saveTestimonial, type Testimonial, type TestimonialInput } from './api/service';

type Form = Omit<TestimonialInput, 'imageKey'>;
const empty: Form = { name: '', location: '', description: '', rating: 5 };

export default function TestimonialsManager() {
  const queryClient = useQueryClient();
  const { data: reviews = [], isPending, isError, isFetching, refetch } = useQuery(testimonialsQueryOptions);
  const [form, setForm] = useState<Form>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [removePhoto, setRemovePhoto] = useState(false);
  const uploadedPhoto = useRef<{ file: File; key: string } | null>(null);
  const currentPhoto = reviews.find(review => review.id === editing)?.imageUrl;

  async function syncReviews(update: (reviews: Testimonial[]) => Testimonial[]) {
    const { queryKey } = testimonialsQueryOptions;
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<Testimonial[]>(queryKey, previous => update(previous ?? []));
    void queryClient.invalidateQueries({ queryKey });
  }

  function resetPhoto() {
    setPhotos([]);
    setRemovePhoto(false);
    uploadedPhoto.current = null;
  }

  function clearForm() {
    setEditing(null);
    setForm(empty);
    resetPhoto();
  }

  function edit(review: Testimonial) {
    setEditing(review.id);
    setForm({ name: review.name, location: review.location, description: review.description, rating: review.rating });
    resetPhoto();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const photo = photos[0];
      let imageKey: string | null | undefined = removePhoto ? null : undefined;
      if (photo) {
        try {
          if (uploadedPhoto.current?.file !== photo) {
            uploadedPhoto.current = { file: photo, key: await uploadTestimonialImage(photo) };
          }
          imageKey = uploadedPhoto.current.key;
        } catch {
          toast.error('Could not upload the customer photo. Try again.');
          return;
        }
      }
      const saved = await saveTestimonial(editing, { ...form, imageKey });
      await syncReviews(previous => previous.some(review => review.id === saved.id)
        ? previous.map(review => review.id === saved.id ? saved : review)
        : [...previous, saved]);
      clearForm();
      toast.success('Testimonial saved');
    } catch { toast.error('Could not save testimonial'); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!window.confirm('Delete this testimonial?')) return;
    setBusy(true);
    try {
      await deleteTestimonial(id);
      await syncReviews(previous => previous.filter(review => review.id !== id));
      if (editing === id) clearForm();
      toast.success('Testimonial deleted');
    } catch { toast.error('Could not delete testimonial'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-8">
    <form onSubmit={save} className="max-w-2xl space-y-4 rounded-lg border p-5">
      <h2 className="text-lg font-semibold">{editing ? 'Edit testimonial' : 'Add testimonial'}</h2>
      <div className="space-y-1"><label htmlFor="testimonial-name">Customer name</label><Input id="testimonial-name" required maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
      <div className="space-y-1"><label htmlFor="testimonial-location">Location and role</label><Input id="testimonial-location" required maxLength={160} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Muscat, Oman · Contractor" /></div>
      <div className="space-y-1"><span>Rating</span><CatalogFilter label='Rating' value={String(form.rating)}
        onChange={value => setForm({ ...form, rating: Number(value) })}
        options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: `${n} / 5` }))} /></div>
      <div className="space-y-1"><label htmlFor="testimonial-review">Review</label><Textarea id="testimonial-review" required maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      <fieldset className="space-y-3" disabled={busy}>
        <legend className="font-medium">Customer photo <span className="text-muted-foreground font-normal">(optional)</span></legend>
        {currentPhoto && photos.length === 0 && <div className="flex items-center gap-3">
          {!removePhoto && <Image src={currentPhoto} alt={form.name} width={56} height={56} unoptimized className="size-14 rounded-full object-cover" />}
          <Button type="button" size="sm" variant="outline" onClick={() => setRemovePhoto(previous => !previous)}>
            {removePhoto ? 'Keep current photo' : 'Remove current photo'}
          </Button>
        </div>}
        <FileUploader value={photos} onValueChange={busy ? undefined : setPhotos} accept={testimonialImageTypes}
          disabled={busy} maxSize={10 * 1024 * 1024} className="h-32" />
      </fieldset>
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add testimonial'}</Button>{editing && <Button type="button" variant="outline" disabled={busy} onClick={clearForm}>Cancel</Button>}</div>
    </form>
    <div className="space-y-3">
      {isPending && <p role="status">Loading testimonials…</p>}
      {isError && <div className="flex flex-wrap items-center gap-3">
        <p role="alert">Could not refresh testimonials.</p>
        <Button type="button" variant="outline" disabled={isFetching} onClick={() => void refetch()}>Retry</Button>
      </div>}
      {!isPending && !isError && reviews.length === 0 && <p>No testimonials added yet.</p>}
      {reviews.map(review => <article key={review.id} className="max-w-2xl space-y-2 rounded-lg border p-4">
      <div className="flex items-center gap-3">
        {review.imageUrl && <Image src={review.imageUrl} alt="" width={40} height={40} unoptimized className="size-10 rounded-full object-cover" />}
        <div><p className="text-sm font-medium">{review.name} · {review.location}</p><p aria-label={review.rating + ' out of 5 stars'}>{'★'.repeat(review.rating)}</p></div>
      </div>
      <p>{review.description}</p><div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => edit(review)}>Edit</Button><Button type="button" variant="destructive" disabled={busy} onClick={() => remove(review.id)}>Delete</Button></div></article>)}</div>
  </div>;
}

