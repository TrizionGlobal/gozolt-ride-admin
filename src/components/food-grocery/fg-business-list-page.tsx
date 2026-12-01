'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Search,
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  Star,
  MapPin,
  MoreVertical,
  Eye,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  ShieldX,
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
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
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
  icon,
  detailBase,
  emptyText,
}: FGBusinessListPageProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data, loading, refetch } = useFGBusinesses({
    type: businessType,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    page,
    limit,
  });

  const businesses = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const handleToggleActive = async (business: FGBusinessListItem) => {
    try {
      await foodGroceryAdminService.toggleBusinessActive(business.id, !business.isActive);
      toast.success(`${business.name} ${!business.isActive ? 'activated' : 'deactivated'}`);
      refetch();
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
    } catch {
      toast.error('Failed to approve supplier');
    }
  };

  const columns: ColumnDef<FGBusinessListItem>[] = [
    {
      key: 'name',
      title: 'Business',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.imageUrl ? (
            <Image
              src={row.imageUrl}
              alt={row.name}
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl object-cover border border-[#2A2A2A]"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E1E1E] border border-[#2A2A2A]">
              <Building2 className="h-5 w-5 text-[#52525B]" />
            </div>
          )}
          <div>
            <p className="font-semibold text-white">{row.name}</p>
            <p className="text-xs text-[#6B7280]">{row.supplier?.email ?? '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      title: 'Location',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-[#9CA3AF]">
          <MapPin className="h-3.5 w-3.5 text-[#52525B]" />
          {row.city}
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => (
        <div className="flex flex-col gap-1">
          <Badge
            variant="outline"
            className={cn(
              'w-fit text-xs font-semibold',
              row.isActive
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-red-500/30 bg-red-500/10 text-red-400',
            )}
          >
            {row.isActive ? 'Active' : 'Inactive'}
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              'w-fit text-xs',
              row.status === 'OPEN'
                ? 'border-green-500/20 bg-green-500/10 text-green-400'
                : 'border-zinc-500/20 bg-zinc-500/10 text-zinc-400',
            )}
          >
            {row.status}
          </Badge>
        </div>
      ),
    },
    {
      key: 'supplierStatus',
      title: 'Supplier',
      render: (row) => {
        const s = row.supplier?.status;
        return (
          <Badge
            variant="outline"
            className={cn(
              'text-xs font-semibold',
              s === 'ACTIVE'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : s === 'PENDING_VERIFICATION'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                : 'border-red-500/30 bg-red-500/10 text-red-400',
            )}
          >
            {s ?? '—'}
          </Badge>
        );
      },
    },
    {
      key: 'rating',
      title: 'Rating',
      render: (row) => (
        <div className="flex items-center gap-1 text-sm font-semibold text-white">
          <Star className="h-3.5 w-3.5 text-[#FCD223]" />
          {row.rating != null ? Number(row.rating).toFixed(1) : '—'}
          <span className="text-xs font-normal text-[#6B7280]">({row.ratingCount ?? 0})</span>
        </div>
      ),
    },
    {
      key: 'counts',
      title: 'Products / Orders',
      render: (row) => (
        <div className="text-sm text-[#9CA3AF]">
          {row._count?.products ?? 0} items · {row._count?.orders ?? 0} orders
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      className: 'text-center',
      render: (row) => (
        <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-[#6B7280] hover:text-white">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-[#2A2A2A] bg-[#141414]">
              <DropdownMenuItem asChild>
                <Link
                  href={`${detailBase}/${row.id}`}
                  className="flex cursor-pointer items-center gap-2 text-white"
                >
                  <Eye className="h-4 w-4" />
                  View Details
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#2A2A2A]" />
              {row.supplier?.status !== 'ACTIVE' && (
                <DropdownMenuItem
                  className="flex cursor-pointer items-center gap-2 text-emerald-400 focus:text-emerald-400"
                  onClick={() => handleApproveSupplier(row)}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Approve Supplier
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className={cn(
                  'flex cursor-pointer items-center gap-2',
                  row.isActive ? 'text-red-400 focus:text-red-400' : 'text-emerald-400 focus:text-emerald-400',
                )}
                onClick={() => handleToggleActive(row)}
              >
                {row.isActive ? (
                  <><ToggleLeft className="h-4 w-4" /> Deactivate</>
                ) : (
                  <><ToggleRight className="h-4 w-4" /> Activate</>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#141414]">
            <span className="text-3xl">{icon}</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="mt-1 text-sm text-[#6B7280]">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total"
          value={total}
          icon={<Building2 className="h-5 w-5" />}
          color="blue"
          isLoading={loading}
        />
        <SummaryCard
          title="Active"
          value={businesses.filter((b) => b.isActive).length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="emerald"
          isLoading={loading}
        />
        <SummaryCard
          title="Inactive / Pending"
          value={businesses.filter((b) => !b.isActive).length}
          icon={<Clock className="h-5 w-5" />}
          color="amber"
          isLoading={loading}
        />
      </div>

      {/* Filters + Table */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
        <div className="flex flex-col gap-3 border-b border-[#2A2A2A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
            <Input
              placeholder="Search by name or city..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="border-[#2A2A2A] bg-[#0A0A0A] pl-9 text-white placeholder:text-[#52525B]"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-40 border-[#2A2A2A] bg-[#0A0A0A] text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-[#2A2A2A] bg-[#141414]">
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <ServerSideTable
          columns={columns}
          data={businesses}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          rowKey="id"
          onRowClick={(row) => {
            window.location.href = `${detailBase}/${row.id}`;
          }}
          emptyText={
            <div className="py-20 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A]">
                <Building2 className="h-8 w-8 text-[#52525B]" />
              </div>
              <p className="text-base font-bold text-white">No businesses found</p>
              <p className="mt-1 max-w-sm mx-auto text-sm text-[#6B7280]">{emptyText}</p>
            </div>
          }
        />
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
  color = 'blue',
  isLoading = false,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color?: 'blue' | 'amber' | 'emerald';
  isLoading?: boolean;
}) {
  const colorMap = {
    blue: 'bg-blue-500/10 text-blue-400',
    amber: 'bg-amber-500/10 text-amber-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
  };
  if (isLoading) {
    return (
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
        <Skeleton className="h-12 w-full bg-[#2A2A2A]" />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#2A2A2A] bg-[#141414] p-4">
      <div className={`shrink-0 rounded-xl p-3 ${colorMap[color]}`}>{icon}</div>
      <div>
        <p className="text-xs font-semibold capitalize text-[#6B7280]">{title}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}

