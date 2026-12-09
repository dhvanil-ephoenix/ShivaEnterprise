'use client';

import { recordSiteEvent } from '@/lib/site-events';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { IconBrandWhatsapp, IconCheck, IconChevronDown, IconX } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import { siteConfig } from '@/config/site.config';
import type { DetailedProduct, SpecSection } from '@/types/machinery';
import styles from './specification-inquiry.module.css';

export function SpecificationInquiry({ product, sections }: { product: DetailedProduct; sections: readonly SpecSection[] }) {
  const { t } = useLanguage();
const specPickerRef = useRef<HTMLDivElement>(null);

const [specPickerPlacement, setSpecPickerPlacement] = useState<'top' | 'bottom'>('bottom');

const [specPickerMaxHeight, setSpecPickerMaxHeight] = useState(340);

const [selectedSpecIds, setSelectedSpecIds] = useState<string[] | null>(null);

const [specQuestion, setSpecQuestion] = useState('');

const [specSearch, setSpecSearch] = useState('');

const [isSpecPickerOpen, setIsSpecPickerOpen] = useState(false);

const [customerName, setCustomerName] = useState('');

const [customerPhone, setCustomerPhone] = useState('');

useEffect(() => {
    setSelectedSpecIds(null);
    setSpecQuestion('');
    setSpecSearch('');
    setIsSpecPickerOpen(false);
    setCustomerName('');
    setCustomerPhone('');
  }, [product.id]);

useEffect(() => {
    if (!isSpecPickerOpen) return;
    const updatePlacement = () => {
      const trigger = specPickerRef.current?.querySelector('button');
      if (!trigger) return;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const rect = trigger.getBoundingClientRect();
      const desiredHeight = Math.min(viewportHeight * 0.48, 340);
      const spaceBelow = viewportHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const nextPlacement = spaceBelow < desiredHeight && spaceAbove > spaceBelow ? 'top' : 'bottom';
      setSpecPickerPlacement(current => current === nextPlacement ? current : nextPlacement);
      const nextMaxHeight = Math.max(80, Math.min(desiredHeight, Math.max(spaceAbove, spaceBelow) - 8));
      setSpecPickerMaxHeight(current => current === nextMaxHeight ? current : nextMaxHeight);
    };
    updatePlacement();
    window.addEventListener('resize', updatePlacement);
    window.addEventListener('scroll', updatePlacement, true);
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!specPickerRef.current?.contains(event.target as Node)) {
        setIsSpecPickerOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSpecPickerOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('resize', updatePlacement);
      window.removeEventListener('scroll', updatePlacement, true);
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isSpecPickerOpen]);

const specificationOptions = sections.flatMap((section, sectionIndex) =>
    section.fields.map((field, fieldIndex) => ({
      id: `${sectionIndex}-${fieldIndex}`,
      section: section.name,
      key: field.key,
      value: field.value,
    })),
  );

const selectedSpecs =
    selectedSpecIds === null
      ? specificationOptions.slice(0, 1)
      : specificationOptions.filter((spec) => selectedSpecIds.includes(spec.id));

const filteredSpecificationOptions = specificationOptions.filter((spec) =>
    `${spec.section} ${spec.key} ${spec.value}`
      .toLocaleLowerCase()
      .includes(specSearch.trim().toLocaleLowerCase()),
  );
  return (
<form
                className={styles.specInquiry}
                onSubmit={(event: FormEvent<HTMLFormElement>) => {
                  event.preventDefault();
                  if (!selectedSpecs.length) return;
                  const details = [
                    t('contact.whatsapp.greeting', { company: siteConfig.name }),
                    '',
                    `${t('productDetail.detail.spec_q_subject')}: ${product.title}`,
                    `${t('productDetail.detail.spec_q_specs')}:\n${selectedSpecs.map((spec) => `• ${spec.section} — ${spec.key}: ${spec.value}`).join('\n')}`,
                    `${t('productDetail.detail.spec_q_question')}: ${specQuestion.trim()}`,
                    `${t('productDetail.detail.spec_q_name')}: ${customerName.trim()}`,
                    `${t('productDetail.detail.spec_q_phone')}: ${customerPhone.trim()}`,
                  ].join('\n');
                  recordSiteEvent('whatsapp_inquiry_open', { model: product.slug });
                  window.open(
                    `${siteConfig.contact.whatsappLink}?text=${encodeURIComponent(details)}`,
                    '_blank',
                    'noopener,noreferrer',
                  );
                }}
              >
                <div className={styles.specInquiryHeader}>
                  <h3>{t('productDetail.detail.spec_q_heading')}</h3>
                  <p className="type-helper description-copy">{t('productDetail.detail.spec_q_subheading')}</p>
                </div>
                <div className={`${styles.specInquiryField} ${styles.specInquiryPickerField}`}>
                  <span id="specification-picker-label">
                    {t('productDetail.detail.spec_singular')}
                  </span>
                  <div className={styles.specPicker} ref={specPickerRef} data-placement={specPickerPlacement}>
                    <button
                      type="button"
                      className={styles.specPickerTrigger}
                      aria-labelledby="specification-picker-label"
                      aria-haspopup="listbox"
                      aria-expanded={isSpecPickerOpen}
                      onClick={() => setIsSpecPickerOpen((open) => !open)}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowDown') {
                          event.preventDefault();
                          setIsSpecPickerOpen(true);
                        }
                      }}
                    >
                      <span>
                        {selectedSpecs.length
                          ? t('productDetail.detail.spec_selected', { count: selectedSpecs.length })
                          : t('productDetail.detail.spec_choose')}
                      </span>
                      <IconChevronDown size={18} aria-hidden />
                    </button>
                    {isSpecPickerOpen && (
                      <div className={styles.specPickerMenu} data-lenis-prevent="true" style={{ maxHeight: specPickerMaxHeight }}>
                        <input
                          type="search"
                          className={styles.specPickerSearch}
                          value={specSearch}
                          onChange={(event) => setSpecSearch(event.target.value)}
                          placeholder={t('productDetail.detail.spec_search_placeholder')}
                          aria-label={t('productDetail.detail.spec_search_aria')}
                          autoFocus
                        />
                        <div role="listbox" aria-labelledby="specification-picker-label" aria-multiselectable="true">
                          {filteredSpecificationOptions.length ? (
                            filteredSpecificationOptions.map((spec) => {
                              const isSelected = selectedSpecs.some((selected) => selected.id === spec.id);
                              return (
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  className={styles.specPickerOption}
                                  key={spec.id}
                                  onClick={() => {
                                    const currentIds = selectedSpecIds ?? selectedSpecs.map((selected) => selected.id);
                                    setSelectedSpecIds(
                                      isSelected
                                        ? currentIds.filter((id) => id !== spec.id)
                                        : [...currentIds, spec.id],
                                    );
                                  }}
                                >
                                  <span>{spec.section} — {spec.key}</span>
                                  <small>{spec.value}</small>
                                  <span className={styles.specPickerCheck} aria-hidden="true">
                                    {isSelected && <IconCheck size={15} stroke={2.5} />}
                                  </span>
                                </button>
                              );
                            })
                          ) : (
                            <p className={styles.specPickerEmpty}>
                              {t('productDetail.detail.spec_no_matching')}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    {selectedSpecs.length > 0 && (
                      <div className={styles.selectedSpecList} aria-live="polite">
                        {selectedSpecs.map((spec) => (
                          <span className={styles.selectedSpecChip} key={spec.id}>
                            <span>{spec.section} — {spec.key}: {spec.value}</span>
                            <button
                              type="button"
                              aria-label={`${t('productDetail.detail.spec_remove')} ${spec.key}`}
                              onClick={() => {
                                const currentIds = selectedSpecIds ?? selectedSpecs.map((selected) => selected.id);
                                setSelectedSpecIds(currentIds.filter((id) => id !== spec.id));
                              }}
                            >
                              <IconX size={14} aria-hidden />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <label className={styles.specInquiryField}>
                  <span>{t('productDetail.detail.label_name')}</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder={t('productDetail.detail.placeholder_name')}
                    autoComplete="name"
                    required
                  />
                </label>
                <label className={styles.specInquiryField}>
                  <span>{t('productDetail.detail.label_phone')}</span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder={t('productDetail.detail.placeholder_phone')}
                    autoComplete="tel"
                    required
                  />
                </label>
                <label className={`${styles.specInquiryField} ${styles.specInquiryQuestion}`}>
                  <span>{t('productDetail.detail.label_question')}</span>
                  <textarea
                    rows={3}
                    value={specQuestion}
                    onChange={(event) => setSpecQuestion(event.target.value)}
                    placeholder={t('productDetail.detail.placeholder_question')}
                    required
                  />
                </label>
                <button type="submit" className={styles.specInquirySubmit} disabled={!selectedSpecs.length}>
                  {t('productDetail.detail.btn_send_whatsapp')}
                  <IconBrandWhatsapp size={18} aria-hidden />
                </button>
              </form>
  );
}
