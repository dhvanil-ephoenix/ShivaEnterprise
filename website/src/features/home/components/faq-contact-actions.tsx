'use client';

import { IconArrowUpRight, IconBrandWhatsapp, IconMail } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';

export function FaqContactActions() {
  const { t } = useLanguage();
  const { email } = siteConfig.contact;

  return (
    <figcaption className="fq__contact m-tab-2">
      <span className="fq__contact-label">{t('home.specific.contact_our_team')}</span>
      <a
        className="fq__contact-link"
        href="/api/whatsapp"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="fq__contact-icon fq__contact-icon--whatsapp"><IconBrandWhatsapp size={20} aria-hidden /></span>
        <span>WhatsApp</span>
        <IconArrowUpRight className="fq__contact-arrow" size={15} aria-hidden />
      </a>
      <a className="fq__contact-link fq__contact-link--email" href={`mailto:${email}`}>
        <span className="fq__contact-icon"><IconMail size={18} aria-hidden /></span>
        <span>{email}</span>
        <IconArrowUpRight className="fq__contact-arrow" size={15} aria-hidden />
      </a>
    </figcaption>
  );
}
