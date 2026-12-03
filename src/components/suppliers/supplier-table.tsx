'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, Star, UtensilsCrossed, ShoppingBasket } from 'lucide-react';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { SupplierStatusBadge } from './supplier-status-badge';
import { SupplierActionsMenu } from './supplier-actions-menu';
import { SupplierDetailDrawer } from './supplier-detail-drawer';
import { TIER_DISPLAY, TIER_COLORS } from '@/services/admin/supplier.types';
import { supplierService } from '@/services/admin/supplier.service';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { SupplierListResponse, SupplierListItem } from '@/services/admin/supplier.types';

interface SupplierTableProps {
  data: SupplierListResponse | null;
  loading: boolean;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onRefetch: () => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onSuspend: (id: string) => void;
  onChangeCommission?: (id: string) => void;
  showRating?: boolean;
  serviceType?: string;
}

export function SupplierTable({
  data,
  loading,
  page,
  limit,
  onPageChange,
  onLimitChange,
  onRefetch,
  onApprove,
  onReject,
  onSuspend,
  onChangeCommission,
  showRating = false,
  serviceType,
}: SupplierTableProps) {
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updatingBankDetailsId, setUpdatingBankDetailsId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const isRental = serviceType === 'CAR_RENTAL' || serviceType === 'BIKE_RENTAL';
  const isAirportTransfer = serviceType === 'AIRPORT_TRANSFER';
  const isFoodGrocery = serviceType === 'RESTAURANT' || serviceType === 'GROCERY_STORE';
  const showVehicles = !isAirportTransfer && !isFoodGrocery;
  const showDrivers = !isRental && !isFoodGrocery;
  const showCancellationAndRevenue = !isRental && !isAirportTransfer && !isFoodGrocery;

  const handleViewDetail = (id: string) => {
    setSelectedSupplierId(id);
    setDrawerOpen(true);
  };

  const columns: ColumnDef<SupplierListItem>[] = [
    {
      key: 'company',
      title: isFoodGrocery
        ? serviceType === 'RESTAURANT'
          ? 'Restaurant'
          : 'Grocery Store'
        : 'Company',
      render: (row) => (
        <div className="flex items-center gap-3">
          {isFoodGrocery && (
            row.fgBusiness?.imageUrl ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewImage({
                    url: row.fgBusiness!.imageUrl!,
                    title: row.fgBusiness!.name || row.companyName,
                  });
                }}
                title="View profile image"
                className="shrink-0 rounded-lg border border-[#2A2A2A] overflow-hidden hover:border-[#FACC15] transition-colors focus:outline-none"
              >
                <Image
                  src={row.fgBusiness.imageUrl}
                  alt={row.fgBusiness.name || row.companyName}
                  width={38}
                  height={38}
                  className="h-9 w-9 object-cover"
                />
              </button>
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#1A1A1A]">
                {serviceType === 'GROCERY_STORE' ? (
                  <ShoppingBasket className="h-4 w-4 text-green-400" />
                ) : (
                  <UtensilsCrossed className="h-4 w-4 text-orange-400" />
                )}
              </div>
            )
          )}
          <div className="flex flex-col min-w-0">
            <span className="truncate text-sm font-medium text-white">
              {isFoodGrocery ? row.fgBusiness?.name || row.companyName : row.companyName}
            </span>
            {isFoodGrocery && (
              <>
                <span className="truncate text-xs text-[#6B7280]">{row.email}</span>
                {row.contactPhone && (
                  <span className="text-xs text-[#6B7280]">{row.contactPhone}</span>
                )}
              </>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'reg',
      title: 'VAT Number',
      render: (row) => (
        <span className="text-sm text-[#9CA3AF] font-mono">{row.vatNumber || '—'}</span>
      ),
    },
    /*
    {
      key: 'tier',
      title: 'Subscription Tier',
      render: (row) => {
        const tier = row.subscription?.tier;
        const displayName = tier ? (TIER_DISPLAY as any)[tier] || (typeof tier === 'string' ? tier.charAt(0).toUpperCase() + tier.slice(1).toLowerCase() : 'Standard') : null;
        const colorClass = tier ? (TIER_COLORS as any)[tier] || 'bg-emerald-900/50 text-emerald-400 border border-emerald-800' : '';
        return displayName ? (
          <span className={cn('inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium', colorClass)}>
            {displayName}
          </span>
        ) : (
          <span className="inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium bg-[#2A2A2A] text-[#9CA3AF] border border-[#3A3A3A]">
            Not Subscribed
          </span>
        );
      },
    },
    */
    {
      key: 'status',
      title: 'Status',
      render: (row) => <SupplierStatusBadge status={row.status} />,
    },
    ...(showRating
      ? [
        {
          key: 'rating',
          title: 'Rating',
          render: (row: SupplierListItem) => (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white">
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  (row.rating ?? 0) > 0
                    ? 'fill-[#FACC15] text-[#FACC15]'
                    : 'fill-[#FACC15]/40 text-[#FACC15]/40',
                )}
              />
              {(row.rating ?? 0) > 0 ? Number(row.rating).toFixed(1) : '0.0'}
            </span>
          ),
        },
      ]
      : []),
    ...(showVehicles
      ? [
        {
          key: 'vehicles',
          title: 'Vehicles',
          render: (row: SupplierListItem) => <span className="text-sm text-[#9CA3AF]">{row._count.vehicles}</span>,
        },
      ]
      : []),
    ...(showDrivers
      ? [
        {
          key: 'drivers',
          title: 'Drivers',
          render: (row: SupplierListItem) => <span className="text-sm text-[#9CA3AF]">{row._count.drivers}</span>,
        },
      ]
      : []),
    ...(isFoodGrocery
      ? [
        {
          key: 'location',
          title: 'Location',
          render: (row: SupplierListItem) => (
            <span className="text-sm text-[#9CA3AF]">
              {row.fgBusiness?.city || '—'}
            </span>
          ),
        },
        {
          key: 'catalogue',
          title: serviceType === 'RESTAURANT' ? 'Menu / Orders' : 'Items / Orders',
          render: (row: SupplierListItem) => (
            <span className="text-sm text-[#9CA3AF]">
              {row.fgBusiness?._count?.products ?? 0} items · {row.fgBusiness?._count?.orders ?? 0} orders
            </span>
          ),
        },
        {
          key: 'operationalStatus',
          title: 'Store Status',
          render: (row: SupplierListItem) => (
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
                row.fgBusiness?.status === 'OPEN'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-[#2A2A2A] bg-[#1A1A1A] text-[#9CA3AF]',
              )}
            >
              {row.fgBusiness?.status || '—'}
            </span>
          ),
        },
      ]
      : []),
    ...(showCancellationAndRevenue
      ? [
        {
          key: 'penalties',
          title: 'Cancellation Fees',
          render: (row: SupplierListItem) => (
            <span className="text-sm text-[#9CA3AF]">&euro;{Number(row.userCancellationFees || 0).toFixed(2)}</span>
          ),
        },
        {
          key: 'revenue',
          title: 'Revenue',
          render: (row: SupplierListItem) => (
            <span className="text-sm text-white">€{(row.totalRevenue ?? 0).toLocaleString()}</span>
          ),
        },
      ]
      : []),
    {
      key: 'editBankDetails',
      title: 'Edit Bank Details',
      render: (row) => {
        const isUpdating = updatingBankDetailsId === row.id;
        const handleToggleBankDetails = async (checked: boolean) => {
          setUpdatingBankDetailsId(row.id);
          try {
            await supplierService.toggleBankDetailsPermission(row.id, checked);
            toast.success(checked ? 'Bank edit enabled' : 'Bank edit disabled');
            onRefetch();
          } catch {
            toast.error('Failed to update permission');
          } finally {
            setUpdatingBankDetailsId(null);
          }
        };
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={row.editBankDetails}
              onCheckedChange={handleToggleBankDetails}
              disabled={isUpdating}
              aria-label="Toggle bank details edit"
            />
            {isUpdating && <Loader2 className="h-4 w-4 animate-spin text-[#9CA3AF]" />}
          </div>
        );
      },
    },
    {
      key: 'action',
      title: 'Actions',
      render: (row) => {
        const handleActivate = async () => {
          try {
            await supplierService.activateSupplier(row.id);
            toast.success(`${row.companyName} activated successfully`);
            onRefetch();
          } catch {
            toast.error('Failed to activate supplier');
          }
        };
        return (
          <SupplierActionsMenu
            status={row.status}
            onView={() => handleViewDetail(row.id)}
            onApprove={() => onApprove(row.id)}
            onReject={() => onReject(row.id)}
            onSuspend={() => onSuspend(row.id)}
            onActivate={handleActivate}
            onChangeCommission={onChangeCommission ? () => onChangeCommission(row.id) : undefined}
          />
        );
      },
    },
  ];

  return (
    <>
      <div className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] overflow-hidden">
        <ServerSideTable<SupplierListItem>
          columns={columns}
          data={data?.data ?? []}
          isLoading={loading}
          page={page}
          limit={limit}
          total={data?.meta.total ?? 0}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          rowKey="id"
          emptyText="No suppliers found. Try adjusting your filters."
        />
      </div>

      <SupplierDetailDrawer
        supplierId={selectedSupplierId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />

      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="border-[#2A2A2A] bg-[#141414] text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">{previewImage?.title} — Profile Image</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-2">
              <Image
                src={previewImage.url}
                alt={previewImage.title}
                width={600}
                height={400}
                className="max-h-[65vh] w-auto rounded-md object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
