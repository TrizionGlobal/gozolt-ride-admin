'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import {
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  MoreVertical,
  ShieldCheck,
  ShieldX,
  Eye,
  Mail,
  Phone,
  MapPin,
  Star,
  Download,
} from 'lucide-react';
import { SupplierStatus } from '@/types';
import { useSuppliers } from '@/hooks/use-suppliers';
import { SupplierTabs, type SupplierTab } from '@/components/suppliers/supplier-tabs';
import { SupplierRejectModal } from '@/components/suppliers/supplier-reject-modal';
import { SupplierSuspendModal } from '@/components/suppliers/supplier-suspend-modal';
import { FGSupplierDetailDrawer } from '@/components/food-grocery/fg-supplier-detail-drawer';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supplierService } from '@/services/admin/supplier.service';
import type { SupplierListItem, SupplierFilterParams } from '@/services/admin/supplier.types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';

const TAB_STATUS_MAP: Record<SupplierTab, SupplierStatus | undefined> = {
  all: undefined,
  pending: SupplierStatus.PENDING_VERIFICATION,
  approved: SupplierStatus.ACTIVE,
  suspended: SupplierStatus.SUSPENDED,
  rejected: SupplierStatus.REJECTED,
};

interface FGSupplierManagementPageProps {
  serviceType: 'RESTAURANT' | 'GROCERY_STORE';
  title: string;
  subtitle: string;
  icon: string;
}

export function FGSupplierManagementPage({
  serviceType,
  title,
  subtitle,
  icon,
}: FGSupplierManagementPageProps) {
  const [activeTab, setActiveTab] = useState<SupplierTab>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  // Selected item states
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [rejectModalSupplier, setRejectModalSupplier] = useState<SupplierListItem | null>(null);
  const [suspendModalSupplier, setSuspendModalSupplier] = useState<SupplierListItem | null>(null);

  // Filter params
  const params: SupplierFilterParams = useMemo(
    () => ({
      status: TAB_STATUS_MAP[activeTab],
      page,
      limit,
      search: debouncedSearch || undefined,
      serviceType,
    }),
    [activeTab, page, limit, debouncedSearch, serviceType],
  );

  const { data, loading, refetch } = useSuppliers(params);

  // Derive pending count
  const cachedPendingCount = useRef(0);
  if (activeTab === 'pending' && data?.meta.total !== undefined) {
    cachedPendingCount.current = data.meta.total;
  }
  const pendingCount = cachedPendingCount.current;

  const handleTabChange = useCallback((tab: SupplierTab) => {
    setActiveTab(tab);
    setPage(1);
    setLimit(20);
  }, []);

  const handleApprove = async (id: string, name: string) => {
    try {
      await supplierService.approveSupplier(id);
      toast.success(`${name} approved successfully. Approval notification email sent.`);
      refetch();
    } catch {
      toast.error('Failed to approve registration');
    }
  };

  const suppliers = data?.data ?? [];
  const total = data?.meta.total ?? 0;

  const columns: ColumnDef<SupplierListItem>[] = [
    {
      key: 'company',
      title: 'Company / Registration',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2A2A2A] bg-[#1E1E1E]">
            <Building2 className="h-5 w-5 text-[#FCD223]" />
          </div>
          <div>
            <p className="font-semibold text-white">{row.companyName}</p>
            <p className="text-xs text-[#6B7280]">VAT / Reg: {row.vatNumber || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      title: 'Contact Details',
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="flex items-center gap-1.5 text-white">
            <Mail className="h-3 w-3 text-[#6B7280]" />
            {row.email}
          </div>
          <div className="flex items-center gap-1.5 text-[#9CA3AF]">
            <Phone className="h-3 w-3 text-[#6B7280]" />
            {row.contactPhone || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Registration Status',
      render: (row) => (
        <Badge
          variant="outline"
          className={cn(
            'text-xs font-semibold',
            row.status === 'ACTIVE'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : row.status === 'PENDING_VERIFICATION'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
              : row.status === 'SUSPENDED'
              ? 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400'
              : 'border-red-500/30 bg-red-500/10 text-red-400',
          )}
        >
          {row.status}
        </Badge>
      ),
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
      key: 'date',
      title: 'Registered On',
      render: (row) => (
        <span className="text-xs text-[#9CA3AF]">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      className: 'text-center',
      render: (row) => (
        <div className="flex justify-center items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          {row.status === 'PENDING_VERIFICATION' && (
            <>
              <Button
                size="sm"
                className="h-8 bg-emerald-600 px-2.5 text-xs text-white hover:bg-emerald-500"
                onClick={() => handleApprove(row.id, row.companyName)}
              >
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-red-500/30 px-2.5 text-xs text-red-400 hover:bg-red-500/10"
                onClick={() => setRejectModalSupplier(row)}
              >
                <ShieldX className="mr-1 h-3.5 w-3.5" />
                Reject
              </Button>
            </>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-[#6B7280] hover:text-white">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-[#2A2A2A] bg-[#141414]">
              <DropdownMenuItem
                className="flex cursor-pointer items-center gap-2 text-white"
                onClick={() => setSelectedSupplierId(row.id)}
              >
                <Eye className="h-4 w-4" />
                View Registration Details
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#2A2A2A]" />
              {row.status !== 'ACTIVE' && (
                <DropdownMenuItem
                  className="flex cursor-pointer items-center gap-2 text-emerald-400 focus:text-emerald-400"
                  onClick={() => handleApprove(row.id, row.companyName)}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Approve Registration
                </DropdownMenuItem>
              )}
              {row.status === 'ACTIVE' && (
                <DropdownMenuItem
                  className="flex cursor-pointer items-center gap-2 text-amber-400 focus:text-amber-400"
                  onClick={() => setSuspendModalSupplier(row)}
                >
                  <Clock className="h-4 w-4" />
                  Suspend Partner
                </DropdownMenuItem>
              )}
              {row.status !== 'REJECTED' && (
                <DropdownMenuItem
                  className="flex cursor-pointer items-center gap-2 text-red-400 focus:text-red-400"
                  onClick={() => setRejectModalSupplier(row)}
                >
                  <ShieldX className="h-4 w-4" />
                  Reject Registration
                </DropdownMenuItem>
              )}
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
            <Image
              src={icon}
              alt={title}
              width={64}
              height={64}
              className="h-full w-full object-cover"
              priority
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="mt-1 text-sm text-[#6B7280]">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <SupplierTabs
        activeTab={activeTab}
        onTabChange={handleTabChange}
        pendingCount={pendingCount}
      />

      {/* Filter / Search + Table */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
        <div className="flex flex-col gap-3 border-b border-[#2A2A2A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
            <Input
              placeholder="Search by company, email, phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="border-[#2A2A2A] bg-[#0A0A0A] pl-9 text-white placeholder:text-[#52525B]"
            />
          </div>
        </div>

        <ServerSideTable
          columns={columns}
          data={suppliers}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          rowKey="id"
          onRowClick={(row) => setSelectedSupplierId(row.id)}
          emptyText={
            <div className="py-20 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A]">
                <Building2 className="h-8 w-8 text-[#52525B]" />
              </div>
              <p className="text-base font-bold text-white">No registrations found</p>
              <p className="mt-1 text-sm text-[#6B7280]">
                Partners who register on the Gozolt Partner Portal will appear here for verification and approval.
              </p>
            </div>
          }
        />
      </div>

      {/* Detail Drawer */}
      <FGSupplierDetailDrawer
        supplierId={selectedSupplierId}
        serviceType={serviceType}
        open={!!selectedSupplierId}
        onOpenChange={(open) => !open && setSelectedSupplierId(null)}
        onApproveSuccess={() => refetch()}
        onRejectSuccess={() => refetch()}
      />

      {/* Reject Modal */}
      {rejectModalSupplier && (
        <SupplierRejectModal
          supplierId={rejectModalSupplier.id}
          supplierName={rejectModalSupplier.companyName}
          open={!!rejectModalSupplier}
          onOpenChange={(open) => !open && setRejectModalSupplier(null)}
          onSuccess={() => refetch()}
        />
      )}

      {/* Suspend Modal */}
      {suspendModalSupplier && (
        <SupplierSuspendModal
          supplierId={suspendModalSupplier.id}
          supplierName={suspendModalSupplier.companyName}
          open={!!suspendModalSupplier}
          onOpenChange={(open) => !open && setSuspendModalSupplier(null)}
          onSuccess={() => refetch()}
        />
      )}
    </div>
  );
}

