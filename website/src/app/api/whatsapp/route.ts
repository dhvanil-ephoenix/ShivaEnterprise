import { siteConfig } from '@/config/site.config';

export function GET() {
  const configuredNumber = process.env.WHATSAPP_NUMBER?.trim().replace(/^\+/, '').replace(/[\s()-]/g, '') ?? '';
  const number = /^[1-9]\d{7,14}$/.test(configuredNumber) ? configuredNumber : siteConfig.contact.whatsappNumber;

  return new Response(null, {
    status: 307,
    headers: { Location: `https://wa.me/${number}`, 'Cache-Control': 'no-store' },
  });
}
