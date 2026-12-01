'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  UtensilsCrossed,
  ClipboardList,
  Clock,
  TrendingUp,
  Building2,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useFGDashboard, useFGBusinesses } from '@/hooks/use-food-grocery-admin';
import { useSuppliers } from '@/hooks/use-suppliers';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/constants';

export default function RestaurantDashboardPage() {
  const { data: fgStats, loading: fgLoading } = useFGDashboard();
  const { data: supplierData, loading: supLoading } = useSuppliers({
    serviceType: 'RESTAURANT',
    page: 1,
    limit: 100,
  });

  const suppliers = supplierData?.data ?? [];
  const totalRestaurants = suppliers.length;
  const pendingApprovals = suppliers.filter((s) => s.status === 'PENDING_VERIFICATION').length;
  const activeRestaurants = suppliers.filter((s) => s.status === 'ACTIVE').length;

  const quickLinks = [
    {
      title: 'Restaurant Registrations',
      description: 'Review and verify pending restaurant applications, licenses and KYC.',
      href: ROUTES.RESTAURANTS_REGISTRATIONS,
      icon: ShieldCheck,
      color: 'from-orange-500/20 to-orange-600/5',
      border: 'border-orange-500/20',
      badge: pendingApprovals > 0 ? `${pendingApprovals} Pending` : undefined,
    },
    {
      title: 'Menu Management',
      description: 'Oversee dishes, menus, categories and pricing across all restaurants.',
      href: ROUTES.RESTAURANTS_MENUS,
      icon: UtensilsCrossed,
      color: 'from-amber-500/20 to-amber-600/5',
      border: 'border-amber-500/20',
    },
    {
      title: 'Food Orders',
      description: 'Live order tracking, customer deliveries, and order fulfillment status.',
      href: ROUTES.RESTAURANTS_ORDERS,
      icon: ClipboardList,
      color: 'from-blue-500/20 to-blue-600/5',
      border: 'border-blue-500/20',
    },
    {
      title: 'Payouts & Settlements',
      description: 'Disbursements and revenue splits for approved restaurant partners.',
      href: ROUTES.RESTAURANTS_PAYOUTS,
      icon: TrendingUp,
      color: 'from-yellow-500/20 to-yellow-600/5',
      border: 'border-yellow-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#141414]">
          <Image
            src="/restaurant-icon.png"
            alt="Restaurants"
            width={64}
            height={64}
            className="h-full w-full object-cover"
            priority
          />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Restaurant Management</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review restaurant registrations, verify business documents, and oversee food orders.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Total Registrations
          </p>
          {supLoading ? (
            <Skeleton className="mt-3 h-8 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-[#FCD223]">{totalRestaurants}</p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Registered restaurant partners</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Pending Verification
          </p>
          {supLoading ? (
            <Skeleton className="mt-3 h-8 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-amber-400">{pendingApprovals}</p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Awaiting admin approval</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Active Restaurants
          </p>
          {supLoading ? (
            <Skeleton className="mt-3 h-8 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-emerald-400">{activeRestaurants}</p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">Live on customer user app</p>
        </div>

        <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            Active Orders
          </p>
          {fgLoading ? (
            <Skeleton className="mt-3 h-8 w-16 bg-[#2A2A2A]" />
          ) : (
            <p className="mt-3 text-3xl font-bold text-white">{fgStats?.activeOrders ?? 0}</p>
          )}
          <p className="mt-1 text-xs text-[#9CA3AF]">In kitchen &amp; delivery</p>
        </div>
      </div>

      {/* Quick Access */}
      <div>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
          Operations &amp; Workflows
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.title}
                href={link.href}
                className={`group relative flex flex-col gap-3 rounded-xl border ${link.border} bg-gradient-to-b ${link.color} p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg`}
              >
                {link.badge && (
                  <span className="absolute top-4 right-4 rounded-full bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    {link.badge}
                  </span>
                )}
                <div className="flex items-center justify-between">
                  <Icon className="h-6 w-6 text-white/70" />
                  <ArrowRight className="h-4 w-4 text-white/30 transition-transform group-hover:translate-x-1 group-hover:text-white/70" />
                </div>
                <div>
                  <p className="font-semibold text-white">{link.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">{link.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

