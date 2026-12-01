'use client';

import { FGBusinessDetailPage } from '@/components/food-grocery/fg-business-detail-page';
import { ROUTES } from '@/lib/constants';

export default function GroceryStoreDetailPage() {
  return (
    <FGBusinessDetailPage
      backHref={ROUTES.FOOD_GROCERIES_STORES}
      backLabel="Grocery Stores"
    />
  );
}

