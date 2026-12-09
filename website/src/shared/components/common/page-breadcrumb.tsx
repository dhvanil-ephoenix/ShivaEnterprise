'use client';

import Link from 'next/link';
import { IconChevronRight } from '@tabler/icons-react';
import { useLanguage } from '@/context/language-context';
import styles from './page-breadcrumb.module.css';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PageBreadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  const { t } = useLanguage();
  const trail = [{ label: t('legal.home'), href: '/' }, ...items];

  return (
    <nav className={`site-container ${styles.nav}`} aria-label={t('legal.breadcrumb')}>
      <ol className={styles.trail} tabIndex={items.length > 2 ? 0 : undefined}>
        {trail.map((crumb, index) => (
          <li className={styles.item} key={index}>
            {index > 0 && (
              trail[index - 1].href
                ? <IconChevronRight className={styles.separator} size={13} aria-hidden="true" />
                : <span className={styles.separator} aria-hidden="true">–</span>
            )}
            {index === trail.length - 1 ? (
              <span aria-current="page">{crumb.label}</span>
            ) : crumb.href ? (
              <Link href={crumb.href}>{crumb.label}</Link>
            ) : (
              <span>{crumb.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
