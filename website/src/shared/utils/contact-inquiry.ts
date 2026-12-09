export interface ContactInquiryOptions {
  product?: string;
  category?: string;
}

export function contactInquiryHref(options: ContactInquiryOptions = {}) {
  const params = new URLSearchParams();
  if (options.product?.trim()) params.set('product', options.product.trim());
  if (options.category?.trim()) params.set('category', options.category.trim());
  const query = params.toString();
  return `/contact#contact-form${query ? `?${query}` : ''}`;
}

export function inquiryParams(search: string, hash: string) {
  const prefix = '#contact-form?';
  return new URLSearchParams(hash.startsWith(prefix) ? hash.slice(prefix.length) : search);
}
