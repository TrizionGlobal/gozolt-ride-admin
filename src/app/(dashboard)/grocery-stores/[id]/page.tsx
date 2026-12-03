'use client';

import { FGBusinessDetailPage } from '@/components/food-grocery/fg-business-detail-page';
import { ROUTES } from '@/lib/constants';

export default function GroceryStoreDetailPage() {
  return (
    <FGBusinessDetailPage
      backHref={ROUTES.GROCERY_STORES_CATALOGUE}
      backLabel="Grocery Catalogue"
    />
  );
}
