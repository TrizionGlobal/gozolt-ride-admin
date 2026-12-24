'use client';

import { ExpiringDocumentsView } from '@/components/documents/expiring-documents-view';

export default function FoodGroceryDriversExpiringDocumentsPage() {
  return (
    <ExpiringDocumentsView
      module="FOOD_GROCERY"
      title="Food & Grocery Drivers — Expiring Documents"
      subtitle="Track Driving License and compliance document expiry dates for Food & Grocery delivery drivers."
    />
  );
}
