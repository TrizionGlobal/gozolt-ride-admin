'use client';

import { useState, useEffect } from 'react';
import { Pencil, X, Save, Car, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pricingService } from '@/services/admin/pricing.service';
import { toast } from 'sonner';

export function RentalDeliveryPricingCard() {
  const [deliveryChargePerKm, setDeliveryChargePerKm] = useState<number>(2.0);
  const [isEditing, setIsEditing] = useState(false);
  const [chargeInput, setChargeInput] = useState<string>('2.00');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    pricingService
      .getRentalDeliveryPricing()
      .then((data) => {
        if (!mounted || !data) return;
        const charge = Number(data.deliveryChargePerKm ?? 2.0);
        setDeliveryChargePerKm(charge);
        setChargeInput(charge.toFixed(2));
      })
      .catch((err) => {
        console.error('Failed to load rental delivery pricing config:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleEdit = () => {
    setChargeInput(deliveryChargePerKm.toFixed(2));
    setIsEditing(true);
  };

  const handleCancel = () => {
    setChargeInput(deliveryChargePerKm.toFixed(2));
    setIsEditing(false);
  };

  const handleSave = async () => {
    const chargeNum = parseFloat(chargeInput);
    if (isNaN(chargeNum) || chargeNum < 0) {
      toast.error('Delivery charge per km must be €0.00 or greater');
      return;
    }

    setSaving(true);
    try {
      const res = await pricingService.updateRentalDeliveryPricing({
        deliveryChargePerKm: chargeNum,
      });
      const nextCharge = Number(res?.deliveryChargePerKm ?? chargeNum);
      setDeliveryChargePerKm(nextCharge);
      setChargeInput(nextCharge.toFixed(2));
      setIsEditing(false);
      toast.success('Car & Bike Rental delivery charge updated');
    } catch (error) {
      console.error('Failed to update rental delivery pricing:', error);
      toast.error('Failed to update Car & Bike Rental delivery charge');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-5 transition-colors ${isEditing
          ? 'border-[#FACC15]/70 bg-[#121214]'
          : 'border-white/10 bg-[#121214]'
        }`}
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FACC15]/10 text-[#FACC15]">
            <Car className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Car &amp; Bike Rentals
            </h3>
            <p className="text-xs text-zinc-400">
              Doorstep vehicle delivery rate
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
        <div className="h-20 animate-pulse rounded-lg bg-white/5" />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#0A0A0A] border border-white/5">
            <div>
              <span className="text-sm font-medium text-white block">
                Delivery Charge / km
              </span>
              <span className="text-xs text-zinc-500">
                Applied to car &amp; bike rental deliveries
              </span>
            </div>

            {isEditing ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-400">€</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={chargeInput}
                  onChange={(e) => setChargeInput(e.target.value)}
                  className="w-24 rounded-md bg-[#161618] border border-white/15 px-2.5 py-1 text-right text-sm font-medium text-white focus:border-[#FACC15] focus:outline-none"
                />
                <span className="text-xs text-zinc-400">/km</span>
              </div>
            ) : (
              <span className="text-base font-semibold text-[#FACC15]">
                €{deliveryChargePerKm.toFixed(2)} / km
              </span>
            )}
          </div>

          {/* <p className="flex items-center gap-1.5 text-[11px] text-zinc-400 pt-1">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
            <span>
              Saved in the database and applied immediately to Car &amp; Bike Rental quotes.
            </span>
          </p> */}

          {isEditing && (
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
              <Button
                size="sm"
                variant="outline"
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
