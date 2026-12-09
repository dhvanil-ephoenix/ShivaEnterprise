import type { MouseEventHandler } from 'react';
import { IconArrowDown } from '@tabler/icons-react';
import styles from './hero-section-link.module.css';

type HeroSectionLinkProps = {
  href: string;
  children: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function HeroSectionLink({ href, children, onClick }: HeroSectionLinkProps) {
  return (
    <a href={href} className={styles.link} data-managed-scroll={onClick ? true : undefined} onClick={onClick}>
      {children}
      <span><IconArrowDown size={24} aria-hidden="true" /></span>
    </a>
  );
}
