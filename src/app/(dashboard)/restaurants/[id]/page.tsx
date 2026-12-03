'use client';

import { FGBusinessDetailPage } from '@/components/food-grocery/fg-business-detail-page';
import { ROUTES } from '@/lib/constants';

export default function RestaurantDetailPage() {
  return (
    <FGBusinessDetailPage
      backHref={ROUTES.RESTAURANTS_MENUS}
      backLabel="Menu Management"
    />
  );
}
