'use client';

import { ExpiringDocumentsView } from '@/components/documents/expiring-documents-view';

export default function CabDriversExpiringDocumentsPage() {
  return (
    <ExpiringDocumentsView
      module="CAB_INDIVIDUAL"
      title="Individual Cab — Expiring Documents"
      subtitle="Track Driving License, Operator Licence, and Public Liability expiry dates for Individual Cab drivers."
    />
  );
}
