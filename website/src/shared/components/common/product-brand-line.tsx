import { SafeImage } from './no-image-placeholder';
import styles from './product-brand-line.module.css';

export function ProductBrandLine({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  return (
    <span className={styles.line}>
      {logoUrl && <span className={styles.logo} aria-hidden="true">
        <SafeImage src={logoUrl} alt="" width={52} height={24} fallbackVariant="thumbnail" />
      </span>}
      <span>{name}</span>
    </span>
  );
}
