'use client';

import { FGBusinessListPage } from '@/components/food-grocery/fg-business-list-page';
import { ROUTES } from '@/lib/constants';

export default function GroceryStoreCataloguePage() {
  return (
    <FGBusinessListPage
      businessType="GROCERY_STORE"
      title="Grocery Catalogue Management"
      subtitle="Inspect items, pricing, inventory categories, and availability across all grocery stores."
      icon="🛒"
      detailBase={ROUTES.FOOD_GROCERIES_STORES}
      emptyText="No grocery stores available to manage catalogue."
    />
  );
}

