'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/lib/constants';

export default function CabDriversIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(ROUTES.CAB_DRIVERS_DASHBOARD);
  }, [router]);

  return null;
}
