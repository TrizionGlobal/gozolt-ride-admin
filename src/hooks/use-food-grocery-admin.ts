'use client';

import { useState, useEffect, useCallback } from 'react';
import { foodGroceryAdminService } from '@/services/food-grocery/food-grocery-admin.service';
import type {
  FGDashboardStats,
  FGBusinessListItem,
  FGBusinessDetail,
  FGOrderListItem,
  FGPaginatedResponse,
  FGBusinessListParams,
  FGOrderListParams,
} from '@/services/food-grocery/food-grocery-admin.types';

export function useFGDashboard(businessType?: 'RESTAURANT' | 'GROCERY_STORE') {
  const [data, setData] = useState<FGDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await foodGroceryAdminService.getDashboardStats(businessType);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, [businessType]);

  useEffect(() => { fetch(); }, [fetch]);
  return { data, loading, refetch: fetch };
}

export function useFGBusinesses(params: FGBusinessListParams) {
  const [data, setData] = useState<FGPaginatedResponse<FGBusinessListItem> | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await foodGroceryAdminService.listBusinesses(params);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, [params.type, params.status, params.search, params.page, params.limit]);

  useEffect(() => { fetch(); }, [fetch]);
  return { data, loading, refetch: fetch };
}

export function useFGBusinessDetail(id: string | null) {
  const [data, setData] = useState<FGBusinessDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) { setData(null); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    foodGroceryAdminService.getBusinessDetail(id)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Failed to load'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  return { data, loading, error };
}

export function useFGOrders(params: FGOrderListParams) {
  const [data, setData] = useState<FGPaginatedResponse<FGOrderListItem> | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await foodGroceryAdminService.listOrders(params);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, [params.status, params.businessId, params.businessType, params.search, params.page, params.limit]);

  useEffect(() => { fetch(); }, [fetch]);
  return { data, loading, refetch: fetch };
}

