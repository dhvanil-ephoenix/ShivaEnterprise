'use client';

import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';

import Link from 'next/link';
import { IconArrowRight, IconArrowUpRight, IconFileText, IconShieldLock } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import styles from './legal-page.module.css';

const sectionIds = {
  privacy: ['information-you-provide', 'how-we-use-it', 'external-services', 'your-choices', 'contact'],
  terms: ['products-and-availability', 'inquiries-and-quotations', 'website-content', 'external-services', 'contact'],
} as const;

type LegalPageKind = keyof typeof sectionIds;
const policyKinds: readonly LegalPageKind[] = ['privacy', 'terms'];

export function LegalPage({ kind }: { kind: LegalPageKind }) {
  const { t } = useLanguage();
  const title = t(`legal.${kind}.title`);
  const PageIcon = kind === 'privacy' ? IconShieldLock : IconFileText;
  const sections = sectionIds[kind].map((id, index) => ({
    id,
    title: t(`legal.${kind}.section${index + 1}_title`),
    body: t(`legal.${kind}.section${index + 1}_body`, {
      email: siteConfig.contact.email,
      phone: siteConfig.contact.primaryPhone,
    }),
  }));

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <PageBreadcrumb items={[{ label: title }]} />
        <div className="site-container">
          <div className="page-hero-grid">
            <div>
              <div className="page-hero-title">
                <p className="shiva-eyebrow">{t(`legal.${kind}.eyebrow`)}</p>
                <h1>{title}</h1>
              </div>
              <p className="type-lead page-hero-lead">{t(`legal.${kind}.intro`)}</p>
            </div>
            <PageIcon className={styles.heroIcon} stroke={1.25} aria-hidden="true" />
          </div>
          <nav className={styles.policyNav} aria-label={t('legal.policies')}>
            {policyKinds.map(policy => (
              <Link key={policy} href={`/${policy}`} aria-current={policy === kind ? 'page' : undefined}>
                {t(`legal.${policy}.title`)}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className={`site-container ${styles.document}`}>
        <nav className={styles.contents} aria-labelledby="policy-contents">
          <p id="policy-contents">{t('legal.contents')}</p>
          <ul>
            {sections.map(section => (
              <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
            ))}
          </ul>
        </nav>

        <article className={styles.readingColumn} aria-label={title}>
          {sections.map(section => (
            <section key={section.id} id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              <p className="description-copy">{section.body}{section.id === 'contact' && <> {t('buyingGuide.' + kind)}</>}</p>
            </section>
          ))}

          <div className={styles.contact}>
            <h3>{siteConfig.legalName}</h3>
            <p>{t('legal.office_location', { city: siteConfig.offices.corporate.city, phone: siteConfig.contact.primaryPhone })}</p>
            <div className={styles.actions}>
              <Link href="/contact#contact-form">{t('legal.contact_team')} <IconArrowRight size={17} aria-hidden="true" /></Link>
              <a href={siteConfig.contact.whatsappLink} target="_blank" rel="noopener noreferrer">
                {t('legal.chat_whatsapp')} <IconArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <Link className={styles.catalog} href="/products">{t('legal.catalog')} <IconArrowRight size={17} aria-hidden="true" /></Link>
        </article>
      </div>
    </div>
  );
}
