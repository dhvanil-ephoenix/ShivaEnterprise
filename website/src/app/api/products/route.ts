import { NextResponse } from 'next/server';
import { getCategoryWithProducts } from '@/lib/data';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let category = searchParams.get('category')?.toLowerCase().trim() ?? 'tractor';

    let collection = await getCategoryWithProducts(category);
    // Exact saved slugs win; a legacy plural is only a fallback for missing slugs.
    if (!collection.category && category.endsWith('s') && category !== 'series') {
      const singular = category.slice(0, -1);
      const legacy = await getCategoryWithProducts(singular);
      if (legacy.category) { category = singular; collection = legacy; }
    }
    const { category: catObj, products } = collection;

    const formattedProducts = (products || []).map((p) => {
      const mainImg = p.images?.[0]?.url || null;

      return {
        id: p.id,
        slug: p.slug,
        categorySlug: catObj?.slug || category,
        categoryNameEn: catObj?.name || category,
        nameEn: p.title,
        brand: p.brand?.name || null,
        hp: p.horsepower || '',
        imageUrl: mainImg,
        href: `/products/${p.slug}`,
      };
    });

    return NextResponse.json({
      category,
      categoryName: catObj?.name || category,
      totalCount: formattedProducts.length,
      products: formattedProducts,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[API /api/products] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products', products: [] },
      { status: 500 }
    );
  }
}
