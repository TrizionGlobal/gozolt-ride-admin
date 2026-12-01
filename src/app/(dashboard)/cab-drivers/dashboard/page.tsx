'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Users,
  Clock,
  CheckCircle2,
  PauseCircle,
  MapPin,
  Car,
  Euro,
  RotateCw,
  ArrowRight,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { rideService } from '@/services/admin/ride.service';
import type { RideListItem } from '@/services/admin/ride.types';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/lib/constants';
import { RideStatus } from '@/types';

interface IndividualDriverSummary {
  id: string;
  driverId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  status: string;
  createdAt: string;
  ownedVehicle?: {
    type: string;
    make: string;
    model: string;
    year: number;
    plateNumber: string;
  } | null;
}

const ACTIVE_RIDE_STATUSES = new Set<string>([
  RideStatus.REQUESTED,
  RideStatus.ACCEPTED,
  RideStatus.DRIVER_EN_ROUTE,
  RideStatus.DRIVER_ARRIVED,
  RideStatus.IN_PROGRESS,
]);

export default function CabDriversDashboardPage() {
  const [drivers, setDrivers] = useState<IndividualDriverSummary[]>([]);
  const [totalDriversCount, setTotalDriversCount] = useState(0);
  const [rides, setRides] = useState<RideListItem[]>([]);
  const [totalRidesCount, setTotalRidesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [driversRes, ridesRes] = await Promise.all([
        apiClient
          .get<{ items?: IndividualDriverSummary[]; total?: number } | IndividualDriverSummary[]>(
            '/admin/individual-drivers',
            { params: { page: 1, limit: 100 } },
          )
          .catch(() => ({ data: [] })),
        rideService.listRides({ driverType: 'SELF_OWNED', page: 1, limit: 100 }),
      ]);
      const rawDrivers = driversRes.data;
      const driverList = Array.isArray(rawDrivers) ? rawDrivers : (rawDrivers?.items ?? []);
      setDrivers(driverList);
      setTotalDriversCount(
        Array.isArray(rawDrivers) ? rawDrivers.length : (rawDrivers?.total ?? driverList.length),
      );
      setRides(ridesRes.data ?? []);
      setTotalRidesCount(ridesRes.meta?.total ?? ridesRes.data?.length ?? 0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const pendingDrivers = drivers.filter((d) => d.status === 'NEW_DRIVER').length;
    const activeDrivers = drivers.filter((d) => d.status === 'ACTIVE').length;
    const suspendedDrivers = drivers.filter(
      (d) => d.status === 'SUSPENDED' || d.status === 'ADMIN_SUSPENDED',
    ).length;

    const activeRides = rides.filter((r) => ACTIVE_RIDE_STATUSES.has(r.status)).length;
    const completedRides = rides.filter((r) => r.status === RideStatus.COMPLETED).length;
    const totalRevenue = rides
      .filter((r) => r.status === RideStatus.COMPLETED)
      .reduce((acc, r) => acc + Number(r.actualFare ?? r.estimatedFare ?? 0), 0);

    return {
      totalDrivers: totalDriversCount,
      pendingDrivers,
      activeDrivers,
      suspendedDrivers,
      totalBookings: totalRidesCount,
      activeRides,
      completedRides,
      totalRevenue,
    };
  }, [drivers, rides, totalDriversCount, totalRidesCount]);

  const isCardLoading = loading || refreshing;

  const recentDrivers = drivers.slice(0, 5);
  const recentBookings = rides.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#141414]">
            <Image
              src="/individual-cab-drivers-icon.png"
              alt="Individual Cab Drivers"
              width={64}
              height={64}
              className="h-full w-full object-cover"
              priority
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Individual Cab Drivers Dashboard</h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Manage independent individual cab drivers, their own vehicles, verification and ride bookings.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading || refreshing}
            className="flex items-center gap-2 rounded-lg border border-[#2A2A2A] bg-[#141414] px-3.5 py-2 text-xs font-medium text-white transition-all hover:border-[#444444] hover:bg-[#1A1A1A] active:scale-95 disabled:pointer-events-none disabled:opacity-50"
          >
            <RotateCw className={`h-3.5 w-3.5 text-[#FACC15] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <div className="flex items-center gap-2 rounded-full bg-[#22C55E]/10 px-3 py-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" />
            <span className="text-xs font-medium text-[#22C55E]">Live</span>
          </div>
        </div>
      </div>

      {/* KPI Grid using shared KpiCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Individual Drivers"
          value={String(stats.totalDrivers)}
          icon={Users}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_DRIVERS}
        />
        <KpiCard
          label="Pending Approval"
          value={String(stats.pendingDrivers)}
          icon={Clock}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_DRIVERS}
        />
        <KpiCard
          label="Active Drivers"
          value={String(stats.activeDrivers)}
          icon={CheckCircle2}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_DRIVERS}
        />
        <KpiCard
          label="Suspended Drivers"
          value={String(stats.suspendedDrivers)}
          icon={PauseCircle}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_DRIVERS}
        />
        <KpiCard
          label="Total Bookings"
          value={String(stats.totalBookings)}
          icon={MapPin}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_BOOKINGS}
        />
        <KpiCard
          label="Active Rides"
          value={String(stats.activeRides)}
          icon={Activity}
          isLoading={isCardLoading}
          href={`${ROUTES.CAB_DRIVERS_BOOKINGS}?tab=active`}
        />
        <KpiCard
          label="Completed Rides"
          value={String(stats.completedRides)}
          icon={Car}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_BOOKINGS}
        />
        <KpiCard
          label="Completed Revenue"
          value={stats.totalRevenue.toFixed(2)}
          prefix="€"
          icon={Euro}
          isLoading={isCardLoading}
          href={ROUTES.CAB_DRIVERS_BOOKINGS}
        />
      </div>

      {/* Quick Module Links */}
      {isCardLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-[#27272A] bg-[#141414] p-5">
              <div className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-xl bg-[#2A2A2A]" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-44 bg-[#2A2A2A]" />
                  <Skeleton className="h-4 w-72 bg-[#2A2A2A]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            href={ROUTES.CAB_DRIVERS_DRIVERS}
            className="group flex items-center justify-between rounded-xl border border-[#27272A] bg-gradient-to-br from-[#FACC15]/10 to-[#141414] p-5 transition hover:border-[#FACC15]/40"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FACC15]/15 text-[#FACC15]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">Drivers Management</h2>
                  {stats.pendingDrivers > 0 && (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-300">
                      {stats.pendingDrivers} Pending
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Inspect full driver profiles, own vehicle details, photos, documents &amp; approvals.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-[#FACC15]" />
          </Link>

          <Link
            href={ROUTES.CAB_DRIVERS_BOOKINGS}
            className="group flex items-center justify-between rounded-xl border border-[#27272A] bg-gradient-to-br from-blue-500/10 to-[#141414] p-5 transition hover:border-blue-500/40"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">Booking Management</h2>
                  {stats.activeRides > 0 && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300">
                      {stats.activeRides} Active
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-zinc-400">
                  Monitor live, completed, cancelled and disputed rides for individual cab drivers.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-zinc-500 transition group-hover:translate-x-1 group-hover:text-blue-400" />
          </Link>
        </div>
      )}

      {/* Recent Drivers & Recent Bookings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#141414] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Recent Individual Drivers</h3>
            <Link
              href={ROUTES.CAB_DRIVERS_DRIVERS}
              className="text-xs font-medium text-[#FACC15] hover:underline"
            >
              View all
            </Link>
          </div>
          {isCardLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3.5 py-3"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36 bg-[#2A2A2A]" />
                    <Skeleton className="h-3 w-52 bg-[#2A2A2A]" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full bg-[#2A2A2A]" />
                </div>
              ))}
            </div>
          ) : recentDrivers.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No individual cab drivers registered yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentDrivers.map((d) => (
                <Link
                  key={d.id}
                  href={ROUTES.CAB_DRIVERS_DRIVERS}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3.5 py-2.5 transition hover:border-[#3F3F46]"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {d.firstName} {d.lastName}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {d.ownedVehicle
                        ? `${d.ownedVehicle.type} · ${d.ownedVehicle.make} ${d.ownedVehicle.model} (${d.ownedVehicle.plateNumber})`
                        : d.driverId}{' '}
                      · {formatDate(d.createdAt)}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#27272A] bg-[#1E1E1E] px-2.5 py-0.5 text-xs text-zinc-300">
                    {d.status === 'NEW_DRIVER' ? 'Pending' : d.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#141414] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Recent Driver Bookings</h3>
            <Link
              href={ROUTES.CAB_DRIVERS_BOOKINGS}
              className="text-xs font-medium text-[#FACC15] hover:underline"
            >
              View all
            </Link>
          </div>
          {isCardLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3.5 py-3"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-48 bg-[#2A2A2A]" />
                    <Skeleton className="h-3 w-40 bg-[#2A2A2A]" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full bg-[#2A2A2A]" />
                </div>
              ))}
            </div>
          ) : recentBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No bookings for individual cab drivers yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentBookings.map((r) => (
                <Link
                  key={r.id}
                  href={ROUTES.CAB_DRIVERS_BOOKINGS}
                  className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#0F0F0F] px-3.5 py-2.5 transition hover:border-[#3F3F46]"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-medium text-white">
                      {r.pickupAddress} → {r.dropoffAddress}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {r.driver ? `${r.driver.firstName} ${r.driver.lastName}` : 'Unassigned'} ·{' '}
                      {r.vehicleType} · €{Number(r.actualFare ?? r.estimatedFare ?? 0).toFixed(2)} ·{' '}
                      {formatDate(r.requestedAt)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#27272A] bg-[#1E1E1E] px-2.5 py-0.5 text-xs text-zinc-300">
                    {r.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
