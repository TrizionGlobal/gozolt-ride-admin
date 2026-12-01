'use client';

import { FGBusinessListPage } from '@/components/food-grocery/fg-business-list-page';
import { ROUTES } from '@/lib/constants';

export default function RestaurantsPage() {
  return (
    <FGBusinessListPage
      businessType="RESTAURANT"
      title="Restaurant Management"
      subtitle="Review and manage all registered restaurant partners on the Gozolt platform."
      icon="🍽️"
      detailBase={ROUTES.FOOD_GROCERIES_RESTAURANTS}
      emptyText="No restaurants registered yet. Restaurants will appear here once they register via the Supplier Portal."
    />
  );
}

