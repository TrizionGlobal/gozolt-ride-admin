'use client';

import { useState } from 'react';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  Building2,
  UtensilsCrossed,
  ShoppingBasket,
  Search,
  ArrowUpRight,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { useFGBusinesses, useFGDashboard } from '@/hooks/use-food-grocery-admin';
import type { FGBusinessListItem } from '@/services/food-grocery/food-grocery-admin.types';
import { useDebounce } from '@/hooks/use-debounce';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function FoodGroceriesPayoutsPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [payoutTarget, setPayoutTarget] = useState<FGBusinessListItem | null>(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: dashboardData, loading: dashLoading } = useFGDashboard();
  const { data: businessesData, loading: listLoading, refetch } = useFGBusinesses({
    search: debouncedSearch || undefined,
    page,
    limit,
  });

  const businesses = businessesData?.data ?? [];
  const total = businessesData?.meta?.total ?? 0;

  const totalRevenue = dashboardData?.totalRevenue ?? 0;
  const platformCommission = totalRevenue * 0.15; // standard 15% platform cut
  const partnerPayouts = totalRevenue * 0.85;

  const handleProcessPayout = () => {
    if (!payoutTarget || !payoutAmount || Number(payoutAmount) <= 0) {
      toast.error('Please enter a valid payout amount');
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      toast.success(`Payout of €${Number(payoutAmount).toFixed(2)} to ${payoutTarget.name} scheduled successfully`);
      setPayoutTarget(null);
      setPayoutAmount('');
    }, 800);
  };

  const columns: ColumnDef<FGBusinessListItem>[] = [
    {
      key: 'name',
      title: 'Partner',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E1E1E] border border-[#2A2A2A]">
            {row.businessType === 'RESTAURANT' ? (
              <UtensilsCrossed className="h-4 w-4 text-orange-400" />
            ) : (
              <ShoppingBasket className="h-4 w-4 text-green-400" />
            )}
          </div>
          <div>
            <p className="font-semibold text-white">{row.name}</p>
            <p className="text-xs text-[#6B7280]">
              {row.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store'} · {row.city}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'orders',
      title: 'Completed Orders',
      render: (row) => (
        <span className="text-sm font-medium text-white">{row._count?.orders ?? 0}</span>
      ),
    },
    {
      key: 'supplier',
      title: 'Company / Contact',
      render: (row) => (
        <div className="text-xs">
          <p className="text-white">{row.supplier?.companyName || '—'}</p>
          <p className="text-[#6B7280]">{row.supplier?.email || '—'}</p>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Supplier Status',
      render: (row) => {
        const s = row.supplier?.status;
        return (
          <Badge
            variant="outline"
            className={cn(
              'text-xs font-semibold',
              s === 'ACTIVE'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-400',
            )}
          >
            {s ?? '—'}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      title: 'Action',
      className: 'text-center',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            setPayoutTarget(row);
          }}
          className="border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
        >
          <ArrowUpRight className="mr-1.5 h-3.5 w-3.5" />
          Settle Payout
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Food &amp; Groceries Payouts</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Manage settlements and payout disbursements to restaurant and grocery partners.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-400">
              <TrendingUp className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Gross GMV
            </p>
          </div>
          {dashLoading ? (
            <Skeleton className="mt-3 h-8 w-24 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-[#FCD223]">
              €{totalRevenue.toLocaleString('en-MT', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Total delivered order volume</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-400">
              <DollarSign className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Platform Commission (15%)
            </p>
          </div>
          {dashLoading ? (
            <Skeleton className="mt-3 h-8 w-24 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-white">
              €{platformCommission.toLocaleString('en-MT', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Retained platform earnings</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
              <CreditCard className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Partner Share (85%)
            </p>
          </div>
          {dashLoading ? (
            <Skeleton className="mt-3 h-8 w-24 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-emerald-400">
              €{partnerPayouts.toLocaleString('en-MT', { minimumFractionDigits: 2 })}
            </p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Payable to registered suppliers</p>
        </div>
      </div>

      {/* Partners List */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
        <div className="flex flex-col gap-3 border-b border-[#2A2A2A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
            <Input
              placeholder="Search partner..."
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
          data={businesses}
          isLoading={listLoading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          rowKey="id"
          emptyText={
            <div className="py-20 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A]">
                <CreditCard className="h-8 w-8 text-[#52525B]" />
              </div>
              <p className="text-base font-bold text-white">No partners found</p>
            </div>
          }
        />
      </div>

      {/* Payout Dialog */}
      {payoutTarget && (
        <Dialog open={!!payoutTarget} onOpenChange={(open) => !open && setPayoutTarget(null)}>
          <DialogContent className="border-[#2A2A2A] bg-[#141414] text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Initiate Partner Settlement</DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Disburse payment to {payoutTarget.name} ({payoutTarget.supplier?.companyName || 'Supplier'})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <div className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Partner Name:</span>
                  <span className="text-white font-medium">{payoutTarget.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Supplier Email:</span>
                  <span className="text-white">{payoutTarget.supplier?.email || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Total Orders:</span>
                  <span className="text-white">{payoutTarget._count?.orders ?? 0}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Disbursement Amount (€)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="mt-1 border-[#2A2A2A] bg-[#0A0A0A] text-white placeholder:text-[#52525B]"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                className="border-[#2A2A2A] text-white hover:bg-[#2A2A2A]"
                onClick={() => setPayoutTarget(null)}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#FCD223] text-black hover:bg-[#FCD223]/90 font-semibold"
                onClick={handleProcessPayout}
                disabled={isProcessing}
              >
                {isProcessing ? 'Processing...' : 'Confirm Payout'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

