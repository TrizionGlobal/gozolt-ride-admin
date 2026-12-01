'use client';

import { FGBusinessListPage } from '@/components/food-grocery/fg-business-list-page';
import { ROUTES } from '@/lib/constants';

export default function GroceryStoresPage() {
  return (
    <FGBusinessListPage
      businessType="GROCERY_STORE"
      title="Grocery Store Management"
      subtitle="Review and manage all registered grocery store partners on the Gozolt platform."
      icon="🛒"
      detailBase={ROUTES.FOOD_GROCERIES_STORES}
      emptyText="No grocery stores registered yet. Stores will appear here once they register via the Supplier Portal."
    />
  );
}

