import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found | Shiva Enterprise',
  description: 'The page you requested could not be found.',
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return (
    <div className="site-container pt-[calc(var(--site-inner-header-height)+2rem)] pb-16">
      <div className="page-hero-title">
        <h1>Page not found</h1>
      </div>
      <p className="mt-4">The page you requested may have moved or been removed.</p>
      <Link href="/" className="mt-6 inline-block font-semibold underline">
        Back to home
      </Link>
    </div>
  );
}
