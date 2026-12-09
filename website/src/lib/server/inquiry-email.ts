import 'server-only';
import nodemailer from 'nodemailer';
import { siteConfig } from '@/config/site.config';
import { translate } from '@/lib/i18n';

export interface InquiryEmail {
  name: string;
  contact: string;
  product: string;
  message: string;
  category?: string;
  source?: string;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

export function renderInquiryEmail(inquiry: InquiryEmail) {
  const rows = [
    [translate('en', 'notifications.inquiry.name'), inquiry.name],
    [translate('en', 'notifications.inquiry.contact'), inquiry.contact],
    [translate('en', 'notifications.inquiry.product'), inquiry.product],
    [translate('en', 'notifications.inquiry.category'), inquiry.category],
    [translate('en', 'notifications.inquiry.message'), inquiry.message],
    [translate('en', 'notifications.inquiry.source'), inquiry.source],
    [translate('en', 'notifications.inquiry.received'), new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const heading = translate('en', 'notifications.inquiry.heading');
  return {
    subject: translate('en', 'notifications.inquiry.subject', { company: siteConfig.name }),
    text: `${siteConfig.name}\n${heading}\n\n${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}`,
    html: `<html><body><h1>${escapeHtml(siteConfig.name)}</h1><h2>${escapeHtml(heading)}</h2><table>${rows.map(([label, value]) => `<tr><th align="left" valign="top">${escapeHtml(label)}</th><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`).join('')}</table></body></html>`,
  };
}

export async function sendInquiryEmail(inquiry: InquiryEmail): Promise<string | null> {
  const { SMTP_USER: user, SMTP_PASS: pass, TO_EMAIL: to } = process.env;
  if (!user || !pass || !to) return null;
  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  const result = await transporter.sendMail({
    from: { name: siteConfig.name, address: user },
    to,
    ...renderInquiryEmail(inquiry),
  });
  return result.messageId;
}
