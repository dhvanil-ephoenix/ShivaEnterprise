import { getOperationAST, Kind, parse, type SelectionSetNode } from 'graphql';

const catalogWrites = new Set([
  'createCategory', 'updateCategory', 'deleteCategory', 'reorderCategories', 'moveCategory', 'setCategoryPublication', 'setProductPublication', 'setCategoryOrder',
  'createProduct', 'updateProduct', 'deleteProduct', 'setProductOrder', 'setProductHot',
  'createBrand', 'updateBrand', 'deleteBrand', 'setBrandPublication',
  'createSeries', 'updateSeries', 'deleteSeries'
]);

/** Return response keys for catalog writes in the selected operation, including aliases. */
export function catalogMutationKeys(body: string): string[] {
  if (!body.includes('mutation')) return [];
  try {
    const { query, operationName } = JSON.parse(body);
    if (typeof query !== 'string') return [];
    const document = parse(query);
    const operation = getOperationAST(document, operationName);
    if (operation?.operation !== 'mutation') return [];

    const keys: string[] = [];
    const visited = new Set<string>();
    function collect(set: SelectionSetNode) {
      for (const selection of set.selections) {
        if (selection.kind === Kind.FIELD) {
          if (catalogWrites.has(selection.name.value)) keys.push((selection.alias ?? selection.name).value);
        } else if (selection.kind === Kind.INLINE_FRAGMENT) {
          collect(selection.selectionSet);
        } else if (!visited.has(selection.name.value)) {
          visited.add(selection.name.value);
          const fragment = document.definitions.find(
            (definition) => definition.kind === Kind.FRAGMENT_DEFINITION && definition.name.value === selection.name.value
          );
          if (fragment?.kind === Kind.FRAGMENT_DEFINITION) collect(fragment.selectionSet);
        }
      }
    }
    collect(operation.selectionSet);
    return keys;
  } catch {
    return [];
  }
}

export function scheduleCatalogRefresh(
  body: string,
  upstream: Response,
  schedule: (task: () => Promise<void>) => void,
) {
  if ((!process.env.FRONTEND_REVALIDATE_URL && !process.env.CATALOG_REVALIDATE_SECRET)
    || !catalogMutationKeys(body).length) return;
  const committedResponse = upstream.clone();
  schedule(async () => {
    if ((await refreshAfterCatalogWrite(body, committedResponse)) === 'failed') {
      console.warn('Catalog saved, but the website revalidation did not complete.');
    }
  });
}

export async function refreshAfterCatalogWrite(body: string, upstream: Response): Promise<'refreshed' | 'failed' | undefined> {
  const url = process.env.FRONTEND_REVALIDATE_URL;
  const secret = process.env.CATALOG_REVALIDATE_SECRET;
  if (!url && !secret) return;
  const keys = catalogMutationKeys(body);
  if (!keys.length) return;
  const result = await upstream.clone().json().catch(() => null);
  if (!keys.some((key) => result?.data?.[key] != null && result.data[key] !== false)) return;
  if (!url || !secret) return 'failed';

  // The database has already committed. Only repeat the idempotent cache refresh.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${secret}` },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) {
        const status = await response.json();
        if (status?.revalidated === true && status.available === true) return 'refreshed';
      } else if (response.status < 500 && response.status !== 408 && response.status !== 429) {
        break;
      }
    } catch {
      // Retry a transient timeout or interrupted response once.
    }
  }
  return 'failed';
}
