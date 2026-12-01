'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Banknote,
  CreditCard,
  Wallet,
  History,
  Search,
  Download,
  AlertTriangle,
  ChevronDown,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { exportToCSV } from '@/lib/export-csv';
import { useDebounce } from '@/hooks/use-debounce';
import { sanitizeSearchQuery } from '@/lib/sanitize';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';

interface SettlementKpis {
  totalOwed: number;
  totalCash: number;
  totalCard: number;
  totalPaid: number;
}

interface IndividualDriverSettlement {
  driverId: string;
  driverCode: string;
  driverName: string;
  vehicleType?: string | null;
  totalCash: number;
  cardMoney: number;
  vatCharges: number;
  cancellationFees: number;
  totalPaidOut: number;
  owedBalance: number;
  lastPaymentDate?: string | null;
  totalRides: number;
}

interface PayoutLogItem {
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

const PERIOD_OPTIONS = [
  'All Time',
  'Today',
  'This Month',
  'Last Month',
  'Last 3 Months',
];

function getDateRange(period: string): { from?: string; to?: string } {
  const now = new Date();
  if (period === 'Today') {
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (period === 'This Month') {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: from.toISOString() };
  }
  if (period === 'Last Month') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (period === 'Last 3 Months') {
    const from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    return { from: from.toISOString() };
  }
  return {};
}

export default function CabDriversSettlementsPage() {
  const [activeTab, setActiveTab] = useState<'settlements' | 'history'>('settlements');
  const [period, setPeriod] = useState('All Time');
  const [kpis, setKpis] = useState<SettlementKpis>({
    totalOwed: 0,
    totalCash: 0,
    totalCard: 0,
    totalPaid: 0,
  });
  const [kpisLoading, setKpisLoading] = useState(true);

  const [rows, setRows] = useState<IndividualDriverSettlement[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [tableLoading, setTableLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Payment Due' | 'Settled'>('All');

  const [logs, setLogs] = useState<PayoutLogItem[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsPage, setLogsPage] = useState(1);
  const [logsLimit, setLogsLimit] = useState(20);

  const [payModal, setPayModal] = useState<IndividualDriverSettlement | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDeductions, setPayDeductions] = useState('0');
  const [payNotes, setPayNotes] = useState('');

  const [debtModal, setDebtModal] = useState<IndividualDriverSettlement | null>(null);
  const [debtAmount, setDebtAmount] = useState('');
  const [debtNotes, setDebtNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadKpis = useCallback(async () => {
    setKpisLoading(true);
    try {
      const range = getDateRange(period);
      const { data } = await apiClient.get<SettlementKpis>(
        '/admin/individual-drivers/settlements/kpis',
        { params: range },
      );
      setKpis(data);
    } catch {
      // keep zero defaults
    } finally {
      setKpisLoading(false);
    }
  }, [period]);

  const loadSettlements = useCallback(async () => {
    setTableLoading(true);
    try {
      const range = getDateRange(period);
      const { data } = await apiClient.get<{
        data: IndividualDriverSettlement[];
        total: number;
      }>('/admin/individual-drivers/settlements/drivers', {
        params: {
          ...range,
          search: debouncedSearch.trim() || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          page,
          limit,
        },
      });
      setRows(data?.data ?? []);
      setTotalRows(data?.total ?? 0);
    } catch {
      setRows([]);
      setTotalRows(0);
    } finally {
      setTableLoading(false);
    }
  }, [period, debouncedSearch, statusFilter, page, limit]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const { data } = await apiClient.get<{ data: PayoutLogItem[]; total: number }>(
        '/admin/individual-drivers/settlements/payout-logs',
        { params: { page: logsPage, limit: logsLimit } },
      );
      setLogs(data?.data ?? []);
      setTotalLogs(data?.total ?? 0);
    } catch {
      setLogs([]);
      setTotalLogs(0);
    } finally {
      setLogsLoading(false);
    }
  }, [logsPage, logsLimit]);

  useEffect(() => {
    loadKpis();
  }, [loadKpis]);

  useEffect(() => {
    if (activeTab === 'settlements') loadSettlements();
  }, [activeTab, loadSettlements]);

  useEffect(() => {
    if (activeTab === 'history') loadLogs();
  }, [activeTab, loadLogs]);

  const refreshAll = () => {
    loadKpis();
    if (activeTab === 'settlements') loadSettlements();
    else loadLogs();
  };

  const handlePaySubmit = async () => {
    if (!payModal) return;
    const amount = Number(payAmount);
    if (!amount || amount <= 0) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post(`/admin/individual-drivers/settlements/pay/${payModal.driverId}`, {
        amount,
        deductions: Number(payDeductions) || 0,
        notes: payNotes.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        message: `Recorded €${amount.toFixed(2)} payout to ${payModal.driverName}.`,
      });
      setPayModal(null);
      refreshAll();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to record driver payout.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDebtSubmit = async () => {
    if (!debtModal) return;
    const amount = Number(debtAmount);
    if (!amount || amount <= 0) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post(
        `/admin/individual-drivers/settlements/settle-debt/${debtModal.driverId}`,
        { amount, notes: debtNotes.trim() || undefined },
      );
      setFeedback({
        type: 'success',
        message: `Settled €${amount.toFixed(2)} debt from ${debtModal.driverName}.`,
      });
      setDebtModal(null);
      refreshAll();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to settle driver debt.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      rows.map((r) => ({
        driverName: r.driverName,
        driverCode: r.driverCode,
        totalCash: r.totalCash.toFixed(2),
        cardMoney: r.cardMoney.toFixed(2),
        cancellationFees: r.cancellationFees.toFixed(2),
        totalPaidOut: r.totalPaidOut.toFixed(2),
        owedBalance: r.owedBalance.toFixed(2),
        lastPayment: formatDate(r.lastPaymentDate),
      })),
      [
        { key: 'driverName', label: 'Driver Name' },
        { key: 'driverCode', label: 'Driver ID' },
        { key: 'totalCash', label: 'Total Cash' },
        { key: 'cardMoney', label: 'Card Money' },
        { key: 'cancellationFees', label: 'Cancellation Fees' },
        { key: 'totalPaidOut', label: 'Total Paid Out' },
        { key: 'owedBalance', label: 'Owed Balance' },
        { key: 'lastPayment', label: 'Last Payment' },
      ],
      'individual-cab-driver-settlements',
    );
  };

  const settlementColumns: ColumnDef<IndividualDriverSettlement>[] = [
    {
      key: 'driverName',
      title: 'Driver Name',
      render: (r) => (
        <div className="whitespace-nowrap">
          <div className="text-xs font-medium text-white">{r.driverName}</div>
          <div className="text-[11px] text-zinc-500">
            {r.driverCode} · {r.totalRides} rides
          </div>
        </div>
      ),
    },
    {
      key: 'totalCash',
      title: 'Total Cash',
      render: (r) => <span className="text-xs text-emerald-400">€{r.totalCash.toFixed(2)}</span>,
    },
    {
      key: 'cardMoney',
      title: 'Card Money',
      render: (r) => <span className="text-xs text-blue-400">€{r.cardMoney.toFixed(2)}</span>,
    },
    {
      key: 'vatCharges',
      title: 'VAT Charges',
      render: (r) => (
        <span className="text-xs text-amber-400">€{(r.vatCharges ?? 0).toFixed(2)}</span>
      ),
    },
    {
      key: 'cancellationFees',
      title: 'Cancellation Fees',
      render: (r) => (
        <span className="text-xs text-zinc-300">€{r.cancellationFees.toFixed(2)}</span>
      ),
    },
    {
      key: 'totalPaidOut',
      title: 'Total Paid Out',
      render: (r) => (
        <span className="text-xs text-[#FACC15]">€{r.totalPaidOut.toFixed(2)}</span>
      ),
    },
    {
      key: 'owedBalance',
      title: 'Owed Balance',
      render: (r) => (
        <span
          className={`text-xs font-semibold ${
            r.owedBalance > 0
              ? 'text-emerald-400'
              : r.owedBalance < 0
                ? 'text-red-400'
                : 'text-zinc-400'
          }`}
        >
          €{r.owedBalance.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'lastPayment',
      title: 'Last Payment',
      render: (r) => (
        <span className="text-xs text-zinc-400 whitespace-nowrap">
          {r.lastPaymentDate ? formatDate(r.lastPaymentDate) : '—'}
        </span>
      ),
    },
    {
      key: 'action',
      title: 'Action',
      className: 'text-center',
      render: (r) => (
        <div className="flex justify-center whitespace-nowrap">
          {r.owedBalance > 0 ? (
            <button
              onClick={() => {
                setPayModal(r);
                setPayAmount(r.owedBalance.toFixed(2));
                setPayDeductions('0');
                setPayNotes('');
              }}
              className="rounded-lg bg-[#FACC15] px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-[#eab308]"
            >
              Pay Driver
            </button>
          ) : r.owedBalance < 0 ? (
            <button
              onClick={() => {
                setDebtModal(r);
                setDebtAmount(Math.abs(r.owedBalance).toFixed(2));
                setDebtNotes('');
              }}
              className="rounded-lg bg-red-600/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-500"
            >
              Settle Debt
            </button>
          ) : (
            <span className="rounded-full border border-[#27272A] bg-[#1E1E1E] px-2.5 py-0.5 text-[11px] text-zinc-400">
              Settled
            </span>
          )}
        </div>
      ),
    },
  ];

  const logColumns: ColumnDef<PayoutLogItem>[] = [
    {
      key: 'date',
      title: 'Date',
      render: (l) => <span className="text-xs text-zinc-300">{formatDate(l.createdAt)}</span>,
    },
    {
      key: 'driver',
      title: 'Driver',
      render: (l) => (
        <div className="whitespace-nowrap">
          <div className="text-xs font-medium text-white">
            {l.driver ? `${l.driver.firstName} ${l.driver.lastName}` : '—'}
          </div>
          <div className="text-[11px] text-zinc-500">{l.driver?.driverId ?? ''}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      title: 'Amount',
      render: (l) => <span className="text-xs text-white">€{Number(l.amount).toFixed(2)}</span>,
    },
    {
      key: 'deductions',
      title: 'Deductions',
      render: (l) => (
        <span className="text-xs text-zinc-400">€{Number(l.deductions ?? 0).toFixed(2)}</span>
      ),
    },
    {
      key: 'notes',
      title: 'Notes',
      render: (l) => <span className="text-xs text-zinc-400">{l.notes || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Driver Settlements</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Manage individual drivers&apos; earnings, view cash &amp; card transactions, VAT/platform charges, and settle payments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={refreshAll}
            className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-600"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#FACC15]" />
            Refresh
          </button>
          <div className="relative">
            <select
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setPage(1);
              }}
              className="appearance-none rounded-lg border border-[#27272A] bg-[#141414] py-2 pl-3 pr-8 text-xs font-medium text-white focus:border-[#FACC15] focus:outline-none"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-zinc-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Owed to Drivers"
          value={kpis.totalOwed.toFixed(2)}
          prefix="€"
          icon={Users}
          isLoading={kpisLoading}
        />
        <KpiCard
          label="Total Cash Collected"
          value={kpis.totalCash.toFixed(2)}
          prefix="€"
          icon={Banknote}
          isLoading={kpisLoading}
        />
        <KpiCard
          label="Total Card Earnings"
          value={kpis.totalCard.toFixed(2)}
          prefix="€"
          icon={CreditCard}
          isLoading={kpisLoading}
        />
        <KpiCard
          label="Total Paid Out"
          value={kpis.totalPaid.toFixed(2)}
          prefix="€"
          icon={Wallet}
          isLoading={kpisLoading}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[#27272A]">
        <button
          onClick={() => setActiveTab('settlements')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
            activeTab === 'settlements'
              ? 'border-[#FACC15] text-[#FACC15]'
              : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Driver Settlements
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
            activeTab === 'history'
              ? 'border-[#FACC15] text-[#FACC15]'
              : 'border-transparent text-zinc-400 hover:text-white'
          }`}
        >
          <History className="h-4 w-4" />
          Payout History
        </button>
      </div>

      {activeTab === 'settlements' ? (
        <div className="rounded-xl border border-[#27272A] bg-[#141414]">
          <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-base font-semibold text-white">Driver Settlements</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(sanitizeSearchQuery(e.target.value));
                    setPage(1);
                  }}
                  placeholder="Search driver name..."
                  className="w-56 rounded-lg border border-[#27272A] bg-[#0F0F0F] py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setPage(1);
                }}
                className="rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-1.5 text-xs text-white focus:border-[#FACC15] focus:outline-none"
              >
                <option value="All">All Status</option>
                <option value="Payment Due">Payment Due</option>
                <option value="Settled">Settled</option>
              </select>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#eab308]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="mx-4 mb-4 flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Tips are collected by the platform and passed through 100% to drivers. Platform/VAT charges are deducted per ride.
            </span>
          </div>

          <ServerSideTable<IndividualDriverSettlement>
            columns={settlementColumns}
            data={rows}
            rowKey="driverId"
            isLoading={tableLoading}
            page={page}
            limit={limit}
            total={totalRows}
            onPageChange={setPage}
            onLimitChange={(l) => {
              setLimit(l);
              setPage(1);
            }}
            emptyText="No driver settlements found."
          />
        </div>
      ) : (
        <div className="rounded-xl border border-[#27272A] bg-[#141414]">
          <div className="p-4">
            <h2 className="text-base font-semibold text-white">Payout History</h2>
          </div>
          <ServerSideTable<PayoutLogItem>
            columns={logColumns}
            data={logs}
            isLoading={logsLoading}
            page={logsPage}
            limit={logsLimit}
            total={totalLogs}
            onPageChange={setLogsPage}
            onLimitChange={(l) => {
              setLogsLimit(l);
              setLogsPage(1);
            }}
            emptyText="No payout logs found."
          />
        </div>
      )}

      {/* Pay Driver Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#141414] p-6 text-white">
            <h3 className="text-lg font-bold">Pay {payModal.driverName}</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Current Owed Balance: €{payModal.owedBalance.toFixed(2)}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Amount (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Deductions (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={payDeductions}
                  onChange={(e) => setPayDeductions(e.target.value)}
                  className="w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Notes</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Optional payout reference"
                  className="w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setPayModal(null)}
                className="rounded-lg border border-[#27272A] bg-[#1E1E1E] px-4 py-2 text-xs font-medium text-zinc-300"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                onClick={handlePaySubmit}
                className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-semibold text-black disabled:opacity-50"
              >
                {submitting ? 'Processing...' : 'Confirm Payout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settle Debt Modal */}
      {debtModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#141414] p-6 text-white">
            <h3 className="text-lg font-bold">Settle Debt — {debtModal.driverName}</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Outstanding Negative Balance: €{debtModal.owedBalance.toFixed(2)}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Amount Received (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={debtAmount}
                  onChange={(e) => setDebtAmount(e.target.value)}
                  className="w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Notes</label>
                <input
                  type="text"
                  value={debtNotes}
                  onChange={(e) => setDebtNotes(e.target.value)}
                  placeholder="Optional reference"
                  className="w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setDebtModal(null)}
                className="rounded-lg border border-[#27272A] bg-[#1E1E1E] px-4 py-2 text-xs font-medium text-zinc-300"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                onClick={handleDebtSubmit}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? 'Processing...' : 'Confirm Settlement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
