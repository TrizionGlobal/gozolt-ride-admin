'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import {
  DollarSign,
  Clock,
  CheckCircle,
  CheckCircle2,
  Receipt,
  Search,
  Loader2,
  Download,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { apiClient } from '@/lib/api-client';
import { formatDate, cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { toast } from 'sonner';

interface PartnerSettlementRow {
  id: string;
  supplierId: string | null;
  name: string;
  businessType: 'RESTAURANT' | 'GROCERY_STORE';
  isActive: boolean;
  address: string;
  phone: string | null;
  completedOrdersCount: number;
  storeSubtotalEarnings: number;
  platformVatCollected: number;
  deliveryFeesTotal: number;
  grossOrderValue: number;
  totalPaidOut: number;
  pendingPayout: number;
  lastPayoutDate: string | null;
}

interface PartnerSummary {
  totalPartners: number;
  totalStoreSubtotal: number;
  totalPlatformVat: number;
  totalDeliveryFees: number;
  totalPaidOut: number;
  totalPendingPayout: number;
}

interface PartnerPayoutLog {
  id: string;
  businessId: string | null;
  businessName: string;
  businessType: string | null;
  amount: number;
  status: string;
  notes: string | null;
  reference: string | null;
  createdAt: string;
}

type FGTab = 'settlement' | 'payout';

function fmtCompact(n: number | undefined | null): string {
  const num = Number(n);
  if (isNaN(num)) return '0';
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return num.toLocaleString('en-MT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const fmtEur = (n: number | undefined | null) =>
  `€${Number(n || 0).toFixed(2)}`;

export default function FoodGroceriesPayoutsPage() {
  const pathname = usePathname();
  const scopedType: 'RESTAURANT' | 'GROCERY_STORE' | undefined = pathname?.startsWith('/restaurants')
    ? 'RESTAURANT'
    : pathname?.startsWith('/grocery-stores')
      ? 'GROCERY_STORE'
      : undefined;

  const pageTitle =
    scopedType === 'RESTAURANT'
      ? 'Restaurants Payments'
      : scopedType === 'GROCERY_STORE'
        ? 'Grocery Stores Payments'
        : 'Food & Groceries Payments';

  const pageSubtitle =
    scopedType === 'RESTAURANT'
      ? 'Restaurants receive 100% of Items Subtotal. Delivery Fee goes to drivers, and 10% Platform VAT stays with Admin.'
      : scopedType === 'GROCERY_STORE'
        ? 'Grocery stores receive 100% of Items Subtotal. Delivery Fee goes to drivers, and 10% Platform VAT stays with Admin.'
        : 'Stores receive 100% of Items Subtotal. Delivery Fee goes to drivers, and 10% Platform VAT stays with Admin.';

  const [currentTab, setCurrentTab] = useState<FGTab>('settlement');
  const [filterOption, setFilterOption] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  const [rows, setRows] = useState<PartnerSettlementRow[]>([]);
  const [summary, setSummary] = useState<PartnerSummary>({
    totalPartners: 0,
    totalStoreSubtotal: 0,
    totalPlatformVat: 0,
    totalDeliveryFees: 0,
    totalPaidOut: 0,
    totalPendingPayout: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [logs, setLogs] = useState<PartnerPayoutLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsLimit, setLogsLimit] = useState(20);
  const [logsLoading, setLogsLoading] = useState(false);

  // Pay Settlement Modal state (matches ProcessPayoutsModal)
  const [payoutTarget, setPayoutTarget] = useState<PartnerSettlementRow | null>(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');
  const [payoutReference, setPayoutReference] = useState('');
  const [isCustomAmount, setIsCustomAmount] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState<{
    partnerName: string;
    amountSent: number;
    remainingAfter: number;
    reference: string | null;
  } | null>(null);

  const fetchSettlements = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (scopedType) {
        params.type = scopedType;
      } else if (filterOption === 'RESTAURANT' || filterOption === 'GROCERY_STORE') {
        params.type = filterOption;
      }
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const res = await apiClient.get<{ data: PartnerSettlementRow[]; summary: PartnerSummary }>(
        '/admin/food-groceries/settlements',
        { params },
      );
      setRows(res.data?.data ?? []);
      if (res.data?.summary) setSummary(res.data.summary);
    } catch {
      toast.error('Failed to load partner settlements');
    } finally {
      setLoading(false);
    }
  }, [scopedType, filterOption, debouncedSearch]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const params: Record<string, string | number> = { page: logsPage, limit: logsLimit };
      if (scopedType) params.type = scopedType;
      const res = await apiClient.get<{ data: PartnerPayoutLog[]; total: number }>(
        '/admin/food-groceries/payouts/logs',
        { params },
      );
      setLogs(res.data?.data ?? []);
      setLogsTotal(res.data?.total ?? 0);
    } catch {
      toast.error('Failed to load partner payout history');
    } finally {
      setLogsLoading(false);
    }
  }, [scopedType, logsPage, logsLimit]);

  useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  useEffect(() => {
    if (currentTab === 'payout') {
      fetchLogs();
    }
  }, [currentTab, fetchLogs]);

  const filteredRows = useMemo(() => {
    if (filterOption === 'PENDING') {
      return rows.filter((r) => r.pendingPayout > 0);
    }
    if (filterOption === 'COMPLETED') {
      return rows.filter((r) => r.pendingPayout <= 0 && r.totalPaidOut > 0);
    }
    return rows;
  }, [rows, filterOption]);

  const pagedRows = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredRows.slice(start, start + limit);
  }, [filteredRows, page, limit]);

  const filteredLogs = useMemo(() => {
    if (!debouncedSearch.trim()) return logs;
    const q = debouncedSearch.trim().toLowerCase();
    return logs.filter(
      (l) =>
        l.businessName.toLowerCase().includes(q) ||
        (l.reference ?? '').toLowerCase().includes(q) ||
        (l.notes ?? '').toLowerCase().includes(q),
    );
  }, [logs, debouncedSearch]);

  const pendingPartnersCount = useMemo(
    () => rows.filter((r) => r.pendingPayout > 0).length,
    [rows],
  );
  const completedPartnersCount = useMemo(
    () => rows.filter((r) => r.totalPaidOut > 0).length,
    [rows],
  );

  const handleTabChange = (tab: FGTab) => {
    setCurrentTab(tab);
    setFilterOption('ALL');
    setSearch('');
    setPage(1);
    setLogsPage(1);
  };

  const handleOpenPayout = (row: PartnerSettlementRow) => {
    setPayoutTarget(row);
    setPayoutAmount(row.pendingPayout > 0 ? row.pendingPayout.toFixed(2) : '');
    setPayoutNotes('');
    setPayoutReference('');
    setIsCustomAmount(false);
    setReceipt(null);
  };

  const handleCloseModal = () => {
    setPayoutTarget(null);
    setReceipt(null);
    setPayoutAmount('');
    setPayoutNotes('');
    setPayoutReference('');
    setIsCustomAmount(false);
  };

  const handleProcessPayout = async () => {
    if (!payoutTarget) return;
    const amt = parseFloat(payoutAmount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid payout amount');
      return;
    }
    setIsProcessing(true);
    try {
      await apiClient.post(`/admin/food-groceries/payouts/${payoutTarget.id}`, {
        amount: amt,
        notes: payoutNotes.trim() || undefined,
        reference: payoutReference.trim() || undefined,
      });
      const remainingAfter = Math.max(0, payoutTarget.pendingPayout - amt);
      setReceipt({
        partnerName: payoutTarget.name,
        amountSent: amt,
        remainingAfter,
        reference: payoutReference.trim() || null,
      });
      toast.success(`Settlement of ${fmtEur(amt)} paid to ${payoutTarget.name}`);
      await fetchSettlements();
      if (currentTab === 'payout') await fetchLogs();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to process payout');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExport = useCallback(() => {
    import('@/lib/export-excel').then(({ exportToExcel }) => {
      if (currentTab === 'settlement') {
        const exportRows = filteredRows.map((r) => ({
          partnerName: r.name,
          type: r.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store',
          completedOrders: r.completedOrdersCount,
          storeSubtotal: r.storeSubtotalEarnings,
          platformVat: r.platformVatCollected,
          driverDeliveryFees: r.deliveryFeesTotal,
          totalPaidOut: r.totalPaidOut,
          remainingBalance: r.pendingPayout,
          lastPaidDate: r.lastPayoutDate ? new Date(r.lastPayoutDate).toLocaleDateString() : 'Never',
        }));
        exportToExcel(
          exportRows,
          [
            { key: 'partnerName', label: 'Partner Name' },
            { key: 'type', label: 'Type' },
            { key: 'completedOrders', label: 'Completed Orders' },
            { key: 'storeSubtotal', label: 'Total Earned (Items Subtotal)' },
            { key: 'platformVat', label: 'Platform VAT (10%)' },
            { key: 'driverDeliveryFees', label: 'Driver Delivery Fees' },
            { key: 'totalPaidOut', label: 'Total Paid Out' },
            { key: 'remainingBalance', label: 'Remaining Balance' },
            { key: 'lastPaidDate', label: 'Last Paid Date' },
          ],
          'food-grocery-settlements',
        );
      } else {
        const exportRows = filteredLogs.map((l) => ({
          id: l.id,
          partner: l.businessName,
          type: l.businessType === 'GROCERY_STORE' ? 'Grocery Store' : 'Restaurant',
          amount: l.amount,
          reference: l.reference || '—',
          notes: l.notes || '—',
          status: l.status,
          date: new Date(l.createdAt).toLocaleString(),
        }));
        exportToExcel(
          exportRows,
          [
            { key: 'id', label: 'ID' },
            { key: 'partner', label: 'Partner' },
            { key: 'type', label: 'Type' },
            { key: 'amount', label: 'Amount' },
            { key: 'reference', label: 'Reference' },
            { key: 'notes', label: 'Notes' },
            { key: 'status', label: 'Status' },
            { key: 'date', label: 'Date' },
          ],
          'food-grocery-payouts',
        );
      }
    });
  }, [currentTab, filteredRows, filteredLogs]);

  const columns: ColumnDef<PartnerSettlementRow>[] = [
    {
      key: 'name',
      title: 'Company Name',
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-white">{row.name}</span>
          {row.businessType === 'RESTAURANT' ? (
            <span className="mt-1 inline-flex w-fit items-center rounded border border-[#FACC15]/20 bg-[#FACC15]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#FACC15]">
              Restaurant · {row.completedOrdersCount} orders
            </span>
          ) : (
            <span className="mt-1 inline-flex w-fit items-center rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400">
              Grocery Store · {row.completedOrdersCount} orders
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'storeSubtotalEarnings',
      title: 'Total Earned',
      render: (row) => (
        <span className="text-sm text-white">{fmtEur(row.storeSubtotalEarnings)}</span>
      ),
    },
    {
      key: 'platformVatCollected',
      title: 'Platform VAT (10%)',
      render: (row) => (
        <span className="text-sm text-purple-300">{fmtEur(row.platformVatCollected)}</span>
      ),
    },
    {
      key: 'deliveryFeesTotal',
      title: 'Driver Delivery Fees',
      render: (row) => (
        <span className="text-sm text-[#9CA3AF]">{fmtEur(row.deliveryFeesTotal)}</span>
      ),
    },
    {
      key: 'totalPaidOut',
      title: 'Total Paid Out',
      render: (row) => <span className="text-sm text-white">{fmtEur(row.totalPaidOut)}</span>,
    },
    {
      key: 'pendingPayout',
      title: 'Remaining Balance',
      render: (row) => (
        <span className="text-sm font-medium text-[#FACC15]">{fmtEur(row.pendingPayout)}</span>
      ),
    },
    {
      key: 'lastPayoutDate',
      title: 'Last Paid Date',
      render: (row) => (
        <span className="text-sm text-[#9CA3AF]">
          {row.lastPayoutDate ? new Date(row.lastPayoutDate).toLocaleDateString() : 'Never'}
        </span>
      ),
    },
    {
      key: 'action',
      title: 'Action',
      className: 'text-center',
      render: (row) => {
        const canPay = Boolean(row.supplierId) && row.pendingPayout > 0;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenPayout(row);
            }}
            disabled={!canPay}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              canPay
                ? 'bg-[#FACC15] text-black hover:bg-[#E5B800]'
                : 'cursor-not-allowed bg-[#2A2A2A] text-[#6B7280]'
            }`}
          >
            Pay Settlement
          </button>
        );
      },
    },
  ];

  const logColumns: ColumnDef<PartnerPayoutLog>[] = [
    {
      key: 'createdAt',
      title: 'Date',
      render: (row) => <span className="text-xs text-[#9CA3AF]">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'businessName',
      title: 'Partner',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-white">{row.businessName}</p>
          <p className="text-xs text-[#6B7280]">
            {row.businessType === 'GROCERY_STORE' ? 'Grocery Store' : 'Restaurant'}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      title: 'Amount Paid',
      render: (row) => (
        <span className="text-sm font-semibold text-emerald-400">{fmtEur(row.amount)}</span>
      ),
    },
    {
      key: 'reference',
      title: 'Reference',
      render: (row) => <span className="text-xs text-[#9CA3AF]">{row.reference || '—'}</span>,
    },
    {
      key: 'notes',
      title: 'Notes',
      render: (row) => <span className="text-xs text-[#9CA3AF]">{row.notes || '—'}</span>,
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => (
        <Badge
          variant="outline"
          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
        >
          {row.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{pageTitle}</h1>
          <p className="mt-1 text-sm text-[#6B7280]">{pageSubtitle}</p>
        </div>
      </div>

      {/* KPI Cards (matching Cab & Rentals PaymentKpiCards style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Store Share (Items Subtotal)"
          value={loading ? '—' : fmtCompact(summary.totalStoreSubtotal)}
          icon={DollarSign}
          prefix="€"
          isLoading={loading}
        />

        {loading ? (
          <KpiCard label="Pending Payouts" value="—" icon={Clock} prefix="€" isLoading />
        ) : (
          <div className="relative overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#141414] p-3">
            <div className="absolute left-0 right-0 top-0 h-[2px] bg-[#FACC15]" />
            <div className="mb-2 flex items-center justify-between">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1A1A1A]">
                <Clock className="h-4 w-4 text-[#FACC15]" />
              </div>
              {pendingPartnersCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs font-medium text-yellow-400">
                  {pendingPartnersCount} partner{pendingPartnersCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xl font-bold text-white">
              €{fmtCompact(summary.totalPendingPayout)}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">Pending Payouts</p>
          </div>
        )}

        {loading ? (
          <KpiCard label="Completed Payouts" value="—" icon={CheckCircle} prefix="€" isLoading />
        ) : (
          <div className="relative overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#141414] p-3">
            <div className="absolute left-0 right-0 top-0 h-[2px] bg-green-500" />
            <div className="mb-2 flex items-center justify-between">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1A1A1A]">
                <CheckCircle className="h-4 w-4 text-green-500" />
              </div>
              {completedPartnersCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-400">
                  {completedPartnersCount} partner{completedPartnersCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xl font-bold text-white">
              €{fmtCompact(summary.totalPaidOut)}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">Completed Payouts</p>
          </div>
        )}

        {loading ? (
          <KpiCard label="Platform VAT (10% Admin)" value="—" icon={Receipt} prefix="€" isLoading />
        ) : (
          <div className="relative overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#141414] p-3">
            <div className="absolute left-0 right-0 top-0 h-[2px] bg-purple-500" />
            <div className="mb-2 flex items-center justify-between">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1A1A1A]">
                <Receipt className="h-4 w-4 text-purple-400" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2 py-0.5 text-xs font-medium text-purple-300">
                Driver Fees: €{fmtCompact(summary.totalDeliveryFees)}
              </span>
            </div>
            <p className="mt-1 text-xl font-bold text-white">
              €{fmtCompact(summary.totalPlatformVat)}
            </p>
            <p className="mt-0.5 text-xs text-[#6B7280]">Platform VAT (10% Admin)</p>
          </div>
        )}
      </div>

      {/* Tabs + Search + Filter + Export (matching PaymentTabs style) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg border border-[#2A2A2A] bg-[#141414] p-1">
          <button
            type="button"
            onClick={() => handleTabChange('settlement')}
            className={cn(
              'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              currentTab === 'settlement'
                ? 'bg-[#FACC15] text-black'
                : 'text-[#6B7280] hover:text-[#9CA3AF]',
            )}
          >
            Process Settlements
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('payout')}
            className={cn(
              'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              currentTab === 'payout'
                ? 'bg-[#FACC15] text-black'
                : 'text-[#6B7280] hover:text-[#9CA3AF]',
            )}
          >
            Partner Payouts
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search partners..."
              className="h-9 w-64 rounded-md border border-[#2A2A2A] bg-[#141414] pl-9 pr-3 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FACC15] focus:outline-none focus:ring-1 focus:ring-[#FACC15]/20"
            />
          </div>

          {currentTab === 'settlement' && (
            <select
              value={filterOption}
              onChange={(e) => {
                setFilterOption(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-[#2A2A2A] bg-[#141414] px-3 text-sm text-[#9CA3AF] focus:border-[#FACC15] focus:outline-none"
            >
              <option value="ALL">All Settlements</option>
              {!scopedType && <option value="RESTAURANT">Restaurants Only</option>}
              {!scopedType && <option value="GROCERY_STORE">Grocery Stores Only</option>}
              <option value="PENDING">Pending Payout</option>
              <option value="COMPLETED">Payment Completed</option>
            </select>
          )}

          <button
            type="button"
            onClick={handleExport}
            className="flex h-9 items-center gap-1.5 rounded-md border border-[#2A2A2A] bg-[#0A0A0A] px-3 text-sm text-[#9CA3AF] transition-colors hover:bg-[#1A1A1A] hover:text-white"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      {currentTab === 'settlement' ? (
        <ServerSideTable
          columns={columns}
          data={pagedRows}
          isLoading={loading}
          page={page}
          limit={limit}
          total={filteredRows.length}
          onPageChange={setPage}
          onLimitChange={setLimit}
          rowKey="id"
          emptyText="No Food & Grocery partners found"
        />
      ) : (
        <ServerSideTable
          columns={logColumns}
          data={filteredLogs}
          isLoading={logsLoading}
          page={logsPage}
          limit={logsLimit}
          total={logsTotal}
          onPageChange={setLogsPage}
          onLimitChange={setLogsLimit}
          rowKey="id"
          emptyText="No partner payout records yet"
        />
      )}

      {/* Pay Settlement Modal (matching ProcessPayoutsModal style) */}
      {payoutTarget && (
        <Dialog open={!!payoutTarget} onOpenChange={(open) => !open && handleCloseModal()}>
          <DialogContent className="border-[#2A2A2A] bg-[#0A0A0A] text-white sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {receipt ? 'Settlement Receipt' : 'Process Partner Settlement'}
              </DialogTitle>
            </DialogHeader>

            {receipt ? (
              <div className="flex flex-col items-center justify-center space-y-4 py-4">
                <CheckCircle2 className="mb-2 h-16 w-16 text-green-500" />
                <p className="text-center text-xl font-bold text-white">Payout Settled</p>
                <div className="w-full space-y-2 rounded-lg border border-[#2A2A2A] bg-[#141414] p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Partner</span>
                    <span className="font-medium text-white">{receipt.partnerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Amount Paid</span>
                    <span className="font-semibold text-green-400">{fmtEur(receipt.amountSent)}</span>
                  </div>
                  {receipt.reference && (
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">Reference</span>
                      <span className="text-white">{receipt.reference}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#2A2A2A] pt-2">
                    <span className="text-[#9CA3AF]">Remaining balance</span>
                    <span className="font-bold text-[#FACC15]">
                      {fmtEur(receipt.remainingAfter)}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={handleCloseModal}
                  className="mt-4 w-full bg-[#374151] text-white hover:bg-[#4B5563]"
                >
                  Close
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-4 py-2">
                  <div className="space-y-1 rounded-md border border-[#2A2A2A] bg-[#1A1A1A] p-3">
                    <span className="text-sm font-semibold text-white">{payoutTarget.name}</span>
                    <div className="flex justify-between text-xs text-[#9CA3AF]">
                      <span>
                        {payoutTarget.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store'}
                      </span>
                      <span>{payoutTarget.phone || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-md border border-[#2A2A2A] bg-[#141414] p-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">Split Policy</span>
                      <span className="font-medium text-emerald-400">100% Items Subtotal</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">Total Earned (Items Subtotal)</span>
                      <span className="text-white">{fmtEur(payoutTarget.storeSubtotalEarnings)}</span>
                    </div>
                    <div className="flex justify-between text-[#9CA3AF]">
                      <span>Platform VAT Kept by Admin (10%)</span>
                      <span className="text-purple-300">{fmtEur(payoutTarget.platformVatCollected)}</span>
                    </div>
                    <div className="flex justify-between text-[#9CA3AF]">
                      <span>Driver Delivery Fees (Excluded)</span>
                      <span className="text-white">{fmtEur(payoutTarget.deliveryFeesTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9CA3AF]">Total Paid Out</span>
                      <span className="text-white">- {fmtEur(payoutTarget.totalPaidOut)}</span>
                    </div>
                    <div className="flex justify-between text-[#9CA3AF]">
                      <span>Last Paid Date</span>
                      <span className="text-white">
                        {payoutTarget.lastPayoutDate
                          ? new Date(payoutTarget.lastPayoutDate).toLocaleDateString()
                          : 'Never'}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#2A2A2A] pt-2 font-semibold">
                      <span className="text-white">Remaining balance</span>
                      <span className="text-[#FACC15]">{fmtEur(payoutTarget.pendingPayout)}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-[#9CA3AF]">Payout Amount (€)</label>
                      {isCustomAmount && payoutTarget.pendingPayout > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomAmount(false);
                            setPayoutAmount(payoutTarget.pendingPayout.toFixed(2));
                          }}
                          className="text-xs text-[#FACC15] hover:underline"
                        >
                          Use full balance (€{payoutTarget.pendingPayout.toFixed(2)})
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={payoutAmount}
                      onChange={(e) => {
                        setIsCustomAmount(true);
                        setPayoutAmount(e.target.value);
                      }}
                      className="h-10 w-full rounded-md border border-[#2A2A2A] bg-[#141414] px-3 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-[#9CA3AF]">Transfer Reference</label>
                      <input
                        type="text"
                        placeholder="SEPA-2026-001"
                        value={payoutReference}
                        onChange={(e) => setPayoutReference(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-[#2A2A2A] bg-[#141414] px-3 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FACC15] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#9CA3AF]">Notes (Optional)</label>
                      <input
                        type="text"
                        placeholder="Weekly settlement..."
                        value={payoutNotes}
                        onChange={(e) => setPayoutNotes(e.target.value)}
                        className="mt-1 h-9 w-full rounded-md border border-[#2A2A2A] bg-[#141414] px-3 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FACC15] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseModal}
                    className="border-[#2A2A2A] bg-[#141414] text-white hover:bg-[#1E1E1E]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleProcessPayout}
                    disabled={isProcessing || !payoutAmount || Number(payoutAmount) <= 0}
                    className="bg-[#FACC15] font-semibold text-black hover:bg-[#E5B800]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      `Pay €${(parseFloat(payoutAmount) || 0).toFixed(2)}`
                    )}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
