'use client';

import { useState, useEffect } from 'react';
import { Pencil, X, Save, Truck, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pricingService } from '@/services/admin/pricing.service';
import { toast } from 'sonner';

export function FoodGroceryPricingCard() {
  const [deliveryFeePerKm, setDeliveryFeePerKm] = useState<number>(1.0);
  const [minDeliveryFee, setMinDeliveryFee] = useState<number>(1.0);
  const [maxDeliveryRadiusKm, setMaxDeliveryRadiusKm] = useState<number>(10.0);

  const [isEditing, setIsEditing] = useState(false);
  const [feeInput, setFeeInput] = useState<string>('1.00');
  const [minFeeInput, setMinFeeInput] = useState<string>('1.00');
  const [maxRadiusInput, setMaxRadiusInput] = useState<string>('10.0');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    pricingService
      .getFoodGroceryPricing()
      .then((data) => {
        if (!mounted || !data) return;
        const fee = Number(data.deliveryFeePerKm ?? 1.0);
        const minFee = Number(data.minDeliveryFee ?? 1.0);
        const maxRad = Number(data.maxDeliveryRadiusKm ?? 10.0);
        setDeliveryFeePerKm(fee);
        setMinDeliveryFee(minFee);
        setMaxDeliveryRadiusKm(maxRad);
        setFeeInput(fee.toFixed(2));
        setMinFeeInput(minFee.toFixed(2));
        setMaxRadiusInput(maxRad.toFixed(1));
      })
      .catch((err) => {
        console.error('Failed to load Food & Grocery pricing config:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleEdit = () => {
    setFeeInput(deliveryFeePerKm.toFixed(2));
    setMinFeeInput(minDeliveryFee.toFixed(2));
    setMaxRadiusInput(maxDeliveryRadiusKm.toFixed(1));
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFeeInput(deliveryFeePerKm.toFixed(2));
    setMinFeeInput(minDeliveryFee.toFixed(2));
    setMaxRadiusInput(maxDeliveryRadiusKm.toFixed(1));
    setIsEditing(false);
  };

  const handleSave = async () => {
    const feeNum = parseFloat(feeInput);
    const minFeeNum = parseFloat(minFeeInput);
    const maxRadiusNum = parseFloat(maxRadiusInput);

    if (isNaN(feeNum) || feeNum < 0) {
      toast.error('Delivery fee per km must be €0.00 or greater');
      return;
    }
    if (isNaN(minFeeNum) || minFeeNum < 0) {
      toast.error('Minimum delivery fee must be €0.00 or greater');
      return;
    }
    if (isNaN(maxRadiusNum) || maxRadiusNum < 1) {
      toast.error('Maximum delivery radius must be at least 1 km');
      return;
    }

    setSaving(true);
    try {
      const res = await pricingService.updateFoodGroceryPricing({
        deliveryFeePerKm: feeNum,
        minDeliveryFee: minFeeNum,
        maxDeliveryRadiusKm: maxRadiusNum,
      });
      const nextFee = Number(res?.deliveryFeePerKm ?? feeNum);
      const nextMinFee = Number(res?.minDeliveryFee ?? minFeeNum);
      const nextMaxRad = Number(res?.maxDeliveryRadiusKm ?? maxRadiusNum);

      setDeliveryFeePerKm(nextFee);
      setMinDeliveryFee(nextMinFee);
      setMaxDeliveryRadiusKm(nextMaxRad);
      setFeeInput(nextFee.toFixed(2));
      setMinFeeInput(nextMinFee.toFixed(2));
      setMaxRadiusInput(nextMaxRad.toFixed(1));
      setIsEditing(false);
      toast.success('Food & Grocery delivery pricing updated');
    } catch (error) {
      console.error('Failed to update Food & Grocery pricing:', error);
      toast.error('Failed to update Food & Grocery delivery pricing');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`rounded-lg border border-dashed p-6 transition-all ${
        isEditing
          ? 'border-[#FACC15] bg-[#141414]'
          : 'border-[#2A2A2A] bg-[#141414]'
      }`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#FACC15]/10 text-[#FACC15]">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              Food &amp; Groceries Delivery Pricing
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Dynamic €/km rate, minimum delivery fee, and max delivery radius for restaurants &amp; grocery stores
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            size="sm"
            onClick={handleEdit}
            disabled={loading}
            className="bg-[#FACC15] text-black hover:bg-[#EAB308] font-medium h-8"
          >
            <Pencil className="w-3.5 h-3.5 mr-1.5" />
            Edit
          </Button>
        )}
      </div>

      {loading ? (
        <div className="h-24 animate-pulse rounded bg-[#1A1A1A]" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-[#0A0A0A] border border-[#222222]">
            <div>
              <span className="text-sm font-medium text-white block">
                Delivery Fee Per Km (€/km)
              </span>
              <span className="text-xs text-[#6B7280]">
                Applied dynamically to Food &amp; Grocery order distances in checkout &amp; driver payouts
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#6B7280]">€</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  className="w-28 rounded bg-[#141414] border border-[#3F3F46] px-3 py-1.5 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
                <span className="text-sm font-medium text-[#6B7280]">/km</span>
              </div>
            ) : (
              <span className="text-lg font-bold text-[#FACC15]">
                €{deliveryFeePerKm.toFixed(2)} / km
              </span>
            )}
          </div>

          <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-[#0A0A0A] border border-[#222222]">
            <div>
              <span className="text-sm font-medium text-white block">
                Minimum Delivery Fee (€)
              </span>
              <span className="text-xs text-[#6B7280]">
                Minimum delivery fee charged on short-distance orders
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#6B7280]">€</span>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={minFeeInput}
                  onChange={(e) => setMinFeeInput(e.target.value)}
                  className="w-28 rounded bg-[#141414] border border-[#3F3F46] px-3 py-1.5 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
            ) : (
              <span className="text-lg font-bold text-[#FACC15]">
                €{minDeliveryFee.toFixed(2)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-[#0A0A0A] border border-[#222222]">
            <div>
              <span className="text-sm font-medium text-white block">
                Maximum Delivery Radius (km)
              </span>
              <span className="text-xs text-[#6B7280]">
                Orders beyond this distance from the restaurant or store are blocked
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={maxRadiusInput}
                  onChange={(e) => setMaxRadiusInput(e.target.value)}
                  className="w-28 rounded bg-[#141414] border border-[#3F3F46] px-3 py-1.5 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
                <span className="text-sm font-medium text-[#6B7280]">km</span>
              </div>
            ) : (
              <span className="text-lg font-bold text-[#FACC15]">
                {maxDeliveryRadiusKm.toFixed(1)} km
              </span>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-[#1A1A1A]/60 p-3 text-xs text-[#9CA3AF]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FACC15]" />
            <div>
              • <strong className="text-white">Dynamic Delivery Fee:</strong>{' '}
              Calculated as{' '}
              <code className="text-[#FACC15]">
                max(minDeliveryFee, distance × €/km)
              </code>{' '}
              (or €0.00 when the supplier offers free delivery).
              <br />
              • <strong className="text-white">Radius Guard:</strong>{' '}
              Businesses outside the maximum delivery radius are shown as unavailable for booking.
            </div>
          </div>

          {isEditing && (
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#2A2A2A]">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={saving}
                className="border-[#2A2A2A] text-white hover:bg-[#1A1A1A]"
              >
                <X className="w-3.5 h-3.5 mr-1.5" />
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="bg-[#FACC15] text-black hover:bg-[#EAB308] font-medium"
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
