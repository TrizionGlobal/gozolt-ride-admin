'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  Mail,
  Star,
  Package,
  ClipboardList,
  ShieldCheck,
  ShieldX,
  ToggleLeft,
  ToggleRight,
  Tag,
  Clock,
  CheckCircle2,
  XCircle,
  UtensilsCrossed,
  Eye,
  Loader2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useFGBusinessDetail } from '@/hooks/use-food-grocery-admin';
import { foodGroceryAdminService } from '@/services/food-grocery/food-grocery-admin.service';
import { supplierService } from '@/services/admin/supplier.service';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { FGBusinessDetail, FGOrderStatus } from '@/services/food-grocery/food-grocery-admin.types';

const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  ACCEPTED: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  PREPARING: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
  READY_FOR_PICKUP: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
  PICKED_UP: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400',
  ON_THE_WAY: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  DELIVERED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  CANCELLED: 'border-red-500/30 bg-red-500/10 text-red-400',
};

interface FGBusinessDetailPageProps {
  backHref: string;
  backLabel: string;
}

export function FGBusinessDetailPage({ backHref, backLabel }: FGBusinessDetailPageProps) {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { data: business, loading, error } = useFGBusinessDetail(id);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'menu' | 'orders' | 'supplier'>('overview');

  const handleToggleActive = async () => {
    if (!business) return;
    setActionLoading(true);
    try {
      await foodGroceryAdminService.toggleBusinessActive(business.id, !business.isActive);
      toast.success(`Business ${!business.isActive ? 'activated' : 'deactivated'} successfully`);
      router.refresh();
    } catch {
      toast.error('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveSupplier = async () => {
    if (!business?.supplier?.id) return;
    setActionLoading(true);
    try {
      await supplierService.approveSupplier(business.supplier.id);
      toast.success('Supplier approved successfully');
      router.refresh();
    } catch {
      toast.error('Failed to approve supplier');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSupplier = async () => {
    if (!business?.supplier?.id) return;
    const reason = window.prompt('Enter rejection reason:');
    if (!reason) return;
    setActionLoading(true);
    try {
      await supplierService.rejectSupplier(business.supplier.id, { reason });
      toast.success('Supplier rejected');
      router.refresh();
    } catch {
      toast.error('Failed to reject supplier');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 bg-[#2A2A2A]" />
        <Skeleton className="h-48 w-full bg-[#2A2A2A]" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 bg-[#2A2A2A]" />)}
        </div>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <XCircle className="mb-4 h-12 w-12 text-red-400" />
        <p className="text-lg font-semibold text-white">Business not found</p>
        <p className="mt-1 text-sm text-[#6B7280]">{error ?? 'The requested business could not be loaded.'}</p>
        <Link href={backHref} className="mt-4">
          <Button variant="outline" className="border-[#2A2A2A] text-white">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to {backLabel}
          </Button>
        </Link>
      </div>
    );
  }

  const supplierStatus = business.supplier?.status;
  const isPendingApproval = supplierStatus === 'PENDING_VERIFICATION' || supplierStatus === 'PENDING';

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-sm text-[#6B7280] transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {backLabel}
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#2A2A2A] bg-[#141414] p-6 md:flex-row md:items-start md:justify-between">
        <div className="flex gap-4">
          {business.imageUrl ? (
            <Image
              src={business.imageUrl}
              alt={business.name}
              width={80}
              height={80}
              className="h-20 w-20 rounded-2xl object-cover border border-[#2A2A2A]"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#2A2A2A] bg-[#1E1E1E]">
              <Building2 className="h-10 w-10 text-[#52525B]" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-white">{business.name}</h1>
              <Badge
                variant="outline"
                className={cn(
                  'text-xs font-semibold',
                  business.businessType === 'RESTAURANT'
                    ? 'border-orange-500/30 bg-orange-500/10 text-orange-400'
                    : 'border-green-500/30 bg-green-500/10 text-green-400',
                )}
              >
                {business.businessType === 'RESTAURANT' ? '🍽️ Restaurant' : '🛒 Grocery Store'}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  'text-xs font-semibold',
                  business.isActive
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-red-500/30 bg-red-500/10 text-red-400',
                )}
              >
                {business.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-[#9CA3AF]">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {business.address}, {business.city}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {business.phone || '—'}
              </span>
              {business.supplier?.email && (
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {business.supplier.email}
                </span>
              )}
              {(business.rating ?? 0) > 0 && (
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Star className="h-3.5 w-3.5 text-[#FCD223]" />
                  {Number(business.rating).toFixed(1)} ({business.ratingCount} reviews)
                </span>
              )}
            </div>
            {business.description && (
              <p className="mt-2 text-sm text-[#6B7280]">{business.description}</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {isPendingApproval && (
            <>
              <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-500"
                onClick={handleApproveSupplier}
                disabled={actionLoading}
              >
                <ShieldCheck className="mr-2 h-4 w-4" />
                Approve Supplier
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                onClick={handleRejectSupplier}
                disabled={actionLoading}
              >
                <ShieldX className="mr-2 h-4 w-4" />
                Reject
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="outline"
            className={cn(
              'border',
              business.isActive
                ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10',
            )}
            onClick={handleToggleActive}
            disabled={actionLoading}
          >
            {actionLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : business.isActive ? (
              <ToggleLeft className="mr-2 h-4 w-4" />
            ) : (
              <ToggleRight className="mr-2 h-4 w-4" />
            )}
            {business.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Products', value: business._count?.products ?? 0, color: 'blue' },
          { label: 'Categories', value: business._count?.categories ?? 0, color: 'purple' },
          { label: 'Total Orders', value: business._count?.orders ?? 0, color: 'amber' },
          { label: 'Min Order', value: `€${Number(business.minimumOrder ?? 0).toFixed(2)}`, color: 'emerald' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">{s.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#FCD223]">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[#2A2A2A]">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'menu', label: 'Menu / Catalogue' },
          { key: 'orders', label: 'Recent Orders' },
          { key: 'supplier', label: 'Supplier Info' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            className={cn(
              'relative px-4 py-2.5 text-sm font-medium transition-colors',
              activeTab === tab.key
                ? 'text-[#FACC15]'
                : 'text-[#6B7280] hover:text-[#9CA3AF]',
            )}
          >
            {tab.label}
            {activeTab === tab.key && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FACC15]" />
            )}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">Business Info</h3>
              <InfoRow label="Business Type" value={business.businessType} />
              <InfoRow label="Operational Status" value={business.status} />
              <InfoRow label="Delivery Fee" value={`€${Number(business.deliveryFee ?? 0).toFixed(2)}`} />
              <InfoRow label="Min Order" value={`€${Number(business.minimumOrder ?? 0).toFixed(2)}`} />
              <InfoRow label="Est. Delivery" value={`${business.estimatedDeliveryTime ?? 30} mins`} />
              {business.cuisineTypes?.length > 0 && (
                <InfoRow label="Cuisine / Categories" value={business.cuisineTypes.join(', ')} />
              )}
              {business.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {business.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="border-[#2A2A2A] text-xs text-[#9CA3AF]">
                      <Tag className="mr-1 h-3 w-3" />{tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">Location</h3>
              <InfoRow label="Address" value={business.address} />
              <InfoRow label="City" value={business.city} />
              <InfoRow label="Latitude" value={String(business.latitude)} />
              <InfoRow label="Longitude" value={String(business.longitude)} />
              <InfoRow label="Slug" value={business.slug} />
              <InfoRow label="Registered" value={new Date(business.createdAt).toLocaleDateString()} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'menu' && (
        <div className="space-y-4">
          {/* Categories */}
          {business.categories?.length > 0 && (
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
                Categories ({business.categories.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {business.categories.map((cat) => (
                  <Badge key={cat.id} variant="outline" className="border-[#2A2A2A] text-sm text-[#9CA3AF]">
                    {cat.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Products */}
          <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
            <div className="border-b border-[#2A2A2A] px-5 py-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
                Products / Items ({business.products?.length ?? 0})
              </h3>
            </div>
            {business.products?.length === 0 ? (
              <div className="py-12 text-center text-[#6B7280]">No products listed yet</div>
            ) : (
              <div className="divide-y divide-[#1E1E1E]">
                {business.products?.map((product) => (
                  <div key={product.id} className="flex items-center gap-4 px-5 py-3">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt={product.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-lg object-cover border border-[#2A2A2A]"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#1E1E1E]">
                        <Package className="h-5 w-5 text-[#52525B]" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-white">{product.name}</p>
                      <p className="text-xs text-[#6B7280]">{product.category?.name ?? '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#FCD223]">€{Number(product.price).toFixed(2)}</p>
                      <Badge
                        variant="outline"
                        className={cn(
                          'mt-1 text-xs',
                          product.isAvailable
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border-red-500/30 bg-red-500/10 text-red-400',
                        )}
                      >
                        {product.isAvailable ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
          <div className="border-b border-[#2A2A2A] px-5 py-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
              Recent Orders (Last 10)
            </h3>
          </div>
          {business.orders?.length === 0 ? (
            <div className="py-12 text-center text-[#6B7280]">No orders yet</div>
          ) : (
            <div className="divide-y divide-[#1E1E1E]">
              {business.orders?.map((order) => (
                <div key={order.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-semibold text-white">
                      {order.formattedBookingId ?? order.id.substring(0, 8) + '...'}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-white">€{Number(order.totalAmount).toFixed(2)}</p>
                    <Badge
                      variant="outline"
                      className={cn('text-xs', ORDER_STATUS_COLORS[order.status] ?? 'border-zinc-500/30 text-zinc-400')}
                    >
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'supplier' && (
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">Supplier Registration Info</h3>
          {business.supplier ? (
            <>
              <InfoRow label="Company Name" value={business.supplier.companyName} />
              <InfoRow label="Email" value={business.supplier.email} />
              <InfoRow label="Phone" value={business.supplier.contactPhone ?? '—'} />
              <InfoRow label="Supplier ID" value={business.supplier.id} mono />
              <InfoRow label="Supplier Status">
                <Badge
                  variant="outline"
                  className={cn(
                    'text-xs font-semibold',
                    supplierStatus === 'ACTIVE'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : supplierStatus === 'PENDING_VERIFICATION'
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                      : 'border-red-500/30 bg-red-500/10 text-red-400',
                  )}
                >
                  {supplierStatus ?? '—'}
                </Badge>
              </InfoRow>
              <InfoRow label="Registered On" value={new Date(business.supplier.createdAt).toLocaleDateString()} />
              {isPendingApproval && (
                <div className="mt-4 flex gap-3 pt-3 border-t border-[#2A2A2A]">
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-500"
                    onClick={handleApproveSupplier}
                    disabled={actionLoading}
                  >
                    <ShieldCheck className="mr-2 h-4 w-4" />
                    Approve Supplier
                  </Button>
                  <Button
                    variant="outline"
                    className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                    onClick={handleRejectSupplier}
                    disabled={actionLoading}
                  >
                    <ShieldX className="mr-2 h-4 w-4" />
                    Reject Supplier
                  </Button>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#6B7280]">No supplier info available</p>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono = false,
  children,
}: {
  label: string;
  value?: string;
  mono?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 border-b border-[#1E1E1E] last:border-0">
      <span className="text-sm text-[#6B7280] shrink-0">{label}</span>
      {children ?? (
        <span className={cn('text-sm text-right text-white', mono && 'font-mono text-xs text-[#9CA3AF]')}>
          {value ?? '—'}
        </span>
      )}
    </div>
  );
}

