import { apiClient } from '@/lib/api-client';
import type { PricingRule, UpdatePricingPayload } from './pricing.types';

export const pricingService = {
  async getPricingRules(): Promise<PricingRule[]> {
    try {
      const { data } = await apiClient.get<PricingRule[]>('/admin/pricing');
      return data;
    } catch (error) {
      console.error('Failed to get pricing rules:', error);
      throw error;
    }
  },

  async getPricingRule(id: string): Promise<PricingRule> {
    const { data } = await apiClient.get<PricingRule>(`/admin/pricing/${id}`);
    return data;
  },

  async updatePricingRule(id: string, payload: UpdatePricingPayload): Promise<PricingRule> {
    const { data } = await apiClient.patch<PricingRule>(`/admin/pricing/${id}`, payload);
    return data;
  },

  async getVatSettings(): Promise<{ vatPercentage: number; commissionPercentage?: number; updatedAt?: string }> {
    const { data } = await apiClient.get<{ vatPercentage: number; commissionPercentage?: number; updatedAt?: string }>('/admin/pricing-vat');
    return data;
  },

  async updateVatSettings(
    vatPercentage: number,
    commissionPercentage?: number,
  ): Promise<{ vatPercentage: number; commissionPercentage?: number; updatedAt?: string }> {
    const { data } = await apiClient.patch<{ vatPercentage: number; commissionPercentage?: number; updatedAt?: string }>(
      '/admin/pricing-vat',
      { vatPercentage, commissionPercentage },
    );
    return data;
  },

  async getFoodGroceryPricing(): Promise<{
    deliveryFeePerKm: number;
    minDeliveryFee: number;
    maxDeliveryRadiusKm: number;
    updatedAt?: string;
  }> {
    const { data } = await apiClient.get<{
      deliveryFeePerKm: number;
      minDeliveryFee: number;
      maxDeliveryRadiusKm: number;
      updatedAt?: string;
    }>('/admin/food-grocery-pricing');
    return data;
  },

  async updateFoodGroceryPricing(payload: {
    deliveryFeePerKm?: number;
    minDeliveryFee?: number;
    maxDeliveryRadiusKm?: number;
  }): Promise<{
    deliveryFeePerKm: number;
    minDeliveryFee: number;
    maxDeliveryRadiusKm: number;
    updatedAt?: string;
  }> {
    const { data } = await apiClient.patch<{
      deliveryFeePerKm: number;
      minDeliveryFee: number;
      maxDeliveryRadiusKm: number;
      updatedAt?: string;
    }>('/admin/food-grocery-pricing', payload);
    return data;
  },

  async getRentalDeliveryPricing(): Promise<{
    deliveryChargePerKm: number;
    updatedAt?: string;
  }> {
    const { data } = await apiClient.get<{
      deliveryChargePerKm: number;
      updatedAt?: string;
    }>('/admin/rental-delivery-pricing');
    return data;
  },

  async updateRentalDeliveryPricing(payload: {
    deliveryChargePerKm?: number;
  }): Promise<{
    deliveryChargePerKm: number;
    updatedAt?: string;
  }> {
    const { data } = await apiClient.patch<{
      deliveryChargePerKm: number;
      updatedAt?: string;
    }>('/admin/rental-delivery-pricing', payload);
    return data;
  },
};
