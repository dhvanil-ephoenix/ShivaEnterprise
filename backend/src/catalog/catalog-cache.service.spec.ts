import { CatalogCacheService } from './catalog-cache.service.js';
import type { LoadedCatalog } from './catalog-cache.service.js';

function catalog(organizationId = 'org-a', name = 'Original'): LoadedCatalog {
  return { organizationId, snapshot: {
    available: true, categories: [], products: [],
    brands: [{ id: 'brand', name, slug: name.toLowerCase(), logoUrl: null }],
  } };
}

describe('CatalogCacheService', () => {
  afterEach(() => vi.useRealTimers());

  it('shares concurrent loads and refreshes after expiry or invalidation', async () => {
    vi.useFakeTimers();
    const cache = new CatalogCacheService();
    const load = vi.fn(async () => catalog());
    const snapshots = await Promise.all(Array.from({ length: 50 }, () => cache.get('a', load)));
    expect(load).toHaveBeenCalledTimes(1);
    expect(snapshots.every((snapshot) => snapshot === snapshots[0])).toBe(true);
    await cache.get('a', load);
    vi.advanceTimersByTime(29_999);
    await cache.get('a', load);
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    await cache.get('a', load);
    expect(load).toHaveBeenCalledTimes(2);
    await cache.invalidateOrganization('org-a');
    await cache.get('a', load);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('invalidates only the changed organization and reloads all its related content', async () => {
    const cache = new CatalogCacheService();
    const loadA = vi.fn(async () => catalog('org-a'));
    const loadB = vi.fn(async () => catalog('org-b'));
    await cache.get('a', loadA);
    await cache.get('b', loadB);
    loadA.mockResolvedValue(catalog('org-a', 'Updated'));
    await cache.invalidateOrganization('org-a');
    expect((await cache.get('a', loadA))?.brands[0].name).toBe('Updated');
    await cache.get('b', loadB);
    expect(loadA).toHaveBeenCalledTimes(2);
    expect(loadB).toHaveBeenCalledTimes(1);
  });

  it('notifies only viewers of the changed organization', async () => {
    const cache = new CatalogCacheService();
    const shivaChanged = vi.fn();
    const abbizzChanged = vi.fn();
    const shiva = cache.watch('shiva').subscribe(shivaChanged);
    const abbizz = cache.watch('abbizz').subscribe(abbizzChanged);

    await cache.invalidateOrganization('shiva');
    expect(shivaChanged).toHaveBeenCalledExactlyOnceWith('shiva');
    expect(abbizzChanged).not.toHaveBeenCalled();

    shiva.unsubscribe();
    abbizz.unsubscribe();
  });

  it('never returns or caches a load that overlapped an admin commit', async () => {
    const cache = new CatalogCacheService();
    let finish!: (value: LoadedCatalog) => void;
    const load = vi.fn<() => Promise<LoadedCatalog>>()
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValue(catalog('org-a', 'Saved'));
    const first = cache.get('a', load);
    const second = cache.get('a', load);
    await Promise.resolve();
    await cache.invalidateOrganization('org-a');
    const afterSave = cache.get('a', load);
    finish(catalog('org-a', 'Old'));
    for (const result of await Promise.all([first, second, afterSave])) {
      expect(result?.brands[0].name).toBe('Saved');
    }
    expect((await cache.get('a', load))?.brands[0].name).toBe('Saved');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('retries failed/missing loads and never serves invalidated data after a failure', async () => {
    const cache = new CatalogCacheService();
    const load = vi.fn<() => Promise<LoadedCatalog | null>>()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('Database down'))
      .mockResolvedValueOnce(catalog())
      .mockRejectedValueOnce(new Error('Database down'))
      .mockResolvedValue(catalog('org-a', 'Recovered'));
    expect(await cache.get('a', load)).toBeNull();
    await expect(cache.get('a', load)).rejects.toThrow('Database down');
    expect((await cache.get('a', load))?.available).toBe(true);
    await cache.invalidateOrganization('org-a');
    await expect(cache.get('a', load)).rejects.toThrow('Database down');
    expect((await cache.get('a', load))?.brands[0].name).toBe('Recovered');
  });

  it('bounds retained organizations without breaking active request coalescing', async () => {
    const cache = new CatalogCacheService();
    const load = vi.fn(async () => catalog());
    for (let i = 0; i < 101; i++) await cache.get(String(i), load);
    await cache.get('100', load);
    expect(load).toHaveBeenCalledTimes(101);
    await cache.get('0', load);
    expect(load).toHaveBeenCalledTimes(102);
  });
});
