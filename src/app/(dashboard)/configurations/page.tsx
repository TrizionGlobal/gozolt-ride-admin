'use client';

import { SlidersHorizontal } from 'lucide-react';
import { FoodGroceryPricingCard } from '@/components/pricing/food-grocery-pricing-card';

export default function ConfigurationsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FACC15]/15 text-[#FACC15]">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">
              Food &amp; Grocery Configurations
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Manage dynamic €/km delivery fee, minimum delivery fee, and maximum delivery radius for restaurants and grocery stores
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full bg-[#22C55E]/10 px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
          <span className="text-xs font-medium text-[#22C55E]">
            Live Configuration
          </span>
        </div>
      </div>

      {/* Food & Groceries Delivery Pricing */}
      <FoodGroceryPricingCard />
    </div>
  );
}
