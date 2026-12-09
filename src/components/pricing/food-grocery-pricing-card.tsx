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
      className={`rounded-xl border p-5 transition-colors ${
        isEditing
          ? 'border-[#FACC15]/70 bg-[#121214]'
          : 'border-white/10 bg-[#121214]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FACC15]/10 text-[#FACC15]">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Food &amp; Groceries
            </h3>
            <p className="text-xs text-zinc-400">
              Restaurants &amp; grocery store delivery rates
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            size="sm"
            onClick={handleEdit}
            disabled={loading}
            className="bg-[#FACC15] text-black hover:bg-[#EAB308] font-medium h-8 px-3"
          >
            <Pencil className="w-3.5 h-3.5 mr-1.5" />
            Edit
          </Button>
        )}
      </div>

      {loading ? (
        <div className="h-36 animate-pulse rounded-lg bg-white/5" />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#0A0A0A] border border-white/5">
            <div>
              <span className="text-sm font-medium text-white block">
                Delivery Fee / km
              </span>
              <span className="text-xs text-zinc-500">
                Per-km checkout &amp; driver payout rate
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-400">€</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  className="w-24 rounded-md bg-[#161618] border border-white/15 px-2.5 py-1 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
                <span className="text-xs text-zinc-400">/km</span>
              </div>
            ) : (
              <span className="text-base font-semibold text-[#FACC15]">
                €{deliveryFeePerKm.toFixed(2)} / km
              </span>
            )}
          </div>

          <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#0A0A0A] border border-white/5">
            <div>
              <span className="text-sm font-medium text-white block">
                Minimum Fee
              </span>
              <span className="text-xs text-zinc-500">
                Base fee for short-distance orders
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-400">€</span>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={minFeeInput}
                  onChange={(e) => setMinFeeInput(e.target.value)}
                  className="w-24 rounded-md bg-[#161618] border border-white/15 px-2.5 py-1 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
            ) : (
              <span className="text-base font-semibold text-[#FACC15]">
                €{minDeliveryFee.toFixed(2)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#0A0A0A] border border-white/5">
            <div>
              <span className="text-sm font-medium text-white block">
                Max Delivery Radius
              </span>
              <span className="text-xs text-zinc-500">
                Maximum allowed distance from store
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={maxRadiusInput}
                  onChange={(e) => setMaxRadiusInput(e.target.value)}
                  className="w-24 rounded-md bg-[#161618] border border-white/15 px-2.5 py-1 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
                <span className="text-xs text-zinc-400">km</span>
              </div>
            ) : (
              <span className="text-base font-semibold text-[#FACC15]">
                {maxDeliveryRadiusKm.toFixed(1)} km
              </span>
            )}
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-zinc-400 pt-1">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
            <span>
              Fee uses <code className="text-zinc-200">max(minFee, distance × €/km)</code> unless free delivery applies.
            </span>
          </p>

          {isEditing && (
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
                disabled={saving}
                className="border-white/10 text-zinc-300 hover:bg-white/5 h-8"
              >
                <X className="w-3.5 h-3.5 mr-1.5" />
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="bg-[#FACC15] text-black hover:bg-[#EAB308] font-medium h-8"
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
