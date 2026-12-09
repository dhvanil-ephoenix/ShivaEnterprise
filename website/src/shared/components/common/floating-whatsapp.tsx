'use client';

import { IconBrandWhatsapp } from '@tabler/icons-react';
import { siteConfig } from '@/config/site.config';
import { useLanguage } from '@/context/language-context';
import styles from './floating-whatsapp.module.css';

export function FloatingWhatsApp() {
  const { t } = useLanguage();
  const label = t('legal.chat_whatsapp');

  return (
    <a
      className={styles.button}
      href={siteConfig.contact.whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
    >
      <IconBrandWhatsapp size={30} stroke={1.8} aria-hidden="true" />
    </a>
  );
}
