'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Search,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Store,
  UtensilsCrossed,
  ShoppingBasket,
  CreditCard,
  User,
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
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { useFGOrders } from '@/hooks/use-food-grocery-admin';
import type { FGOrderListItem, FGOrderStatus } from '@/services/food-grocery/food-grocery-admin.types';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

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

export default function FoodGroceriesOrdersPage() {
  const pathname = usePathname();
  const scopedType: 'RESTAURANT' | 'GROCERY_STORE' | undefined = pathname?.startsWith('/restaurants')
    ? 'RESTAURANT'
    : pathname?.startsWith('/grocery-stores')
      ? 'GROCERY_STORE'
      : undefined;

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<FGOrderListItem | null>(null);

  const { data, loading } = useFGOrders({
    businessType: scopedType,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    page,
    limit,
  });

  const orders = data?.data ?? [];
  const total = data?.meta?.total ?? 0;

  const columns: ColumnDef<FGOrderListItem>[] = [
    {
      key: 'orderId',
      title: 'Order ID',
      render: (row) => (
        <div>
          <span className="font-mono font-medium text-white">
            {row.formattedBookingId || row.id.substring(0, 8)}
          </span>
          <p className="text-xs text-[#6B7280]">
            {new Date(row.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      ),
    },
    {
      key: 'business',
      title: 'Partner / Store',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.business?.businessType === 'RESTAURANT' ? (
            <UtensilsCrossed className="h-4 w-4 text-orange-400" />
          ) : (
            <ShoppingBasket className="h-4 w-4 text-green-400" />
          )}
          <div>
            <p className="font-medium text-white">{row.business?.name ?? '—'}</p>
            <p className="text-xs text-[#6B7280]">
              {row.business?.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      title: 'Customer',
      render: (row) => (
        <div className="text-sm">
          <p className="text-white">
            {row.user ? `${row.user.firstName ?? ''} ${row.user.lastName ?? ''}`.trim() : 'Guest'}
          </p>
          <p className="text-xs text-[#6B7280]">{row.user?.email ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'total',
      title: 'Amount',
      render: (row) => (
        <div>
          <p className="font-semibold text-white">€{Number(row.totalAmount).toFixed(2)}</p>
          <p className="text-xs text-[#6B7280]">Fee: €{Number(row.deliveryFee ?? 0).toFixed(2)}</p>
        </div>
      ),
    },
    {
      key: 'payment',
      title: 'Payment',
      render: (row) => (
        <div className="text-xs">
          <p className="text-white">{row.paymentMethod}</p>
          <Badge
            variant="outline"
            className={cn(
              'mt-0.5 text-[10px]',
              row.paymentStatus === 'PAID' || row.paymentStatus === 'COMPLETED'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-zinc-500/30 bg-zinc-500/10 text-zinc-400',
            )}
          >
            {row.paymentStatus}
          </Badge>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => (
        <Badge
          variant="outline"
          className={cn(
            'text-xs font-semibold',
            ORDER_STATUS_COLORS[row.status] ?? 'border-zinc-500/30 text-zinc-400',
          )}
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'date',
      title: 'Date',
      render: (row) => (
        <span className="text-xs text-[#9CA3AF]">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Action',
      className: 'text-center',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedOrder(row);
          }}
          className="text-[#6B7280] hover:text-white"
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {scopedType === 'RESTAURANT'
              ? 'Restaurant Orders'
              : scopedType === 'GROCERY_STORE'
                ? 'Grocery Store Orders'
                : 'Food & Grocery Orders'}
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            {scopedType === 'RESTAURANT'
              ? 'Monitor and oversee real-time orders across all restaurant partners.'
              : scopedType === 'GROCERY_STORE'
                ? 'Monitor and oversee real-time orders across all grocery store partners.'
                : 'Monitor and oversee real-time orders across all restaurant and grocery store partners.'}
          </p>
        </div>
      </div>

      {/* Filter / Table Container */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
        <div className="flex flex-col gap-3 border-b border-[#2A2A2A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
            <Input
              placeholder="Search by order ID or partner name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="border-[#2A2A2A] bg-[#0A0A0A] pl-9 text-white placeholder:text-[#52525B]"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-48 border-[#2A2A2A] bg-[#0A0A0A] text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-[#2A2A2A] bg-[#141414]">
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="ACCEPTED">Accepted</SelectItem>
              <SelectItem value="PREPARING">Preparing</SelectItem>
              <SelectItem value="READY_FOR_PICKUP">Ready for Pickup</SelectItem>
              <SelectItem value="PICKED_UP">Picked Up</SelectItem>
              <SelectItem value="ON_THE_WAY">On the Way</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <ServerSideTable
          columns={columns}
          data={orders}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          rowKey="id"
          onRowClick={(row) => setSelectedOrder(row)}
          emptyText={
            <div className="py-20 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#1A1A1A]">
                <ClipboardList className="h-8 w-8 text-[#52525B]" />
              </div>
              <p className="text-base font-bold text-white">No orders found</p>
              <p className="mt-1 text-sm text-[#6B7280]">
                Food and grocery customer orders will appear here once placed in the user app.
              </p>
            </div>
          }
        />
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="border-[#2A2A2A] bg-[#141414] text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                Order {selectedOrder.formattedBookingId || selectedOrder.id.substring(0, 8)}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#6B7280]">
                Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Partner:</span>
                  <span className="font-semibold text-white">{selectedOrder.business?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Business Type:</span>
                  <span className="text-[#9CA3AF]">
                    {selectedOrder.business?.businessType === 'RESTAURANT' ? 'Restaurant' : 'Grocery Store'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Status:</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-xs font-semibold',
                      ORDER_STATUS_COLORS[selectedOrder.status] ?? 'border-zinc-500/30 text-zinc-400',
                    )}
                  >
                    {selectedOrder.status}
                  </Badge>
                </div>
              </div>

              <div className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Customer:</span>
                  <span className="text-white">
                    {selectedOrder.user ? `${selectedOrder.user.firstName ?? ''} ${selectedOrder.user.lastName ?? ''}`.trim() : 'Guest'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Customer Email:</span>
                  <span className="text-[#9CA3AF]">{selectedOrder.user?.email ?? '—'}</span>
                </div>
              </div>

              <div className="rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] p-3 space-y-2">
                {selectedOrder.subtotal != null && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Items Subtotal:</span>
                    <span className="text-white">€{Number(selectedOrder.subtotal).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Delivery Fee:</span>
                  <span className="text-white">€{Number(selectedOrder.deliveryFee ?? 0).toFixed(2)}</span>
                </div>
                {Number(selectedOrder.vatAmount ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">VAT:</span>
                    <span className="text-white">€{Number(selectedOrder.vatAmount).toFixed(2)}</span>
                  </div>
                )}
                {Number(selectedOrder.goCoinsDiscount ?? 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#FCD223]">
                      GoCoins Discount{selectedOrder.goCoinsUsed ? ` (${selectedOrder.goCoinsUsed} coins)` : ''}:
                    </span>
                    <span className="text-[#FCD223] font-medium">
                      -€{Number(selectedOrder.goCoinsDiscount).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Total Amount:</span>
                  <span className="text-base font-bold text-[#FCD223]">€{Number(selectedOrder.totalAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Payment Method:</span>
                  <span className="text-white">{selectedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Payment Status:</span>
                  <span className="text-emerald-400 font-medium">{selectedOrder.paymentStatus}</span>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

