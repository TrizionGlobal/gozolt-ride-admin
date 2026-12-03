'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Search,
  Building2,
  CheckCircle2,
  Star,
  MapPin,
  MoreVertical,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  UtensilsCrossed,
  ShoppingBasket,
  Layers,
  Package,
  RefreshCw,
  ArrowRight,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFGBusinesses } from '@/hooks/use-food-grocery-admin';
import { foodGroceryAdminService } from '@/services/food-grocery/food-grocery-admin.service';
import type { FGBusinessListItem, FGBusinessType } from '@/services/food-grocery/food-grocery-admin.types';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { supplierService } from '@/services/admin/supplier.service';
import { cn } from '@/lib/utils';

interface FGBusinessListPageProps {
  businessType: FGBusinessType;
  title: string;
  subtitle: string;
  icon: string;
  detailBase: string;
  emptyText: string;
}

export function FGBusinessListPage({
  businessType,
  title,
  subtitle,
  detailBase,
  emptyText,
}: FGBusinessListPageProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const limit = 12;
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: summaryData, loading: summaryLoading, refetch: refetchSummary } = useFGBusinesses({
    type: businessType,
    page: 1,
    limit: 200,
  });

  const { data, loading, refetch } = useFGBusinesses({
    type: businessType,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    page,
    limit,
  });

  const businesses = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = Math.max(1, data?.meta?.totalPages ?? Math.ceil(total / limit));

  const isRestaurant = businessType === 'RESTAURANT';
  const summaryList = summaryData?.data ?? [];
  const kpiTotal = summaryData?.meta?.total ?? summaryList.length;
  const totalActive = useMemo(() => summaryList.filter((b) => b.isActive).length, [summaryList]);
  const totalItems = useMemo(
    () => summaryList.reduce((sum, b) => sum + (b._count?.products ?? 0), 0),
    [summaryList],
  );
  const totalCategories = useMemo(
    () => summaryList.reduce((sum, b) => sum + (b._count?.categories ?? 0), 0),
    [summaryList],
  );

  const handleToggleActive = async (business: FGBusinessListItem) => {
    try {
      await foodGroceryAdminService.toggleBusinessActive(business.id, !business.isActive);
      toast.success(`${business.name} ${!business.isActive ? 'activated' : 'deactivated'}`);
      refetch();
      refetchSummary();
    } catch {
      toast.error('Failed to update business status');
    }
  };

  const handleApproveSupplier = async (business: FGBusinessListItem) => {
    if (!business.supplier?.id) return;
    try {
      await supplierService.approveSupplier(business.supplier.id);
      toast.success(`${business.name} supplier approved`);
      refetch();
      refetchSummary();
    } catch {
      toast.error('Failed to approve supplier');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2A2A2A] bg-[#141414]">
            {isRestaurant ? (
              <UtensilsCrossed className="h-5 w-5 text-[#FACC15]" />
            ) : (
              <ShoppingBasket className="h-5 w-5 text-emerald-400" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="mt-1 text-sm text-[#6B7280]">{subtitle}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            refetch();
            refetchSummary();
          }}
          disabled={loading}
          className="self-start border-[#2A2A2A] bg-[#141414] text-white hover:bg-[#1E1E1E] sm:self-auto"
        >
          <RefreshCw className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* 4-Column KPI Row (does not reload on search/filter) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-[#FACC15]" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold capitalize tracking-wide text-[#6B7280]">
              {isRestaurant ? 'Total Restaurants' : 'Total Grocery Stores'}
            </p>
            <Building2 className="h-4 w-4 text-[#FACC15]" />
          </div>
          {summaryLoading && !summaryData ? (
            <Skeleton className="mt-3 h-7 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-2 text-2xl font-bold text-white">{kpiTotal}</p>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-emerald-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold capitalize tracking-wide text-[#6B7280]">
              Active Partners
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          {summaryLoading && !summaryData ? (
            <Skeleton className="mt-3 h-7 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-2 text-2xl font-bold text-emerald-400">{totalActive}</p>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-sky-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold capitalize tracking-wide text-[#6B7280]">
              {isRestaurant ? 'Total Menu Items' : 'Catalogue Items'}
            </p>
            <Package className="h-4 w-4 text-sky-400" />
          </div>
          {summaryLoading && !summaryData ? (
            <Skeleton className="mt-3 h-7 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-2 text-2xl font-bold text-white">{totalItems}</p>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-purple-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold capitalize tracking-wide text-[#6B7280]">
              Total Categories
            </p>
            <Layers className="h-4 w-4 text-purple-400" />
          </div>
          {summaryLoading && !summaryData ? (
            <Skeleton className="mt-3 h-7 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-2 text-2xl font-bold text-white">{totalCategories}</p>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#2A2A2A] bg-[#141414] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
          <Input
            placeholder={isRestaurant ? 'Search restaurant by name or city...' : 'Search store by name or city...'}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="border-[#2A2A2A] bg-[#0A0A0A] pl-9 text-white placeholder:text-[#52525B]"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-44 border-[#2A2A2A] bg-[#0A0A0A] text-white">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent className="border-[#2A2A2A] bg-[#141414] text-white">
            <SelectItem value="ALL" className="cursor-pointer focus:bg-[#2A2A2A] focus:text-white">
              All Status
            </SelectItem>
            <SelectItem value="ACTIVE" className="cursor-pointer focus:bg-[#2A2A2A] focus:text-white">
              Active Only
            </SelectItem>
            <SelectItem value="INACTIVE" className="cursor-pointer focus:bg-[#2A2A2A] focus:text-white">
              Inactive Only
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Restaurant / Grocery Store Card Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-14 w-14 rounded-xl bg-[#2A2A2A]" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-36 bg-[#2A2A2A]" />
                  <Skeleton className="h-3 w-24 bg-[#2A2A2A]" />
                </div>
              </div>
              <Skeleton className="h-16 w-full rounded-lg bg-[#2A2A2A]" />
              <Skeleton className="h-9 w-full rounded-lg bg-[#2A2A2A]" />
            </div>
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] py-20 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A]">
            <Building2 className="h-8 w-8 text-[#52525B]" />
          </div>
          <p className="text-base font-bold text-white">
            {isRestaurant ? 'No restaurants found' : 'No grocery stores found'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#6B7280]">{emptyText}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((biz) => {
            const detailHref = `${detailBase}/${biz.id}`;
            const phone = biz.phone || biz.supplier?.contactPhone;

            return (
              <div
                key={biz.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] transition-all hover:-translate-y-0.5 hover:border-[#FACC15]/50 hover:shadow-lg"
              >
                <Link href={detailHref} className="flex flex-1 flex-col p-5">
                  {/* Top Header: Image + Name + Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      {biz.imageUrl ? (
                        <Image
                          src={biz.imageUrl}
                          alt={biz.name}
                          width={56}
                          height={56}
                          className="h-14 w-14 shrink-0 rounded-xl border border-[#2A2A2A] object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#2A2A2A] bg-[#1A1A1A]">
                          {isRestaurant ? (
                            <UtensilsCrossed className="h-6 w-6 text-orange-400" />
                          ) : (
                            <ShoppingBasket className="h-6 w-6 text-emerald-400" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-white transition-colors group-hover:text-[#FACC15]">
                          {biz.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                          <span className="truncate">{biz.city}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#2A2A2A] bg-[#0A0A0A] px-2 py-0.5 text-xs font-semibold text-white">
                      <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" />
                      <span>{biz.rating != null ? Number(biz.rating).toFixed(1) : '5.0'}</span>
                    </div>
                  </div>

                  {/* Status Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[11px] font-medium',
                        biz.status === 'OPEN'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-[#2A2A2A] bg-[#1A1A1A] text-[#9CA3AF]',
                      )}
                    >
                      {biz.status}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[11px] font-medium',
                        biz.isActive
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-red-500/30 bg-red-500/10 text-red-400',
                      )}
                    >
                      {biz.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  {/* Contact Info */}
                  <div className="mt-4 space-y-1.5 text-xs text-[#9CA3AF]">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                      <span className="truncate">{biz.supplier?.email ?? '—'}</span>
                    </div>
                    {phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                        <span>{phone}</span>
                      </div>
                    )}
                  </div>

                  {/* 3-Column Stats Strip */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#222222] bg-[#0A0A0A] p-3 text-center">
                    <div>
                      <p className="text-sm font-bold text-white">{biz._count?.categories ?? 0}</p>
                      <p className="text-[11px] text-[#6B7280]">Categories</p>
                    </div>
                    <div className="border-x border-[#222222]">
                      <p className="text-sm font-bold text-[#FACC15]">{biz._count?.products ?? 0}</p>
                      <p className="text-[11px] text-[#6B7280]">{isRestaurant ? 'Food Items' : 'Items'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{biz._count?.orders ?? 0}</p>
                      <p className="text-[11px] text-[#6B7280]">Orders</p>
                    </div>
                  </div>
                </Link>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between border-t border-[#222222] bg-[#111111] px-5 py-3">
                  <Link
                    href={detailHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FACC15] hover:underline"
                  >
                    {isRestaurant ? 'View Details, Menu & Add-ons' : 'View Details, Catalogue & Add-ons'}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-[#6B7280] hover:text-white">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="border-[#2A2A2A] bg-[#141414]">
                      {biz.supplier?.status !== 'ACTIVE' && (
                        <>
                          <DropdownMenuItem
                            className="flex cursor-pointer items-center gap-2 text-emerald-400 focus:text-emerald-400"
                            onClick={() => handleApproveSupplier(biz)}
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Approve Supplier
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-[#2A2A2A]" />
                        </>
                      )}
                      <DropdownMenuItem
                        className={cn(
                          'flex cursor-pointer items-center gap-2',
                          biz.isActive ? 'text-red-400 focus:text-red-400' : 'text-emerald-400 focus:text-emerald-400',
                        )}
                        onClick={() => handleToggleActive(biz)}
                      >
                        {biz.isActive ? (
                          <><ToggleLeft className="h-4 w-4" /> Deactivate</>
                        ) : (
                          <><ToggleRight className="h-4 w-4" /> Activate</>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > limit && (
        <div className="flex items-center justify-between rounded-xl border border-[#2A2A2A] bg-[#141414] px-4 py-3 text-xs text-[#9CA3AF]">
          <span>
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 border-[#2A2A2A] bg-[#0A0A0A] text-white hover:bg-[#1E1E1E]"
            >
              <ChevronLeft className="mr-1 h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 border-[#2A2A2A] bg-[#0A0A0A] text-white hover:bg-[#1E1E1E]"
            >
              Next
              <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
