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
  Search,
  Layers,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useFGBusinessDetail } from '@/hooks/use-food-grocery-admin';
import { foodGroceryAdminService } from '@/services/food-grocery/food-grocery-admin.service';
import { supplierService } from '@/services/admin/supplier.service';
import { toast } from 'sonner';
import { cn, formatDate } from '@/lib/utils';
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
  const [activeTab, setActiveTab] = useState<'menu' | 'details'>('menu');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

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
        <Skeleton className="h-5 w-44 bg-[#2A2A2A]" />

        {/* Header Card Skeleton */}
        <div className="rounded-2xl border border-[#2A2A2A] bg-[#141414] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-xl bg-[#2A2A2A]" />
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-6 w-36 bg-[#2A2A2A]" />
                  <Skeleton className="h-5 w-20 rounded-full bg-[#2A2A2A]" />
                  <Skeleton className="h-5 w-16 rounded-full bg-[#2A2A2A]" />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Skeleton className="h-3.5 w-32 bg-[#2A2A2A]" />
                  <Skeleton className="h-3.5 w-28 bg-[#2A2A2A]" />
                  <Skeleton className="h-3.5 w-36 bg-[#2A2A2A]" />
                </div>
              </div>
            </div>
            <Skeleton className="h-9 w-28 rounded-lg bg-[#2A2A2A]" />
          </div>
        </div>

        {/* 4 KPI Cards Skeleton */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-4 space-y-3 flex flex-col items-center">
              <Skeleton className="h-3 w-20 bg-[#2A2A2A]" />
              <Skeleton className="h-7 w-14 bg-[#2A2A2A]" />
            </div>
          ))}
        </div>

        {/* Tabs Skeleton */}
        <div className="flex items-center gap-4 border-b border-[#2A2A2A] pb-2.5">
          <Skeleton className="h-5 w-28 bg-[#2A2A2A]" />
          <Skeleton className="h-5 w-32 bg-[#2A2A2A]" />
        </div>

        {/* Content Cards Skeleton */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-3">
              <Skeleton className="h-4 w-32 bg-[#2A2A2A]" />
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="flex justify-between py-1.5 border-b border-[#1E1E1E] last:border-0">
                  <Skeleton className="h-3.5 w-24 bg-[#2A2A2A]" />
                  <Skeleton className="h-3.5 w-28 bg-[#2A2A2A]" />
                </div>
              ))}
            </div>
          ))}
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
            <p className="text-xs font-semibold capitalize tracking-wide text-[#6B7280]">{s.label}</p>
            <p className="mt-2 text-2xl font-bold text-[#FCD223]">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[#2A2A2A]">
        {[
          { key: 'menu', label: 'Menu / Catalogue' },
          {
            key: 'details',
            label: business.businessType === 'GROCERY_STORE' ? 'Store Details' : 'Restaurant Details',
          },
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
      {activeTab === 'details' && (() => {
        const rawHours = business.operatingHours ?? business.openingHours;
        const hoursRows: Array<{ day: string; label: string }> = [];
        if (Array.isArray(rawHours)) {
          for (const h of rawHours) {
            const dayName = h.day || h.dayOfWeek || 'Day';
            const closed = Boolean(h.isClosed || h.closed);
            hoursRows.push({
              day: String(dayName),
              label: closed ? 'Closed' : `${h.open || h.openTime || '09:00'} – ${h.close || h.closeTime || '22:00'}`,
            });
          }
        } else if (rawHours && typeof rawHours === 'object') {
          for (const [dayKey, val] of Object.entries(rawHours as Record<string, any>)) {
            if (typeof val === 'string') {
              hoursRows.push({ day: dayKey, label: val });
            } else if (val && typeof val === 'object') {
              const closed = Boolean(val.isClosed || val.closed || val.isOpen === false);
              hoursRows.push({
                day: dayKey,
                label: closed
                  ? 'Closed'
                  : `${val.open || val.openTime || '09:00'} – ${val.close || val.closeTime || '22:00'}`,
              });
            }
          }
        }


        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-3">
                <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">Business Info</h3>
                <InfoRow label="Business Type" value={business.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store'} />
                <InfoRow label="Operational Status" value={business.status} />
                <InfoRow label="Min Order" value={`€${Number(business.minimumOrder ?? 0).toFixed(2)}`} />
                <InfoRow label="Preparation Time" value={business.preparationTime || '15–20 min'} />
                {business.storeType && <InfoRow label="Store Type" value={business.storeType} />}
                {business.offerText && <InfoRow label="Active Offer" value={business.offerText} />}
                {(business.cuisineTypes?.length > 0 || (business.cuisines?.length ?? 0) > 0) && (
                  <InfoRow
                    label="Cuisines / Specialties"
                    value={(business.cuisineTypes?.length ? business.cuisineTypes : business.cuisines ?? []).join(', ')}
                  />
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
                <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">Location &amp; Contact</h3>
                <InfoRow label="Address" value={business.address} />
                <InfoRow label="City" value={business.city} />
                <InfoRow label="Phone" value={business.phone || business.supplier?.contactPhone || '—'} />
                <InfoRow label="Email" value={business.supplier?.email || '—'} />
                <InfoRow label="Registered" value={formatDate(business.createdAt)} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Operating Hours */}
              <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#FACC15]" />
                  <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">
                    Operating Hours
                  </h3>
                </div>
                {hoursRows.length === 0 ? (
                  <p className="text-sm text-[#9CA3AF]">Standard operating hours (not customized).</p>
                ) : (
                  <div className="divide-y divide-[#1E1E1E]">
                    {hoursRows.map((row) => (
                      <div key={row.day} className="flex items-center justify-between py-2 text-sm">
                        <span className="capitalize text-[#9CA3AF]">{row.day}</span>
                        <span className={row.label === 'Closed' ? 'text-red-400 font-medium' : 'text-white font-medium'}>
                          {row.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ratings & Reviews */}
              <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">
                      Ratings &amp; Reviews
                    </h3>
                  </div>
                  <span className="text-sm font-bold text-[#FACC15]">
                    {business.rating ? Number(business.rating).toFixed(1) : '5.0'} ({business.ratingCount ?? 0} reviews)
                  </span>
                </div>
                {!business.ratings || business.ratings.length === 0 ? (
                  <p className="text-sm text-[#9CA3AF]">No customer reviews submitted yet.</p>
                ) : (
                  <div className="divide-y divide-[#1E1E1E] max-h-60 overflow-y-auto">
                    {business.ratings.map((rev) => {
                      const score = rev.businessRating ?? rev.rating ?? 5;
                      const customerName = rev.user
                        ? `${rev.user.firstName ?? ''} ${rev.user.lastName ?? ''}`.trim() || 'Customer'
                        : 'Customer';
                      return (
                        <div key={rev.id} className="py-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-white">{customerName}</span>
                            <span className="flex items-center gap-1 text-amber-400">
                              <Star className="h-3 w-3 fill-amber-400" />
                              {Number(score).toFixed(1)}
                            </span>
                          </div>
                          {rev.comment && (
                            <p className="mt-1 text-xs text-[#9CA3AF]">{rev.comment}</p>
                          )}
                          <p className="mt-0.5 text-[11px] text-[#6B7280]">
                            {formatDate(rev.createdAt)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {activeTab === 'menu' && (() => {
        const categories = business.categories ?? [];
        const products = business.products ?? [];

        const filteredProducts = products.filter((p) => {
          const matchesCat =
            selectedCategory === 'ALL' || (p.category?.name ?? 'Uncategorized') === selectedCategory;
          const q = menuSearch.trim().toLowerCase();
          const matchesSearch =
            !q ||
            p.name.toLowerCase().includes(q) ||
            (p.description ?? '').toLowerCase().includes(q) ||
            (p.category?.name ?? '').toLowerCase().includes(q);
          return matchesCat && matchesSearch;
        });

        const addonRows = products.flatMap((p) =>
          (p.modifierGroups ?? []).flatMap((g) =>
            (g.options ?? []).map((opt) => ({
              id: `${p.id}-${g.id}-${opt.id}`,
              itemName: p.name,
              groupName: g.name,
              isRequired: g.isRequired,
              maxSelect: g.maxSelect,
              optionName: opt.name,
              price: Number(opt.price ?? 0),
              isAvailable: opt.isAvailable,
            })),
          ),
        );

        return (
          <div className="space-y-6">
            {/* Categories Table */}
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] overflow-hidden">
              <div className="border-b border-[#2A2A2A] px-5 py-3.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">
                  Categories ({categories.length})
                </h3>
              </div>
              {categories.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B7280]">No categories added yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#2A2A2A] bg-[#0A0A0A] text-xs capitalize text-[#6B7280]">
                      <tr>
                        <th className="px-5 py-3">Category Name</th>
                        <th className="px-5 py-3">Description</th>
                        <th className="px-5 py-3 text-center">Order</th>
                        <th className="px-5 py-3 text-center">Items</th>
                        <th className="px-5 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E1E1E]">
                      {categories.map((cat) => (
                        <tr key={cat.id} className="hover:bg-[#1A1A1A]/50">
                          <td className="px-5 py-3 font-semibold text-white">{cat.name}</td>
                          <td className="px-5 py-3 text-xs text-[#9CA3AF]">{cat.description || '—'}</td>
                          <td className="px-5 py-3 text-center text-[#9CA3AF]">
                            {cat.displayOrder ?? cat.sortOrder ?? 0}
                          </td>
                          <td className="px-5 py-3 text-center font-medium text-white">
                            {cat._count?.products ??
                              products.filter((p) => p.category?.id === cat.id || p.category?.name === cat.name).length}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-xs',
                                cat.isActive !== false
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                  : 'border-red-500/30 bg-red-500/10 text-red-400',
                              )}
                            >
                              {cat.isActive !== false ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Menu Items / Products Table */}
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-[#2A2A2A] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">
                  Menu Items / Products ({filteredProducts.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                    <input
                      type="text"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Search items..."
                      className="h-8 w-48 rounded-md border border-[#2A2A2A] bg-[#0A0A0A] pl-8 pr-3 text-xs text-white placeholder:text-[#6B7280] focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="h-8 rounded-md border border-[#2A2A2A] bg-[#0A0A0A] px-2.5 text-xs text-[#9CA3AF] focus:border-[#FACC15] focus:outline-none"
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6B7280]">No items match your filter</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#2A2A2A] bg-[#0A0A0A] text-xs capitalize text-[#6B7280]">
                      <tr>
                        <th className="px-5 py-3">Item</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Price</th>
                        <th className="px-5 py-3">Add-ons</th>
                        <th className="px-5 py-3 text-right">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E1E1E]">
                      {filteredProducts.map((product) => {
                        const basePrice = Number(product.basePrice ?? product.price ?? 0);
                        const offerPrice = product.offerPrice != null ? Number(product.offerPrice) : null;
                        const groups = product.modifierGroups ?? [];
                        const totalOptions = groups.reduce((acc, g) => acc + (g.options?.length ?? 0), 0);

                        return (
                          <tr key={product.id} className="hover:bg-[#1A1A1A]/50 align-top">
                            <td className="px-5 py-3.5">
                              <div className="flex items-start gap-3">
                                {product.imageUrl ? (
                                  <Image
                                    src={product.imageUrl}
                                    alt={product.name}
                                    width={44}
                                    height={44}
                                    className="h-11 w-11 shrink-0 rounded-lg border border-[#2A2A2A] object-cover"
                                  />
                                ) : (
                                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#1E1E1E]">
                                    <Package className="h-5 w-5 text-[#52525B]" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-white">{product.name}</p>
                                  {product.description && (
                                    <p className="mt-0.5 line-clamp-2 max-w-xs text-xs text-[#6B7280]">
                                      {product.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#D1D5DB]">
                              {product.category?.name ?? '—'}
                            </td>
                            <td className="px-5 py-3.5">
                              {offerPrice != null && offerPrice < basePrice ? (
                                <div>
                                  <span className="font-semibold text-[#FCD223]">€{offerPrice.toFixed(2)}</span>
                                  <span className="ml-1.5 text-xs text-[#6B7280] line-through">
                                    €{basePrice.toFixed(2)}
                                  </span>
                                </div>
                              ) : (
                                <span className="font-semibold text-[#FCD223]">€{basePrice.toFixed(2)}</span>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              {groups.length === 0 ? (
                                <span className="text-xs text-[#6B7280]">None</span>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-white">
                                    <Layers className="h-3 w-3 text-[#FACC15]" />
                                    {groups.length} group{groups.length === 1 ? '' : 's'} ({totalOptions} options)
                                  </span>
                                  <div className="flex flex-wrap gap-1">
                                    {groups.map((g) => (
                                      <span
                                        key={g.id}
                                        className="rounded bg-[#1E1E1E] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]"
                                      >
                                        {g.name}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <Badge
                                variant="outline"
                                className={cn(
                                  'text-xs',
                                  product.isAvailable
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                    : 'border-red-500/30 bg-red-500/10 text-red-400',
                                )}
                              >
                                {product.isAvailable ? 'Available' : 'Unavailable'}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Add-ons & Modifiers Table */}
            <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] overflow-hidden">
              <div className="border-b border-[#2A2A2A] px-5 py-3.5">
                <h3 className="text-sm font-semibold capitalize tracking-wide text-[#6B7280]">
                  Add-ons &amp; Modifier Options ({addonRows.length})
                </h3>
              </div>
              {addonRows.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B7280]">
                  No add-ons or modifiers configured for this partner
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#2A2A2A] bg-[#0A0A0A] text-xs capitalize text-[#6B7280]">
                      <tr>
                        <th className="px-5 py-3">Linked Item</th>
                        <th className="px-5 py-3">Add-on Group</th>
                        <th className="px-5 py-3">Option Name</th>
                        <th className="px-5 py-3">Price</th>
                        <th className="px-5 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E1E1E]">
                      {addonRows.map((a) => (
                        <tr key={a.id} className="hover:bg-[#1A1A1A]/50">
                          <td className="px-5 py-3 font-medium text-white">{a.itemName}</td>
                          <td className="px-5 py-3 text-xs text-[#D1D5DB]">{a.groupName}</td>
                          <td className="px-5 py-3 text-white">{a.optionName}</td>

                          <td className="px-5 py-3 font-medium text-[#FCD223]">
                            {a.price > 0 ? `+€${a.price.toFixed(2)}` : 'Free'}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-xs',
                                a.isAvailable
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                  : 'border-red-500/30 bg-red-500/10 text-red-400',
                              )}
                            >
                              {a.isAvailable ? 'Available' : 'Unavailable'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}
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

