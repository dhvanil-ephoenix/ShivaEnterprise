'use client';

import { recordSiteEvent } from '@/lib/site-events';

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useLenis } from 'lenis/react';
import { IconArrowRight, IconArrowUpRight, IconBrandWhatsapp, IconCheck, IconLoader2, IconMinus, IconPlus } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import { CONTACT_INTERESTS, type ContactInterest } from '@/config/contact';
import { inquiryParams } from '@/shared/utils/contact-inquiry';
import styles from './contact-page.module.css';

interface ContactPayload {
  name: string;
  phone: string;
  email: string;
  interest: string;
  message: string;
}

type FieldKey = 'name' | 'phone' | 'email' | 'message';

type Status = 'idle' | 'sending' | 'sent' | 'error';

const EMPTY: ContactPayload = { name: '', phone: '', email: '', interest: '', message: '' };
const featuredInterests = CONTACT_INTERESTS.slice(0, 4);
const additionalInterests = CONTACT_INTERESTS.slice(4);

function messageUrl(data: ContactPayload, t: ReturnType<typeof useLanguage>['t']) {
  const lines = [
    t('contact.whatsapp.greeting', { company: siteConfig.name }),
    t('contact.whatsapp.name', { name: data.name }),
    t('contact.whatsapp.phone', { phone: data.phone }),
    data.email ? t('contact.whatsapp.email', { email: data.email }) : '',
    data.interest ? t('contact.whatsapp.interest', { interest: data.interest }) : '',
    data.message ? t('contact.whatsapp.message', { message: data.message }) : '',
  ].filter(Boolean);
  return `${siteConfig.contact.whatsappLink}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function ContactInquiryForm({ onSubmit }: { onSubmit?: (data: ContactPayload) => Promise<void> | void; }) {
  const { t } = useLanguage();
  const lenis = useLenis();
  const [values, setValues] = useState<ContactPayload>(EMPTY);
  const [showMoreInterests, setShowMoreInterests] = useState(false);
  const interestsId = useId();
  const interestToggleRef = useRef<HTMLButtonElement>(null);

  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const [status, setStatus] = useState<Status>('idle');

  const [preparedUrl, setPreparedUrl] = useState('');

  const successRef = useRef<HTMLHeadingElement>(null);

  const nameRef = useRef<HTMLInputElement>(null);

  const restoreFocus = useRef(false);

  useEffect(() => {
    const params = inquiryParams(window.location.search, window.location.hash);
    const product = params.get('product')?.trim();
    const category = params.get('category')?.trim();
    const hasInquiryContext = Boolean(product || category);
    if (hasInquiryContext) {
      const interest = [product, category].filter(Boolean).join(' — ');
      const message = interest ? t('contact.page.context_message', { interest }) : '';
      setValues((previous) => ({ ...previous, message: previous.message || message }));
    }

    // Cross-route hash links are scrolled by the shared route manager. Only
    // contextual product links need this page to move to the form itself.
    if (hasInquiryContext && !window.location.hash) {
      const target = document.getElementById('contact-form');
      if (target) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const offset = (document.querySelector('.site-header-navbar')?.getBoundingClientRect().height ?? 80) + 24;
          const top = window.scrollY + target.getBoundingClientRect().top - offset;
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (lenis) lenis.scrollTo(top, { immediate: reduce, duration: 1.1, force: true });
          else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' });
        }));
      }
    }
  }, [lenis, t]);

  useEffect(() => {
    if (status === 'sent') successRef.current?.focus({ preventScroll: true });
    if (status === 'idle' && restoreFocus.current) {
      nameRef.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [status]);

  const setField = (key: FieldKey) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((previous) => ({ ...previous, [key]: event.target.value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
    if (status === 'error') setStatus('idle');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'sending') return;
    const nextErrors: Partial<Record<FieldKey, string>> = {};
    if (values.name.trim().length < 2) nextErrors.name = t('contact.page.err_name');
    if (values.phone.replace(/\D/g, '').length < 10) nextErrors.phone = t('contact.page.err_phone');
    if (values.email.trim() && !/^\S+@\S+\.\S+$/.test(values.email.trim())) nextErrors.email = t('contact.page.err_email');
    setErrors(nextErrors);
    const first = (['name', 'phone', 'email'] as const).find((key) => nextErrors[key]);
    if (first) {
      document.getElementById(`contact-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    const payload = { ...values, name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim(), message: values.message.trim() };
    try {
      if (onSubmit) await onSubmit(payload);
      else {
        const interest = CONTACT_INTERESTS.find((item) => item.key === payload.interest);
        const url = messageUrl({ ...payload, interest: interest ? t(interest.labelKey) : payload.interest }, t);
        setPreparedUrl(url);
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      recordSiteEvent(onSubmit ? 'generate_lead' : 'whatsapp_inquiry_open');
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  const reset = () => {
    restoreFocus.current = true;
    setValues(EMPTY);
    setErrors({});
    setPreparedUrl('');
    setShowMoreInterests(false);
    setStatus('idle');
  };

  const selectedExtra = additionalInterests.find(interest => interest.key === values.interest);
  const visibleInterests = !showMoreInterests && selectedExtra
    ? [...featuredInterests, selectedExtra]
    : featuredInterests;

  const renderInterest = (interest: ContactInterest) => {
    const selected = values.interest === interest.key;
    return (
      <button
        key={interest.key}
        type="button"
        aria-pressed={selected}
        onClick={() => {
          if (selected && !showMoreInterests && selectedExtra) interestToggleRef.current?.focus();
          setValues(previous => ({ ...previous, interest: selected ? '' : interest.key }));
        }}
      >
        {selected && <IconCheck size={14} aria-hidden />}
        {t(interest.labelKey)}
      </button>
    );
  };

  return (
    <section id="contact-form" tabIndex={-1} className={`${styles.formCard} ${status === 'sent' ? styles.formCardSent : ''}`} aria-labelledby="inquiry-title">
      {status === 'sent' ? <div className={styles.success}>
        <span className={styles.successIcon}><IconCheck size={38} stroke={1.7} aria-hidden /></span>
        <p className={`${styles.eyebrow} shiva-eyebrow`}>{t('contact.page.sent_eyebrow')}</p>
        <h2 id="inquiry-title" ref={successRef} tabIndex={-1}>{onSubmit ? t('contact.page.sent_title_submit') : t('contact.page.sent_title_wa')}</h2>
        <p className="type-description" role="status">{onSubmit ? t('contact.page.sent_desc_submit') : t('contact.page.sent_desc_wa')}</p>
        {!onSubmit && <a className={styles.pill} href={preparedUrl} target="_blank" rel="noopener noreferrer">{t('contact.page.sent_wa_again')}<span><IconBrandWhatsapp size={21} aria-hidden /></span></a>}
        <div className={styles.successActions}>
          <button type="button" className={styles.textButton} onClick={reset}>{t('contact.page.sent_another')}<IconArrowRight size={18} aria-hidden /></button>
          <Link href="/products" className={styles.browseLink}>{t('contact.page.sent_explore')}<IconArrowUpRight size={17} aria-hidden /></Link>
        </div>
      </div> : <>
        <header className={styles.formHeader}>
          <p className={`${styles.eyebrow} shiva-eyebrow`}>{t('contact.page.form_eyebrow')}</p>
          <h2 id="inquiry-title">{t('contact.page.form_title')}</h2>
          <p className="type-helper description-copy">{t('contact.page.form_subtitle')} <span className="type-caption">{t('contact.page.form_required_note')}</span></p>
        </header>
        <form onSubmit={handleSubmit} noValidate aria-busy={status === 'sending'}>
          <fieldset className={styles.formSection} disabled={status === 'sending'}>
            <legend><span>01</span>{t('contact.page.step_1_legend')}</legend>
            <div className={styles.fieldGrid}>
              <div className={styles.field}><label htmlFor="contact-name">{t('contact.page.label_name')}<span aria-hidden> *</span></label><input ref={nameRef} id="contact-name" name="name" autoComplete="name" required value={values.name} onChange={setField('name')} placeholder={t('contact.page.placeholder_name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'contact-name-err' : undefined} />{errors.name && <p id="contact-name-err" className={styles.fieldError}>{errors.name}</p>}</div>
              <div className={styles.field}><label htmlFor="contact-phone">{t('contact.page.label_phone')}<span aria-hidden> *</span></label><input id="contact-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required value={values.phone} onChange={setField('phone')} placeholder={t('contact.page.placeholder_phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'contact-phone-err' : undefined} />{errors.phone && <p id="contact-phone-err" className={styles.fieldError}>{errors.phone}</p>}</div>
              <div className={`${styles.field} ${styles.emailField}`}><label htmlFor="contact-email">{t('contact.page.label_email')}<small>{t('contact.page.badge_optional')}</small></label><input id="contact-email" name="email" type="email" autoComplete="email" value={values.email} onChange={setField('email')} placeholder={t('contact.page.placeholder_email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'contact-email-err' : undefined} />{errors.email && <p id="contact-email-err" className={styles.fieldError}>{errors.email}</p>}</div>
            </div>
          </fieldset>
          <fieldset className={styles.formSection} aria-labelledby={`${interestsId}-label`} disabled={status === 'sending'}>
            <legend className={styles.interestLegend}>
              <span aria-hidden>02</span><span id={`${interestsId}-label`}>{t('contact.page.step_2_legend')}</span>
              <small>{t('contact.page.badge_optional')}</small>
              <button
                ref={interestToggleRef}
                type="button"
                className={styles.interestToggle}
                aria-expanded={showMoreInterests}
                aria-controls={interestsId}
                disabled={status === 'sending'}
                onClick={() => setShowMoreInterests(open => !open)}
              >
                {showMoreInterests ? <IconMinus size={14} aria-hidden /> : <IconPlus size={14} aria-hidden />}
                {t(showMoreInterests ? 'contact.page.interests_show_less' : 'contact.page.interests_view_more')}
              </button>
            </legend>
            <div className={styles.interests}>{visibleInterests.map(renderInterest)}</div>
            <div id={interestsId} className={`${styles.interests} ${styles.extraInterests}`} hidden={!showMoreInterests}>
              {showMoreInterests && additionalInterests.map(renderInterest)}
            </div>
          </fieldset>
          <div className={styles.field}><label htmlFor="contact-message">{t('contact.page.label_more')}<small>{t('contact.page.badge_optional')}</small></label><textarea id="contact-message" name="message" rows={3} disabled={status === 'sending'} value={values.message} onChange={setField('message')} placeholder={t('contact.page.placeholder_message')} /></div>
          {status === 'error' && <p className={`${styles.submitError} type-helper`} role="alert">{t('contact.page.err_submit')}</p>}
          <div className={styles.submitRow}><button type="submit" className={styles.pill} disabled={status === 'sending'}>{status === 'sending' ? t('contact.page.btn_preparing') : onSubmit ? t('contact.page.btn_send_inquiry') : t('contact.page.btn_continue_wa')}<span>{status === 'sending' ? <IconLoader2 size={20} className={styles.spinner} aria-hidden /> : <IconArrowUpRight size={21} aria-hidden />}</span></button><p>{onSubmit ? t('contact.page.hint_submit') : t('contact.page.hint_wa')}</p></div>
        </form>
      </>}
    </section>
  );
}
