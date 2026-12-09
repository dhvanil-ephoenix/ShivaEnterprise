'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { IconX } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';

interface FeaturedProductDescriptionModalProps {
  open: boolean;
  title: string;
  description: string;
  reduceMotion: boolean;
  onClose: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function FeaturedProductDescriptionModal({
  open,
  title,
  description,
  reduceMotion,
  onClose,
}: FeaturedProductDescriptionModalProps) {
  const { t } = useLanguage();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4"
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="featured-desc-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-[var(--home-gold)]" />
            <div className="p-6 sm:p-7">
              <div className="mb-4 flex items-start justify-between gap-4 border-b border-black/10 pb-4">
                <div className="min-w-0">
                  <span className="shiva-eyebrow text-black/70">
                    {t('home.featured.product_details')}
                  </span>
                  <h3 id="featured-desc-modal-title" className="mt-2 leading-tight tracking-tight text-black">
                    {title}
                  </h3>
                </div>
                <button
                  type="button"
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-black text-[var(--shiva-white)] transition-colors duration-200 hover:bg-[var(--home-gold-light)] hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                  onClick={onClose}
                  aria-label={t('home.featured.close_description')}
                  autoFocus
                >
                  <IconX size={20} />
                </button>
              </div>
              <p className="max-h-[50vh] overflow-y-auto whitespace-pre-line type-description text-black/75">
                {description}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
