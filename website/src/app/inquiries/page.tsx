import { permanentRedirect } from 'next/navigation';

export default function InquiriesPage() {
  permanentRedirect('/contact#contact-form');
}
