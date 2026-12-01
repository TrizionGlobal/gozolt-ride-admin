'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBasket,
  ClipboardList,
  TrendingUp,
  Clock,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { useFGDashboard } from '@/hooks/use-food-grocery-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

export default function FoodGroceriesDashboardPage() {
  const { data, loading } = useFGDashboard();

  const stats = [
    {
      label: 'Total Orders',
      value: data?.totalOrders ?? 0,
      description: 'All time food & grocery orders',
      icon: ClipboardList,
      color: 'blue',
    },
    {
      label: 'Pending Orders',
      value: data?.pendingOrders ?? 0,
      description: 'Awaiting partner confirmation',
      icon: Clock,
      color: 'amber',
    },
    {
      label: 'Active Deliveries',
      value: data?.activeOrders ?? 0,
      description: 'Currently being delivered',
      icon: Activity,
      color: 'purple',
    },
    {
      label: 'Partners',
      value: data?.totalPartners ?? 0,
      description: `${data?.totalRestaurants ?? 0} restaurants · ${data?.totalStores ?? 0} stores`,
      icon: CheckCircle2,
      color: 'emerald',
    },
  ];

  const quickLinks = [
    {
      title: 'Restaurants',
      description: 'Manage registered restaurant partners, approve or suspend listings.',
      href: ROUTES.FOOD_GROCERIES_RESTAURANTS,
      icon: UtensilsCrossed,
      color: 'from-orange-500/20 to-orange-600/5',
      border: 'border-orange-500/20',
    },
    {
      title: 'Grocery Stores',
      description: 'View and manage grocery store partners, catalogues and status.',
      href: ROUTES.FOOD_GROCERIES_STORES,
      icon: ShoppingBasket,
      color: 'from-green-500/20 to-green-600/5',
      border: 'border-green-500/20',
    },
    {
      title: 'Order Management',
      description: 'Track all food & grocery orders across all partners in real time.',
      href: ROUTES.FOOD_GROCERIES_ORDERS,
      icon: ClipboardList,
      color: 'from-blue-500/20 to-blue-600/5',
      border: 'border-blue-500/20',
    },
    {
      title: 'Payouts',
      description: 'Review and settle payouts to restaurant and grocery partners.',
      href: ROUTES.FOOD_GROCERIES_PAYOUTS,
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
            src="/food-groceries-icon.png"
            alt="Food and Groceries"
            width={64}
            height={64}
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Food &amp; Groceries Dashboard</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Manage restaurants, grocery partners, menus, products, orders and delivery operations.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const colorMap: Record<string, string> = {
            blue: 'bg-blue-500/10 text-blue-400',
            amber: 'bg-amber-500/10 text-amber-400',
            purple: 'bg-purple-500/10 text-purple-400',
            emerald: 'bg-emerald-500/10 text-emerald-400',
          };
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5 transition-all hover:border-[#FCD223]/30 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3">
                <div className={`rounded-xl p-2.5 ${colorMap[stat.color]}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  {stat.label}
                </p>
              </div>
              {loading ? (
                <Skeleton className="mt-3 h-8 w-16 bg-[#2A2A2A]" />
              ) : (
                <p className="mt-3 text-3xl font-bold text-[#FCD223]">{stat.value}</p>
              )}
              <p className="mt-1 text-xs text-[#9CA3AF]">{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Revenue */}
      <div className="rounded-xl border border-[#2A2A2A] bg-[#141414] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Total Revenue (Delivered Orders)
            </p>
            {loading ? (
              <Skeleton className="mt-2 h-8 w-32 bg-[#2A2A2A]" />
            ) : (
              <p className="mt-2 text-3xl font-bold text-[#FCD223]">
                €{(data?.totalRevenue ?? 0).toLocaleString('en-MT', { minimumFractionDigits: 2 })}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>
        <p className="mt-2 text-xs text-[#6B7280]">
          {loading ? '—' : `${data?.completedToday ?? 0} orders delivered today`}
        </p>
      </div>

      {/* Quick Links */}
      <div>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
          Quick Access
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.title}
                href={link.href}
                className={`group flex flex-col gap-3 rounded-xl border ${link.border} bg-gradient-to-b ${link.color} p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg`}
              >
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
