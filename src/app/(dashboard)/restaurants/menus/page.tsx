'use client';

import { FGBusinessListPage } from '@/components/food-grocery/fg-business-list-page';
import { ROUTES } from '@/lib/constants';

export default function RestaurantMenusPage() {
  return (
    <FGBusinessListPage
      businessType="RESTAURANT"
      title="Restaurant Menu Management"
      subtitle="Inspect dishes, prices, categories, and availability across all restaurants."
      icon="🍽️"
      detailBase={ROUTES.FOOD_GROCERIES_RESTAURANTS}
      emptyText="No restaurants available to manage menus."
    />
  );
}

