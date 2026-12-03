import { apiClient } from '@/lib/api-client';
import type {
  FGBusinessListItem,
  FGBusinessDetail,
  FGOrderListItem,
  FGDashboardStats,
  FGPaginatedResponse,
  FGBusinessListParams,
  FGOrderListParams,
} from './food-grocery-admin.types';

export const foodGroceryAdminService = {
  async getDashboardStats(businessType?: 'RESTAURANT' | 'GROCERY_STORE'): Promise<FGDashboardStats> {
    try {
      const { data } = await apiClient.get<FGDashboardStats>('/food-grocery/admin/dashboard', {
        params: businessType ? { businessType } : undefined,
      });
      return data;
    } catch {
      return {
        totalRestaurants: 0,
        totalStores: 0,
        totalPartners: 0,
        totalOrders: 0,
        pendingOrders: 0,
        activeOrders: 0,
        completedToday: 0,
        totalRevenue: 0,
      };
    }
  },

  async listBusinesses(
    params: FGBusinessListParams,
  ): Promise<FGPaginatedResponse<FGBusinessListItem>> {
    try {
      const { data } = await apiClient.get<FGPaginatedResponse<FGBusinessListItem>>(
        '/food-grocery/admin/businesses',
        { params },
      );
      return data;
    } catch {
      return { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } };
    }
  },

  async getBusinessDetail(id: string): Promise<FGBusinessDetail> {
    const { data } = await apiClient.get<FGBusinessDetail>(`/food-grocery/admin/businesses/${id}`);
    return data;
  },

  async toggleBusinessActive(id: string, isActive: boolean): Promise<FGBusinessListItem> {
    const { data } = await apiClient.patch<FGBusinessListItem>(
      `/food-grocery/admin/businesses/${id}/toggle-active`,
      { isActive },
    );
    return data;
  },

  async listOrders(params: FGOrderListParams): Promise<FGPaginatedResponse<FGOrderListItem>> {
    try {
      const { data } = await apiClient.get<FGPaginatedResponse<FGOrderListItem>>(
        '/food-grocery/admin/orders',
        { params },
      );
      return data;
    } catch {
      return { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } };
    }
  },

  // Reuse existing supplier service for approve/reject
  async approveSupplier(supplierId: string) {
    const { data } = await apiClient.patch(`/admin/suppliers/${supplierId}/approve`);
    return data;
  },

  async rejectSupplier(supplierId: string, reason: string) {
    const { data } = await apiClient.patch(`/admin/suppliers/${supplierId}/reject`, { reason });
    return data;
  },

  async suspendSupplier(supplierId: string, reason: string) {
    const { data } = await apiClient.patch(`/admin/suppliers/${supplierId}/suspend`, { reason });
    return data;
  },
};

