'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { IconArrowUpRight, IconClipboardList, IconPlus, IconSearch, IconShieldCheck, IconWorld } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { useCatalog } from '@/context/catalog-context';
import { brandPath } from '@/lib/catalog-navigation';
import { machineryQuestions } from '@/config/machinery-questions';
import { HERO_SLIDES } from '@/config/hero';
import { officeAddress, siteConfig } from '@/config/site.config';
import { AppButton } from '@/shared/components/common/app-button';
import { SafeImage } from '@/shared/components/common/no-image-placeholder';
import { ContactInquiryForm } from '@/features/contact/components/contact-inquiry-form';
import { useArcoMotion } from '../lib/use-arco-motion';
import { CategoriesGrid } from './categories-grid';
import { BrandPartners } from './brand-partners';
import { FaqContactActions } from './faq-contact-actions';
import { HotProducts } from './hot-products';
import { Testimonials } from './testimonials';
import type { Testimonial } from '../lib/testimonials';
import styles from './home-theme.module.css';
import './arco-home.css';

const BRAND_PREVIEW_COUNT = 4;

const process = [
 ['explore_products', 'browse_by_category_brand_or_search_'],
 ['add_to_inquiry', 'select_multiple_products_and_add_to'],
 ['submit_requirements', 'share_your_business_details_country'],
 ['receive_quotation', 'our_team_will_get_back_to_you_with_'],
] as const;

// Adapted from the supplied 8B Arco template. See ../template-NOTICE.md.
export function TemplateHomePage({ testimonials = [] }: { testimonials?: Testimonial[] }) {
 const {t,locale}=useLanguage();
 const catalog=useCatalog();
 const root=useRef<HTMLDivElement>(null);
 const verifiedBrands = catalog.brands.filter(brand => catalog.products.some(product => product.brand?.id === brand.id));
 useArcoMotion(root, locale);
 const photo = (src: string | undefined | null, alt: string, priority = false) => (
   <SafeImage
     src={src || undefined}
     alt={alt}
     className={src?.startsWith('/images/') ? 'machinery-photo' : undefined}
     width={1400}
     height={1000}
     sizes="(max-width: 860px) 100vw, 65vw"
     priority={priority}
   />
 );
 const eyebrow=(text:string)=> <p className="shiva-eyebrow" data-rise>{text}</p>;
 const heading=(label:string,text:string,id?:string)=> <div className="m-heading">{eyebrow(label)}<h2 id={id} className="m-text-2" data-rise>{text}</h2></div>;
 const questions = machineryQuestions(locale);
 return <div ref={root} className={`arcoHome ${styles.layout}`} lang={locale}>
  <CategoriesGrid>
    <HotProducts />
    <section id="workshop" aria-labelledby="workshop-title" className="ws">
      <div className="site-container-wide ws__grid">
        <div className="ws__text">
          {heading(t('home.storyCopy.story'),t('home.storyCopy.origin'),'workshop-title')}
          <p className="type-lead">{t('home.hero.slide1.description')}</p>
          <div className="ws__cols" data-dock>
            <div className="ws__col">
              <IconWorld className="ws__feature-icon" size={19} aria-hidden="true" />
              <strong className="ws__col-title">{t('home.storyCopy.network')}</strong>
              <p className="description-copy m-text">{t('home.brands.we_supply_machinery_from_leading_br')}</p>
            </div>
            <div className="ws__col">
              <IconShieldCheck className="ws__feature-icon" size={19} aria-hidden="true" />
              <strong className="ws__col-title">{t('home.storyCopy.quality')}</strong>
              <p className="description-copy m-text">{t('home.welcome.dedicated_to_empowering_farmers_wit')}</p>
            </div>
          </div>
          <div className="ws__brands">
            <div className="ws__brands-head">
              <span className="ws__brands-eyebrow">{t('home.storyCopy.partners')}</span>
              <span className="ws__brands-count">{verifiedBrands.length} {t('home.storyCopy.brands')}</span>
            </div>
            <div className="home-brand-list" id="home-story-brands">
              {verifiedBrands.slice(0, BRAND_PREVIEW_COUNT).map(brand => (
                <Link key={brand.id} href={brandPath(brand.slug || brand.id)} className="ws__brand-tag">
                  {brand.name}
                </Link>
              ))}
              {verifiedBrands.length > BRAND_PREVIEW_COUNT && (
                <Link href="/brands" className="ws__brand-more">
                  {t('home.categories.view_more')}
                  <IconArrowUpRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
          <div className="ws__actions">
            <AppButton href="/about" variant="dark">{t('nav.aboutUs')}</AppButton>
            <Link href="/contact" className="m-link m-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {t('home.storyCopy.inquire')} <IconArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <figure className="ws__photo" data-notch>
          {photo('/images/export/global-shipping-port-hd.webp',t('home.whyUs.global_seaport_machinery_export_-_s'))}
          <figcaption className="ws__cap m-tab-3 m-text-3">{siteConfig.name} · {siteConfig.offices.region}</figcaption>
        </figure>
      </div>
    </section>
  </CategoriesGrid>

  <section id="plans" aria-labelledby="plans-title" className="pl"><div className="site-container-wide"><div className="pl__head">{heading(t('home.storyCopy.sourcing'),t('home.storyCopy.choose'),'plans-title')}<p className="type-lead">{t('home.specific.send_us_your_requirements_and_get_a')}</p></div><div className="pl__panel">{[false,true].map(custom=><article className="pl__plan" key={String(custom)}><h3 className="m-text-5">{custom?t('home.specific.custom_sourcing'):t('home.featured.machinery_collection')}</h3><p className="pl__price">{custom?t('home.storyCopy.requirements'):t('home.storyCopy.selection')}</p><ul className="pl__list" data-dock>{(custom?['home.exportProcess.share_your_business_details_country','home.specific.send_us_your_requirements_and_get_a','home.exportProcess.requirements']:['home.exportProcess.browse_by_category_brand_or_search_','home.exportProcess.select_multiple_products_and_add_to','home.featured.powerful_reliable_and_export-ready_']).map(k=><li className="description-copy m-text" key={k}>{t(k)}</li>)}</ul><AppButton href={custom?'/contact#contact-form':'/products'} variant={custom?'white':'dark'}>{custom?t('common.getQuote'):t('home.hero.explore_products')}</AppButton></article>)}<span className="pl__or">{t('home.storyCopy.or')}</span></div></div></section>

  <section id="service" className="se" aria-labelledby="service-heading">
    <div className="se__stage">
      <div className="se__sticky site-container-wide">
        <header className="se__head">
          {eyebrow(t('home.storyCopy.process'))}
          <h2 id="service-heading" data-rise>
            {t('home.storyCopy.simpler')}
            <span>{t('home.storyCopy.machinery')}</span>
          </h2>
          <p className="type-lead">{t('home.exportProcess.from_exploring_the_right_machinery_')}</p>
        </header>
        <div className="se__viewport">
          <ol className="se__track">
            {process.map(([titleKey, descriptionKey], i) => {
              const stepNum = String(i + 1).padStart(2, '0');
              const stepEyebrow = t('home.exportProcess.step_label', { num: stepNum });
              const isPhoto = i % 2 !== 0;

              if (isPhoto) {
                return (
                  <li className="se__step se__step--photo" key={titleKey}>
                    <span className="se__num m-tab" aria-hidden="true">{stepNum}</span>
                    <figure><span className="se__photo">{photo(HERO_SLIDES[i === 1 ? 1 : 2].image, t(HERO_SLIDES[i === 1 ? 1 : 2].imageLabelKey))}</span></figure>
                    <div className="se__text">
                      <span className="se__eyebrow">{stepEyebrow}</span>
                      <h3>{t('home.exportProcess.' + titleKey)}</h3>
                      <p className="description-copy">{t('home.exportProcess.' + descriptionKey)}</p>
                    </div>
                  </li>
                );
              }

              const StepIcon = i === 0 ? IconSearch : IconClipboardList;
              const checkKeys = i === 0
                ? ['nav.categories', 'nav.products', 'home.brands.title']
                : ['home.exportProcess.business_details', 'home.exportProcess.country', 'home.exportProcess.requirements'];

              return (
                <li className="se__step" key={titleKey}>
                  <span className="se__num m-tab" aria-hidden="true">{stepNum}</span>
                  <div className="se__head-row">
                    <span className="se__icon-chip" aria-hidden="true">
                      <StepIcon size={20} stroke={1.8} />
                    </span>
                  </div>
                  <div className="se__body">
                    <div className="se__content">
                      <span className="se__eyebrow">{stepEyebrow}</span>
                      <h3 className="se__title">{t('home.exportProcess.' + titleKey)}</h3>
                      <p className="description-copy se__desc">{t('home.exportProcess.' + descriptionKey)}</p>
                    </div>
                    <div className="se__pills-section">
                      <ul className="se__checks">
                        {checkKeys.map((key) => (
                          <li key={key}>
                            <span className="se__check-dot" aria-hidden="true" />
                            <span>{t(key)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  </section>

  <section id="faq" className="fq" aria-labelledby="faq-title">
    <div className="site-container-wide">
      <div className="fq__head">
        {heading(t('home.storyCopy.support'),t('home.storyCopy.before'),'faq-title')}
      </div>
      <div className="fq__grid">
        <figure className="fq__call">
          <div className="fq__photo" data-notch>
            {photo(HERO_SLIDES[1].image,t('home.hero.slide2.title1'))}
          </div>
          <FaqContactActions />
        </figure>
        <div className="fq__list">
          {questions.map(([question, answer], index) => (
            <details key={question} name="home-faq" open={index === 0}>
              <summary>
                {question}
                <span className="fq__toggle" aria-hidden="true"><IconPlus size={18} /></span>
              </summary>
              <p className="description-copy m-text">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  </section>

  <BrandPartners />
  <Testimonials initial={testimonials} />
  <section id="contact" className="ct">
    <div className="site-container-wide ct__wrap">
      <div className="ct__panel">
        <div className="ct__form"><ContactInquiryForm/></div>
        <figure>
          <SafeImage
            src="/images/export/global-shipping-port-hd.webp"
            alt={t('home.specific.custom_sourcing')}
            fill
            sizes="min(93vw, 1400px)"
          />
        </figure>
        <ul className="ct__pills">
          <li><span className="m-text-3">{t('common.corporateOffice')}</span><address>{officeAddress('corporate')}</address></li>
          <li><span className="m-text-3">{t('nav.callUs')}</span><a href={`tel:${siteConfig.contact.primaryPhoneRaw}`}>{siteConfig.contact.primaryPhone}</a></li>
          <li><span className="m-text-3">{t('home.storyCopy.write')}</span><a href={`mailto:${siteConfig.contact.email}`}>{siteConfig.contact.email}</a></li>
        </ul>
      </div>
    </div>
  </section>
 </div>;
}
