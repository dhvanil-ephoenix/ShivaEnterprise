import { Injectable } from '@nestjs/common';
import { filter, Subject } from 'rxjs';
import type { PublicCatalogSnapshot } from './catalog.service.js';

const MAX_CACHED_ORGANIZATIONS = 100;
// Admin writes broadcast an immediate invalidation; this TTL is a fallback
// for external changes and avoids reloading the same catalog too frequently.
const CATALOG_CACHE_TTL_MS = 30_000;

export interface LoadedCatalog {
  organizationId: string;
  snapshot: PublicCatalogSnapshot;
}

interface PendingCatalog {
  invalidated: boolean;
  promise: Promise<LoadedCatalog | null>;
}

/** One shared public snapshot per organization, for this backend process. */
@Injectable()
export class CatalogCacheService {
  private readonly entries = new Map<string, LoadedCatalog & { expiresAt: number }>();
  private readonly pending = new Map<string, PendingCatalog>();
  private readonly changes = new Subject<string | null>();
  private broadcastInvalidation?: (organizationId: string) => Promise<void>;

  async get(
    slug: string,
    load: () => Promise<LoadedCatalog | null>,
  ): Promise<PublicCatalogSnapshot | null> {
    const cached = this.entries.get(slug);
    if (cached && cached.expiresAt > Date.now()) {
      // Move to the end so the size limit evicts the least recently used entry.
      this.entries.delete(slug);
      this.entries.set(slug, cached);
      return cached.snapshot;
    }
    this.entries.delete(slug);

    let pending = this.pending.get(slug);
    if (!pending) {
      pending = { invalidated: false, promise: Promise.resolve().then(load) };
      this.pending.set(slug, pending);
    }

    try {
      const result = await pending.promise;
      // A save committed while the old snapshot was loading. All waiting
      // readers join a fresh load, instead of returning/re-caching old data.
      if (pending.invalidated) return this.get(slug, load);
      if (result?.snapshot.available && this.pending.get(slug) === pending) {
        this.entries.set(slug, { ...result, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS });
        while (this.entries.size > MAX_CACHED_ORGANIZATIONS) {
          this.entries.delete(this.entries.keys().next().value!);
        }
      }
      return result?.snapshot ?? null;
    } finally {
      if (this.pending.get(slug) === pending) this.pending.delete(slug);
    }
  }

  setInvalidationBroadcaster(broadcast: (organizationId: string) => Promise<void>): void {
    this.broadcastInvalidation = broadcast;
  }

  watch(organizationId: string) {
    return this.changes.pipe(filter((id) => id === organizationId || id === null));
  }

  /** Call only after the database write/transaction has successfully committed. */
  async invalidateOrganization(organizationId: string): Promise<void> {
    this.invalidateLocally(organizationId);
    await this.broadcastInvalidation?.(organizationId);
  }

  /** Apply an invalidation received from another backend process. */
  invalidateFromPeer(organizationId: string): void {
    this.invalidateLocally(organizationId);
  }

  /** Drop all entries when the database notification connection is unavailable. */
  clear(): void {
    this.entries.clear();
    for (const entry of this.pending.values()) entry.invalidated = true;
    this.pending.clear();
    this.changes.next(null);
  }

  private invalidateLocally(organizationId: string): void {
    for (const [slug, entry] of this.entries) {
      if (entry.organizationId === organizationId) this.entries.delete(slug);
    }
    // A pending organization lookup may not yet have resolved its ID. Mark
    // every in-flight load invalid, but preserve other organizations' warm data.
    for (const entry of this.pending.values()) entry.invalidated = true;
    this.pending.clear();
    this.changes.next(organizationId);
  }
}
