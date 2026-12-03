'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Banknote,
  CreditCard,
  Wallet,
  History,
  Search,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDate, cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { sanitizeSearchQuery } from '@/lib/sanitize';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { toast } from 'sonner';

interface FGDriverSettlementKpis {
  totalDriversCount: number;
  totalCashCollected: number;
  totalCardDeliveryEarnings: number;
  totalPaidOut: number;
  totalPayableToDrivers: number;
  totalCashDebtOwedByDrivers: number;
}

interface FGDriverSettlementRow {
  driverId: string;
  driverCode: string;
  driverName: string;
  phone?: string | null;
  vehicleType?: string | null;
  selectedServices?: string[];
  totalCashCollected: number;
  totalDeliveryFees: number;
  cardDeliveryFees: number;
  totalPaidOut: number;
  owedBalance: number;
  lastPaymentDate?: string | null;
  totalDeliveries: number;
}

interface FGPayoutLogItem {
  id: string;
  amount: number;
  deductions: number;
  notes?: string | null;
  createdAt: string;
  driver?: {
    firstName: string;
    lastName: string;
    driverId: string;
  } | null;
}

const fmtEur = (n: number) =>
  `€${Number(n || 0).toLocaleString('en-MT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function FoodGroceryDriversSettlementsPage() {
  const [activeTab, setActiveTab] = useState<'settlements' | 'history'>('settlements');
  const [kpis, setKpis] = useState<FGDriverSettlementKpis>({
    totalDriversCount: 0,
    totalCashCollected: 0,
    totalCardDeliveryEarnings: 0,
    totalPaidOut: 0,
    totalPayableToDrivers: 0,
    totalCashDebtOwedByDrivers: 0,
  });
  const [loadingKpis, setLoadingKpis] = useState(true);

  const [drivers, setDrivers] = useState<FGDriverSettlementRow[]>([]);
  const [driversTotal, setDriversTotal] = useState(0);
  const [driversPage, setDriversPage] = useState(1);
  const [driversLimit, setDriversLimit] = useState(20);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Payment Due' | 'Debt Due' | 'Settled'>('All');

  const [logs, setLogs] = useState<FGPayoutLogItem[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsLimit, setLogsLimit] = useState(20);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [modalMode, setModalMode] = useState<'pay' | 'settle-debt' | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<FGDriverSettlementRow | null>(null);
  const [modalAmount, setModalAmount] = useState('');
  const [modalDeductions, setModalDeductions] = useState('0');
  const [modalNotes, setModalNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchKpis = useCallback(async () => {
    setLoadingKpis(true);
    try {
      const res = await apiClient.get<FGDriverSettlementKpis>(
        '/admin/food-grocery-drivers/settlements/kpis',
      );
      setKpis(res.data);
    } catch {
      toast.error('Failed to load Food & Grocery driver settlement KPIs');
    } finally {
      setLoadingKpis(false);
    }
  }, []);

  const fetchDrivers = useCallback(async () => {
    setLoadingDrivers(true);
    try {
      const params: Record<string, string | number> = {
        page: driversPage,
        limit: driversLimit,
      };
      const cleanSearch = sanitizeSearchQuery(debouncedSearch);
      if (cleanSearch) params.search = cleanSearch;
      if (statusFilter !== 'All') params.status = statusFilter;

      const res = await apiClient.get<{ data: FGDriverSettlementRow[]; total: number }>(
        '/admin/food-grocery-drivers/settlements/drivers',
        { params },
      );
      setDrivers(res.data?.data ?? []);
      setDriversTotal(res.data?.total ?? 0);
    } catch {
      toast.error('Failed to load driver settlements');
    } finally {
      setLoadingDrivers(false);
    }
  }, [driversPage, driversLimit, debouncedSearch, statusFilter]);

  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await apiClient.get<{ data: FGPayoutLogItem[]; total: number }>(
        '/admin/food-grocery-drivers/settlements/payout-logs',
        { params: { page: logsPage, limit: logsLimit } },
      );
      setLogs(res.data?.data ?? []);
      setLogsTotal(res.data?.total ?? 0);
    } catch {
      toast.error('Failed to load driver payout history');
    } finally {
      setLoadingLogs(false);
    }
  }, [logsPage, logsLimit]);

  useEffect(() => {
    fetchKpis();
  }, [fetchKpis]);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchLogs();
    }
  }, [activeTab, fetchLogs]);

  const openModal = (mode: 'pay' | 'settle-debt', row: FGDriverSettlementRow) => {
    setModalMode(mode);
    setSelectedDriver(row);
    setModalAmount(
      mode === 'pay'
        ? Math.max(0, row.owedBalance).toFixed(2)
        : Math.abs(Math.min(0, row.owedBalance)).toFixed(2),
    );
    setModalDeductions('0');
    setModalNotes('');
  };

  const handleSubmitModal = async () => {
    if (!selectedDriver || !modalMode) return;
    const amt = Number(modalAmount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    setSubmitting(true);
    try {
      if (modalMode === 'pay') {
        await apiClient.post(
          `/admin/food-grocery-drivers/settlements/pay/${selectedDriver.driverId}`,
          {
            amount: amt,
            deductions: Number(modalDeductions) || 0,
            notes: modalNotes.trim() || undefined,
          },
        );
        toast.success(`Paid ${fmtEur(amt)} to ${selectedDriver.driverName}`);
      } else {
        await apiClient.post(
          `/admin/food-grocery-drivers/settlements/settle-debt/${selectedDriver.driverId}`,
          {
            amount: amt,
            notes: modalNotes.trim() || undefined,
          },
        );
        toast.success(`Settled ${fmtEur(amt)} COD cash debt for ${selectedDriver.driverName}`);
      }
      setModalMode(null);
      setSelectedDriver(null);
      await Promise.all([fetchKpis(), fetchDrivers()]);
      if (activeTab === 'history') await fetchLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Settlement action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnDef<FGDriverSettlementRow>[] = [
    {
      key: 'driverName',
      title: 'Driver',
      render: (row) => (
        <div>
          <p className="font-semibold text-white">{row.driverName}</p>
          <p className="text-xs text-[#6B7280]">
            {row.driverCode} · {row.vehicleType || 'Delivery'} · {row.totalDeliveries} deliveries
          </p>
        </div>
      ),
    },
    {
      key: 'totalDeliveryFees',
      title: 'Delivery Fees (100% Driver)',
      render: (row) => (
        <span className="font-semibold text-white">{fmtEur(row.totalDeliveryFees)}</span>
      ),
    },
    {
      key: 'cardDeliveryFees',
      title: 'Card / Online Fees',
      render: (row) => <span className="text-sky-300">{fmtEur(row.cardDeliveryFees)}</span>,
    },
    {
      key: 'totalCashCollected',
      title: 'COD Cash Collected',
      render: (row) => <span className="text-amber-300">{fmtEur(row.totalCashCollected)}</span>,
    },
    {
      key: 'totalPaidOut',
      title: 'Paid Out',
      render: (row) => <span className="text-emerald-400">{fmtEur(row.totalPaidOut)}</span>,
    },
    {
      key: 'owedBalance',
      title: 'Net Balance',
      render: (row) => {
        if (row.owedBalance > 0) {
          return (
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
              Admin owes {fmtEur(row.owedBalance)}
            </span>
          );
        }
        if (row.owedBalance < 0) {
          return (
            <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-red-400">
              Driver owes {fmtEur(Math.abs(row.owedBalance))}
            </span>
          );
        }
        return (
          <span className="inline-flex items-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A] px-2.5 py-0.5 text-xs font-semibold text-[#9CA3AF]">
            Settled
          </span>
        );
      },
    },
    {
      key: 'actions',
      title: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.owedBalance > 0 && (
            <button
              type="button"
              onClick={() => openModal('pay', row)}
              className="rounded-lg bg-[#FCD223] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#FCD223]/90"
            >
              Pay Driver
            </button>
          )}
          {row.owedBalance < 0 && (
            <button
              type="button"
              onClick={() => openModal('settle-debt', row)}
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
            >
              Settle Cash Debt
            </button>
          )}
          {row.owedBalance === 0 && (
            <button
              type="button"
              onClick={() => openModal('pay', row)}
              className="rounded-lg border border-[#2A2A2A] px-3 py-1.5 text-xs font-semibold text-[#9CA3AF] hover:text-white"
            >
              Record Payout
            </button>
          )}
        </div>
      ),
    },
  ];

  const logColumns: ColumnDef<FGPayoutLogItem>[] = [
    {
      key: 'createdAt',
      title: 'Date',
      render: (row) => <span className="text-xs text-[#D1D5DB]">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'driver',
      title: 'Driver',
      render: (row) => (
        <div>
          <p className="font-semibold text-white">
            {row.driver ? `${row.driver.firstName} ${row.driver.lastName}`.trim() : '—'}
          </p>
          <p className="text-xs text-[#6B7280]">{row.driver?.driverId || '—'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      title: 'Amount',
      render: (row) => <span className="font-semibold text-emerald-400">{fmtEur(row.amount)}</span>,
    },
    {
      key: 'deductions',
      title: 'Deductions',
      render: (row) => <span className="text-xs text-[#9CA3AF]">{fmtEur(row.deductions)}</span>,
    },
    {
      key: 'notes',
      title: 'Notes',
      render: (row) => <span className="text-xs text-[#9CA3AF]">{row.notes || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Food &amp; Grocery Driver Settlements</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Drivers earn 100% of the Delivery Fee. For COD cash orders, drivers keep the Delivery Fee and settle the remaining cash with Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchKpis();
            if (activeTab === 'settlements') fetchDrivers();
            else fetchLogs();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[#2A2A2A] bg-[#141414] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E1E1E]"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={`Payable to Drivers (${kpis.totalDriversCount})`}
          value={fmtEur(kpis.totalPayableToDrivers)}
          isLoading={loadingKpis}
          icon={Wallet}
        />
        <KpiCard
          label="Card Delivery Earnings"
          value={fmtEur(kpis.totalCardDeliveryEarnings)}
          isLoading={loadingKpis}
          icon={CreditCard}
        />
        <KpiCard
          label={`COD Cash (Debt: ${fmtEur(kpis.totalCashDebtOwedByDrivers)})`}
          value={fmtEur(kpis.totalCashCollected)}
          isLoading={loadingKpis}
          icon={Banknote}
        />
        <KpiCard
          label="Total Paid Out"
          value={fmtEur(kpis.totalPaidOut)}
          isLoading={loadingKpis}
          icon={CheckCircle2}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#2A2A2A] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('settlements')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeTab === 'settlements'
              ? 'bg-[#FCD223] text-black'
              : 'bg-[#141414] text-[#9CA3AF] hover:text-white',
          )}
        >
          <Users className="h-4 w-4" />
          Driver Balances
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeTab === 'history'
              ? 'bg-[#FCD223] text-black'
              : 'bg-[#141414] text-[#9CA3AF] hover:text-white',
          )}
        >
          <History className="h-4 w-4" />
          Payout History
        </button>
      </div>

      {activeTab === 'settlements' ? (
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
          <div className="flex flex-col gap-3 border-b border-[#2A2A2A] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
              <input
                type="text"
                placeholder="Search driver name, code, phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setDriversPage(1);
                }}
                className="w-full rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] py-2 pl-9 pr-3 text-sm text-white placeholder:text-[#52525B] focus:border-[#FCD223] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['All', 'Payment Due', 'Debt Due', 'Settled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setDriversPage(1);
                  }}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                    statusFilter === st
                      ? 'border-[#FCD223] bg-[#FCD223]/15 text-[#FCD223]'
                      : 'border-[#2A2A2A] bg-[#0A0A0A] text-[#9CA3AF] hover:text-white',
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <ServerSideTable
            columns={columns}
            data={drivers}
            isLoading={loadingDrivers}
            page={driversPage}
            limit={driversLimit}
            total={driversTotal}
            onPageChange={setDriversPage}
            onLimitChange={setDriversLimit}
            rowKey="driverId"
            emptyText="No Food & Grocery drivers found"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
          <ServerSideTable
            columns={logColumns}
            data={logs}
            isLoading={loadingLogs}
            page={logsPage}
            limit={logsLimit}
            total={logsTotal}
            onPageChange={setLogsPage}
            onLimitChange={setLogsLimit}
            rowKey="id"
            emptyText="No driver payout logs found"
          />
        </div>
      )}

      {/* Pay / Settle Debt Modal */}
      {modalMode && selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#2A2A2A] bg-[#141414] p-6 text-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
              <div className="flex items-center gap-2">
                {modalMode === 'settle-debt' ? (
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                ) : (
                  <Wallet className="h-5 w-5 text-[#FCD223]" />
                )}
                <h2 className="text-lg font-bold">
                  {modalMode === 'pay' ? 'Pay Driver Delivery Earnings' : 'Settle Driver COD Cash Debt'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-[#9CA3AF] hover:bg-[#2A2A2A] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-[#2A2A2A] bg-[#0A0A0A] p-3 text-sm">
                <p className="font-semibold text-white">{selectedDriver.driverName}</p>
                <p className="text-xs text-[#6B7280]">{selectedDriver.driverCode}</p>
                <div className="mt-2 flex justify-between border-t border-[#2A2A2A] pt-2">
                  <span className="text-[#9CA3AF]">Current Balance:</span>
                  <span
                    className={cn(
                      'font-bold',
                      selectedDriver.owedBalance >= 0 ? 'text-emerald-400' : 'text-red-400',
                    )}
                  >
                    {selectedDriver.owedBalance >= 0
                      ? `Admin owes ${fmtEur(selectedDriver.owedBalance)}`
                      : `Driver owes ${fmtEur(Math.abs(selectedDriver.owedBalance))}`}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Amount (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={modalAmount}
                  onChange={(e) => setModalAmount(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white focus:border-[#FCD223] focus:outline-none"
                />
              </div>

              {modalMode === 'pay' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                    Deductions (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={modalDeductions}
                    onChange={(e) => setModalDeductions(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white focus:border-[#FCD223] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder={modalMode === 'pay' ? 'Weekly payout...' : 'Cash handed over...'}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] px-3 py-2 text-sm text-white focus:border-[#FCD223] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg border border-[#2A2A2A] px-4 py-2 text-sm font-medium text-white hover:bg-[#2A2A2A]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitModal}
                className="rounded-lg bg-[#FCD223] px-4 py-2 text-sm font-semibold text-black hover:bg-[#FCD223]/90 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
