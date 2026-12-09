'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import BrandForm from './brand-form';
import { brandByIdOptions } from '../api/queries';

type TBrandViewPageProps = {
  brandId: string;
};

export default function BrandViewPage({ brandId }: TBrandViewPageProps) {
  if (brandId === 'new') {
    return <BrandForm initialData={null} />;
  }

  return <EditBrandView brandId={brandId} />;
}

function EditBrandView({ brandId }: { brandId: string }) {
  const { data } = useSuspenseQuery(brandByIdOptions(brandId));

  if (!data) {
    notFound();
  }

  return <BrandForm initialData={data} />;
}
