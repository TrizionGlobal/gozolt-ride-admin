'use client';

import { useState, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { RideStatus } from '@/types';
import { exportToCSV } from '@/lib/export-csv';
import { sanitizeSearchQuery } from '@/lib/sanitize';
import { useRides } from '@/hooks/use-rides';
import { RideTabs, type RideTab } from '@/components/rides/ride-tabs';
import { useDebounce } from '@/hooks/use-debounce';
import { RideTable } from '@/components/rides/ride-table';
import { RideRefundModal } from '@/components/rides/ride-refund-modal';
import { RideDisputeModal } from '@/components/rides/ride-dispute-modal';
import type { RideFilterParams } from '@/services/admin/ride.types';
import { ROUTES } from '@/lib/constants';

const VALID_TABS: RideTab[] = ['active', 'all', 'cancelled', 'disputed'];

export default function CabDriversBookingManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = (searchParams.get('tab') as RideTab) || 'all';
  const activeTab = (VALID_TABS.includes(tabParam) ? tabParam : 'all') as RideTab;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const [refundModal, setRefundModal] = useState<{
    open: boolean;
    rideId: string;
    rideDisplayId: string;
    fare: number;
  }>({ open: false, rideId: '', rideDisplayId: '', fare: 0 });

  const [disputeModal, setDisputeModal] = useState<{
    open: boolean;
    rideDisplayId: string;
    passengerName: string;
    driverName: string;
  }>({ open: false, rideDisplayId: '', passengerName: '', driverName: '' });

  const params: RideFilterParams | null = useMemo(() => {
    const base: RideFilterParams = {
      driverType: 'SELF_OWNED',
      search: debouncedSearch || undefined,
      page,
      limit,
    };
    if (activeTab === 'active') base.isActive = true;
    if (activeTab === 'cancelled') base.status = RideStatus.CANCELLED;
    if (activeTab === 'disputed') base.disputed = true;
    return base;
  }, [activeTab, debouncedSearch, page, limit]);

  const { data, loading, refetch } = useRides(params);

  const handleExport = useCallback(() => {
    if (!data?.data) return;
    const rows = data.data.map((r) => ({
      id: r._displayId,
      passenger: [r.user.firstName, r.user.lastName].filter(Boolean).join(' '),
      driver: r.driver ? `${r.driver.firstName} ${r.driver.lastName}` : '',
      vehicleType: r.vehicleType,
      status: r.status,
      fare: r.actualFare ?? r.estimatedFare,
      tip: r.tip?.amount ?? 0,
      paymentMethod: r.paymentMethod,
      date: r.requestedAt,
    }));
    exportToCSV(
      rows,
      [
        { key: 'id', label: 'ID' },
        { key: 'passenger', label: 'Passenger' },
        { key: 'driver', label: 'Driver' },
        { key: 'vehicleType', label: 'Vehicle Type' },
        { key: 'status', label: 'Status' },
        { key: 'fare', label: 'Fare' },
        { key: 'tip', label: 'Tip' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'date', label: 'Date' },
      ],
      'individual-cab-driver-bookings',
    );
  }, [data]);

  const handleTabChange = useCallback(
    (tab: RideTab) => {
      setPage(1);
      const newParams = new URLSearchParams();
      if (tab !== 'all') newParams.set('tab', tab);
      router.push(
        `${ROUTES.CAB_DRIVERS_BOOKINGS}${newParams.toString() ? `?${newParams.toString()}` : ''}`,
      );
    },
    [router],
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(sanitizeSearchQuery(value));
    setPage(1);
  }, []);

  const handleMutationSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Booking Management</h1>
          <p className="mt-0.5 text-sm text-[#6B7280]">
            Monitor &amp; manage all cab bookings fulfilled by individual drivers
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-[#1E1E1E]"
        >
          <RefreshCw className="h-4 w-4 text-[#FACC15]" />
          Refresh
        </button>
      </div>

      {/* Tabs + Search */}
      <RideTabs
        activeTab={activeTab}
        onTabChange={handleTabChange}
        search={search}
        onSearchChange={handleSearchChange}
        onExport={handleExport}
      />

      {/* Rides Table */}
      <RideTable
        data={data}
        loading={loading}
        page={page}
        limit={limit}
        onPageChange={setPage}
        onLimitChange={setLimit}
      />

      {/* Refund Modal */}
      {refundModal.rideId && (
        <RideRefundModal
          open={refundModal.open}
          onOpenChange={(open) => setRefundModal((prev) => ({ ...prev, open }))}
          rideId={refundModal.rideId}
          rideDisplayId={refundModal.rideDisplayId}
          fare={refundModal.fare}
          onSuccess={handleMutationSuccess}
        />
      )}

      {/* Dispute Modal */}
      {disputeModal.rideDisplayId && (
        <RideDisputeModal
          open={disputeModal.open}
          onOpenChange={(open) => setDisputeModal((prev) => ({ ...prev, open }))}
          rideDisplayId={disputeModal.rideDisplayId}
          passengerName={disputeModal.passengerName}
          driverName={disputeModal.driverName}
          onSuccess={handleMutationSuccess}
        />
      )}
    </div>
  );
}
