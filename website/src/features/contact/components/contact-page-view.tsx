'use client';

import { PageBreadcrumb } from '@/shared/components/common/page-breadcrumb';
import { HeroSectionLink } from '@/shared/components/common/hero-section-link';

import { ContactInquiryForm } from './contact-inquiry-form';

import { type MouseEvent } from 'react';
import Link from 'next/link';
import { useLenis } from 'lenis/react';
import {
  IconArrowUpRight, IconBrandWhatsapp, IconMail, IconMapPin, IconPhoneCall
} from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { CONTACT_OFFICES } from '@/config/contact';
import styles from './contact-page.module.css';

function CreativeContactFlow() {
  const { locale, t } = useLanguage();
  const lenis = useLenis();

  const startConversation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = document.getElementById('contact-form');
    if (!target) return;
    const offset = (document.querySelector('.site-header-navbar')?.getBoundingClientRect().height ?? 80) + 24;
    const top = window.scrollY + target.getBoundingClientRect().top - offset;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lenis) lenis.scrollTo(top, { immediate: reduce, duration: 1.1, force: true });
    else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
    // Focus the form without opening the mobile keyboard mid-scroll.
    target.focus({ preventScroll: true });
  };

  const contacts = [
    { label: t('contact.page.inq_general'), value: siteConfig.contact.primaryPhone, href: `tel:${siteConfig.contact.primaryPhoneRaw}`, Icon: IconPhoneCall },
    { label: t('contact.page.inq_sales'), value: siteConfig.contact.secondaryPhone, href: `tel:${siteConfig.contact.secondaryPhoneRaw}`, Icon: IconPhoneCall },
    { label: t('contact.page.inq_write'), value: siteConfig.contact.email, href: `mailto:${siteConfig.contact.email}`, Icon: IconMail },
    { label: t('contact.page.inq_prefer_msg'), value: t('contact.page.inq_connect_wa'), href: siteConfig.contact.whatsappLink, Icon: IconBrandWhatsapp },
  ];

  return (
    <div className={styles.page} lang={locale}>
      <PageBreadcrumb items={[{ label: t('navbar.contact') }]} />
      <section className={`site-container ${styles.container}`} aria-labelledby="contact-title">
        <div className={`page-hero-grid ${styles.heroHeading}`}>
          <div>
            <div className="page-hero-title">
              <p className={`${styles.eyebrow} shiva-eyebrow`}>{t('contact.page.hero_eyebrow')}</p>
              <h1 id="contact-title">
                {t('contact.page.hero_title_1')} {t('contact.page.hero_title_2')}
              </h1>
            </div>
            <p className={styles.locationNote}>
              <IconMapPin size={16} stroke={1.6} aria-hidden />
              {t('contact.page.crumb_subtitle')}
            </p>
          </div>
          <div className={styles.heroAside}>
            <p className="type-lead page-hero-lead">{t('contact.page.hero_lead')}</p>
            <HeroSectionLink href="#contact-form" onClick={startConversation}>{t('contact.page.hero_start_conv')}</HeroSectionLink>
          </div>
        </div>
        <div className={styles.heroFootnote}><span>{t('contact.page.hero_foot_1')}</span><span>{t('contact.page.hero_foot_2')}</span></div>
      </section>

      <section className={`site-container ${styles.container} ${styles.desk}`} aria-label={t('contact.page.desk_aria')}>
        <aside className={styles.concierge}>
          <div className={styles.conciergeTop}><span className={`${styles.eyebrow} shiva-eyebrow`}>{t('contact.page.desk_eyebrow')}</span><span className={styles.deskMark} aria-hidden>↗</span></div>
          <h2>{t('contact.page.desk_title_1')}<br /><span>{t('contact.page.desk_title_2')}</span></h2>
          <p className={`${styles.conciergeIntro} type-compact-description`}>{t('contact.page.desk_intro')} {t('buyingGuide.contact')}</p>
          <div className={styles.contactLinks}>
            {contacts.map(({ label, value, href, Icon }) => <a key={href} href={href} {...(href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              <span className={styles.contactIcon}><Icon size={20} stroke={1.6} aria-hidden /></span>
              <span className={styles.contactText}><span>{label}</span><strong>{href.startsWith('tel:') ? value.replaceAll(' ', '\u00a0') : value}</strong></span>
              <IconArrowUpRight size={19} aria-hidden />
            </a>)}
          </div>
          <div className={styles.conciergeFooter}><IconMapPin size={17} aria-hidden /><span>{[siteConfig.offices.corporate.city, siteConfig.offices.head.city].join(' & ')}<small>{t('contact.page.desk_locations_sub')}</small></span></div>
          <span className={styles.conciergeWord} aria-hidden>{t('contact.page.decorative_hello')}</span>
        </aside>

        <ContactInquiryForm />
      </section>

      <section id="offices" className={`site-container ${styles.container} ${styles.offices} scroll-mt-[100px]`} aria-labelledby="offices-title">
        <header className={styles.officeHeading}><div><p className={`${styles.eyebrow} shiva-eyebrow`}>{t('contact.page.offices_eyebrow')}</p><h2 id="offices-title">{t('contact.page.offices_title')}</h2></div><p className="type-compact-description">{t('contact.page.offices_intro')}</p></header>
        <div className={styles.officeGrid}>{CONTACT_OFFICES.map((office, index) => {
          const officeName = office.name;
          return (
            <article key={office.city} className={styles.office}>
              <div className={styles.officeTop}><span>{t(office.tagKey)}</span><span>0{index + 1} / {t('contact.page.region_label')}</span></div>
              <div className={styles.officeBody}><div><h3>{officeName}</h3><address>{office.address}</address><a className={styles.officePhone} href={`tel:${office.phoneRaw}`}><IconPhoneCall size={16} aria-hidden />{t('common.officePhone')}: {office.phone.replaceAll(' ', '\u00a0')}</a></div><span className={styles.locationMark}><IconMapPin size={32} stroke={1.2} aria-hidden /></span></div>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.query)}`} target="_blank" rel="noopener noreferrer" className={styles.directions}>{t('contact.page.get_directions')}<span><IconArrowUpRight size={21} aria-hidden /></span><span className={styles.srOnly}> — {officeName}</span></a>
              <span className={styles.cityWatermark} aria-hidden>{office.city}</span>
            </article>
          );
        })}</div>
        <div className={styles.closing}><p>{t('contact.page.closing_question')}</p><Link href="/products">{t('contact.page.closing_link')}<IconArrowUpRight size={20} aria-hidden /></Link></div>
      </section>
    </div>
  );
}

export default function ContactPage() {
  return <CreativeContactFlow />;
}
