'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ShoppingBasket,
  ClipboardList,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Clock,
  Store,
  Star,
  MapPin,
} from 'lucide-react';
import { useFGDashboard, useFGOrders, useFGBusinesses } from '@/hooks/use-food-grocery-admin';
import { useSuppliers } from '@/hooks/use-suppliers';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';
import { cn, formatDate } from '@/lib/utils';

const STATUS_BADGE: Record<string, string> = {
  COMPLETED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  CANCELLED: 'border-red-500/30 bg-red-500/10 text-red-400',
  AWAITING_SUPPLIER: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
};

const fmtEur = (n: number) =>
  `€${Number(n || 0).toLocaleString('en-MT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function GroceryStoreDashboardPage() {
  const { data: stats, loading: dashLoading, refetch: refetchDash } = useFGDashboard('GROCERY_STORE');
  const { data: ordersData, loading: ordersLoading, refetch: refetchOrders } = useFGOrders({
    businessType: 'GROCERY_STORE',
    page: 1,
    limit: 6,
  });
  const { data: businessesData, loading: bizLoading, refetch: refetchBiz } = useFGBusinesses({
    type: 'GROCERY_STORE',
    page: 1,
    limit: 5,
  });
  const { data: supplierData, loading: supLoading, refetch: refetchSuppliers } = useSuppliers({
    serviceType: 'GROCERY_STORE',
    page: 1,
    limit: 100,
  });

  const loading = dashLoading || ordersLoading || supLoading || bizLoading;
  const refetch = () => {
    refetchDash();
    refetchOrders();
    refetchBiz();
    refetchSuppliers();
  };

  const suppliers = supplierData?.data ?? [];
  const businesses = businessesData?.data ?? [];
  const totalRegistrations = suppliers.length || stats?.totalStores || 0;
  const pendingApprovals = suppliers.filter((s) => s.status === 'PENDING_VERIFICATION').length;
  const activeStores = suppliers.filter((s) => s.status === 'ACTIVE').length;
  const activeOrders = stats?.activeOrders ?? 0;
  const completedToday = stats?.completedToday ?? 0;
  const totalRevenue = stats?.totalRevenue ?? 0;
  const recentOrders = (ordersData?.data ?? []).map((o) => ({
    id: o.id,
    orderReference: o.formattedBookingId || o.id.substring(0, 8),
    businessName: o.business?.name ?? 'Grocery Store',
    createdAt: o.createdAt,
    status: o.status,
    totalAmount: o.totalAmount,
  }));

  const quickCards = [
    {
      title: 'Store Management',
      href: ROUTES.GROCERY_STORES_REGISTRATIONS,
      icon: ShieldCheck,
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      accent: 'bg-emerald-500',
      cta: 'Manage partners',
    },
    {
      title: 'Catalogue Management',
      href: ROUTES.GROCERY_STORES_CATALOGUE,
      icon: ShoppingBasket,
      iconBg: 'bg-[#FACC15]/10 text-[#FACC15] border-[#FACC15]/20',
      accent: 'bg-[#FACC15]',
      cta: 'Inspect catalogue',
    },
    {
      title: 'Order Management',
      href: ROUTES.GROCERY_STORES_ORDERS,
      icon: ClipboardList,
      iconBg: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
      accent: 'bg-sky-500',
      cta: 'View orders',
    },
    {
      title: 'Payouts & Settlements',
      href: ROUTES.GROCERY_STORES_PAYOUTS,
      icon: TrendingUp,
      iconBg: 'bg-green-500/10 text-green-400 border-green-500/20',
      accent: 'bg-green-500',
      cta: 'Open settlements',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#141414]">
            <Image
              src="/grocery-store-icon.png"
              alt="Grocery Stores"
              width={56}
              height={56}
              className="h-full w-full object-cover"
              priority
            />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white">Grocery Stores Dashboard</h1>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
            </div>
            <p className="mt-1 text-sm text-[#6B7280]">
              Oversee grocery store onboarding, catalogues, live orders, and partner settlements.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={refetch}
          disabled={loading}
          className="self-start border-[#2A2A2A] bg-[#141414] text-white hover:bg-[#1E1E1E] sm:self-auto"
        >
          <RefreshCw className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-[#FACC15]" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Total Registrations
            </p>
            <Store className="h-4 w-4 text-[#FACC15]" />
          </div>
          {loading ? (
            <div className="mt-3 space-y-2">
              <Skeleton className="h-8 w-16 bg-[#2A2A2A]" />
              <Skeleton className="h-3 w-32 bg-[#2A2A2A]" />
            </div>
          ) : (
            <>
              <p className="mt-3 text-3xl font-bold text-[#FACC15]">{totalRegistrations}</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">Registered grocery partners</p>
            </>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-amber-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Pending Verification
            </p>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          {loading ? (
            <div className="mt-3 space-y-2">
              <Skeleton className="h-8 w-16 bg-[#2A2A2A]" />
              <Skeleton className="h-3 w-28 bg-[#2A2A2A]" />
            </div>
          ) : (
            <>
              <p className="mt-3 text-3xl font-bold text-amber-400">{pendingApprovals}</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">Awaiting admin approval</p>
            </>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-emerald-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Active Grocery Stores
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          {loading ? (
            <div className="mt-3 space-y-2">
              <Skeleton className="h-8 w-16 bg-[#2A2A2A]" />
              <Skeleton className="h-3 w-36 bg-[#2A2A2A]" />
            </div>
          ) : (
            <>
              <p className="mt-3 text-3xl font-bold text-emerald-400">{activeStores}</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">Live on customer user app</p>
            </>
          )}
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-sky-500" />
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Active Grocery Orders
            </p>
            <ClipboardList className="h-4 w-4 text-sky-400" />
          </div>
          {loading ? (
            <div className="mt-3 space-y-2">
              <Skeleton className="h-8 w-16 bg-[#2A2A2A]" />
              <Skeleton className="h-3 w-36 bg-[#2A2A2A]" />
            </div>
          ) : (
            <>
              <p className="mt-3 text-3xl font-bold text-white">{activeOrders}</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                {completedToday} completed today · {fmtEur(totalRevenue)} GMV
              </p>
            </>
          )}
        </div>
      </div>

      {/* Compact Quick Links */}
      <div>
        <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Quick Links
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                href={card.href}
                className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#141414] px-3.5 py-3 transition-all hover:border-[#FACC15]/50 hover:bg-[#181818]"
              >
                <div className={cn('absolute left-0 right-0 top-0 h-[2px] opacity-80', card.accent)} />
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                      card.iconBg,
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white transition-colors group-hover:text-[#FACC15]">
                      {card.title}
                    </p>
                    <p className="truncate text-[11px] text-[#6B7280]">{card.cta}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center">
                  <ArrowRight className="h-3.5 w-3.5 text-[#6B7280] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FACC15]" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Lower Grid: Recent Orders + Active Grocery Stores */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Recent Grocery Orders */}
        <div className="lg:col-span-2 rounded-xl border border-[#2A2A2A] bg-[#141414]">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-white">Recent Grocery Orders</h2>
              <p className="text-xs text-[#6B7280]">Latest activity across grocery store partners</p>
            </div>
            <Link
              href={ROUTES.GROCERY_STORES_ORDERS}
              className="text-xs font-semibold text-[#FACC15] hover:underline"
            >
              View all orders →
            </Link>
          </div>

          <div className="divide-y divide-[#2A2A2A]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-28 bg-[#2A2A2A]" />
                    <Skeleton className="h-3 w-40 bg-[#2A2A2A]" />
                  </div>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-5 w-20 rounded-full bg-[#2A2A2A]" />
                    <Skeleton className="h-4 w-14 bg-[#2A2A2A]" />
                  </div>
                </div>
              ))
            ) : recentOrders.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-[#6B7280]">
                No grocery orders recorded yet.
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-[#1A1A1A]/60"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-white">
                      {order.orderReference}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {order.businessName} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[11px] font-semibold',
                        STATUS_BADGE[order.status] ??
                          'border-blue-500/30 bg-blue-500/10 text-blue-300',
                      )}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </Badge>
                    <span className="min-w-[70px] text-right text-sm font-semibold text-white">
                      {fmtEur(Number(order.totalAmount))}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Registered Grocery Stores Snapshot */}
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414]">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-white">Grocery Stores</h2>
              <p className="text-xs text-[#6B7280]">Quick catalogue &amp; status access</p>
            </div>
            <Link
              href={ROUTES.GROCERY_STORES_CATALOGUE}
              className="text-xs font-semibold text-[#FACC15] hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="divide-y divide-[#2A2A2A]">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3.5">
                  <Skeleton className="h-4 w-32 bg-[#2A2A2A]" />
                  <Skeleton className="h-5 w-16 rounded-full bg-[#2A2A2A]" />
                </div>
              ))
            ) : businesses.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-[#6B7280]">
                No grocery stores listed yet.
              </div>
            ) : (
              businesses.map((b) => (
                <Link
                  key={b.id}
                  href={`/grocery-stores/${b.id}`}
                  className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-[#1A1A1A]/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{b.name}</p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {b.city}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        <Star className="h-3 w-3 fill-amber-400" />
                        {b.rating ? Number(b.rating).toFixed(1) : '5.0'}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      'shrink-0 text-[10px] font-semibold',
                      b.isActive
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : 'border-red-500/30 bg-red-500/10 text-red-400',
                    )}
                  >
                    {b.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
