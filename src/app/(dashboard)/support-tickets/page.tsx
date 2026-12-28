'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  MessageSquare,
  RefreshCw,
  Search,
  Ticket,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAdminSocket } from '@/hooks/use-admin-socket';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateTime } from '@/lib/utils';

type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
type TicketServiceType =
  | 'CAB_BOOKING'
  | 'CAR_RENTAL'
  | 'BIKE_RENTAL'
  | 'QUICK_SERVICE'
  | 'AIRPORT_TRANSFER'
  | 'FOOD_GROCERY'
  | 'GENERAL';
type TicketCategory =
  | 'RIDE_ISSUE'
  | 'BOOKING_ISSUE'
  | 'VEHICLE_ISSUE'
  | 'SERVICE_QUALITY'
  | 'ORDER_ISSUE'
  | 'DELIVERY_ISSUE'
  | 'PAYMENT_ISSUE'
  | 'CANCELLATION_REFUND'
  | 'DRIVER_BEHAVIOR'
  | 'SAFETY_CONCERN'
  | 'LOST_ITEM'
  | 'APP_BUG'
  | 'ACCOUNT_ISSUE'
  | 'OTHER';

interface SupportTicketRow {
  id: string;
  subject: string;
  description: string;
  serviceType?: TicketServiceType;
  bookingReference?: string | null;
  category: TicketCategory;
  status: TicketStatus;
  createdAt: string;
  resolvedAt?: string | null;
  user?: {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
  } | null;
  _count?: {
    replies?: number;
  };
}

interface DisputeStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  avgResolutionHours: number;
}

const STATUS_BADGE: Record<TicketStatus, { label: string; className: string }> = {
  OPEN: {
    label: 'Open',
    className: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  RESOLVED: {
    label: 'Resolved',
    className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  CLOSED: {
    label: 'Resolved',
    className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
};

const SERVICE_CATEGORIES_MAP: Record<TicketServiceType, TicketCategory[]> = {
  CAB_BOOKING: [
    'RIDE_ISSUE',
    'DRIVER_BEHAVIOR',
    'LOST_ITEM',
    'SAFETY_CONCERN',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'OTHER',
  ],
  CAR_RENTAL: [
    'BOOKING_ISSUE',
    'VEHICLE_ISSUE',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'SAFETY_CONCERN',
    'LOST_ITEM',
    'OTHER',
  ],
  BIKE_RENTAL: [
    'BOOKING_ISSUE',
    'VEHICLE_ISSUE',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'SAFETY_CONCERN',
    'LOST_ITEM',
    'OTHER',
  ],
  QUICK_SERVICE: [
    'BOOKING_ISSUE',
    'SERVICE_QUALITY',
    'DRIVER_BEHAVIOR',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'SAFETY_CONCERN',
    'OTHER',
  ],
  AIRPORT_TRANSFER: [
    'BOOKING_ISSUE',
    'RIDE_ISSUE',
    'DRIVER_BEHAVIOR',
    'LOST_ITEM',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'SAFETY_CONCERN',
    'OTHER',
  ],
  FOOD_GROCERY: [
    'ORDER_ISSUE',
    'DELIVERY_ISSUE',
    'PAYMENT_ISSUE',
    'CANCELLATION_REFUND',
    'DRIVER_BEHAVIOR',
    'OTHER',
  ],
  GENERAL: [
    'APP_BUG',
    'ACCOUNT_ISSUE',
    'PAYMENT_ISSUE',
    'SAFETY_CONCERN',
    'OTHER',
  ],
};

const SERVICE_LABELS: Record<TicketServiceType, string> = {
  CAB_BOOKING: 'Cab Booking',
  CAR_RENTAL: 'Car Rental',
  BIKE_RENTAL: 'Bike Rental',
  QUICK_SERVICE: 'Quick Services',
  AIRPORT_TRANSFER: 'Airport Transfer',
  FOOD_GROCERY: 'Food & Groceries',
  GENERAL: 'General',
};

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  RIDE_ISSUE: 'Ride Issue',
  BOOKING_ISSUE: 'Booking Issue',
  VEHICLE_ISSUE: 'Vehicle Issue',
  SERVICE_QUALITY: 'Service Quality',
  ORDER_ISSUE: 'Order Issue',
  DELIVERY_ISSUE: 'Delivery Issue',
  PAYMENT_ISSUE: 'Payment Issue',
  CANCELLATION_REFUND: 'Cancellation & Refund',
  DRIVER_BEHAVIOR: 'Driver / Partner Behavior',
  SAFETY_CONCERN: 'Safety Concern',
  LOST_ITEM: 'Lost Item',
  APP_BUG: 'App Bug',
  ACCOUNT_ISSUE: 'Account Issue',
  OTHER: 'Other',
};

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [stats, setStats] = useState<DisputeStats>({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    avgResolutionHours: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [serviceFilter, setServiceFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const PAGE_LIMIT = 20;
  const { socket } = useAdminSocket();

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) return;
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(trimmed);
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery, debouncedSearch]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        apiClient.get('/admin/disputes/stats'),
        apiClient.get('/admin/disputes', {
          params: {
            page,
            limit: PAGE_LIMIT,
            sortBy: 'createdAt',
            order: 'desc',
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
            ...(serviceFilter !== 'ALL' ? { serviceType: serviceFilter } : {}),
            ...(categoryFilter !== 'ALL' ? { category: categoryFilter } : {}),
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
          },
        }),
      ]);

      if (statsRes?.data) {
        setStats({
          total: Number(statsRes.data.total ?? 0),
          open: Number(statsRes.data.open ?? 0),
          inProgress: Number(statsRes.data.inProgress ?? 0),
          resolved: Number(statsRes.data.resolved ?? 0),
          closed: Number(statsRes.data.closed ?? 0),
          avgResolutionHours: Number(
            statsRes.data.avgResolutionHours ??
              statsRes.data.avgResolutionTimeHours ??
              0,
          ),
        });
      }

      const payload = listRes?.data;
      const rows = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      setTickets(rows);
      const total = Number(payload?.meta?.total ?? rows.length ?? 0);
      setTotalRecords(total);
      setTotalPages(
        Math.max(1, Number(payload?.meta?.totalPages ?? Math.ceil(total / PAGE_LIMIT))),
      );
    } catch (err) {
      console.warn('Failed to load support tickets:', err);
      setTickets([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, serviceFilter, categoryFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const onTicketEvent = () => {
      loadData();
    };
    socket.on('support:ticket:reply', onTicketEvent);
    socket.on('support:ticket:status', onTicketEvent);
    return () => {
      socket.off('support:ticket:reply', onTicketEvent);
      socket.off('support:ticket:status', onTicketEvent);
    };
  }, [socket, loadData]);

  const startRecord = totalRecords === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endRecord = Math.min(page * PAGE_LIMIT, totalRecords);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Ticket className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Support Tickets</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Review user-raised support tickets, reply to customers, and resolve issues.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          disabled={isLoading}
          className="gap-2 self-start"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Total Tickets
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-amber-400">
            Open
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.open}</p>
        </div>
        <div className="rounded-xl border border-blue-500/20 bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-blue-400">
            In Progress
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.inProgress}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
            Resolved
          </p>
          <p className="mt-1 text-2xl font-bold">{stats.resolved}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject or description..."
              className="pl-9"
            />
          </div>
          <select
            value={serviceFilter}
            onChange={(e) => {
              const nextSvc = e.target.value;
              setPage(1);
              setServiceFilter(nextSvc);
              if (
                nextSvc !== 'ALL' &&
                categoryFilter !== 'ALL' &&
                !SERVICE_CATEGORIES_MAP[nextSvc as TicketServiceType]?.includes(
                  categoryFilter as TicketCategory,
                )
              ) {
                setCategoryFilter('ALL');
              }
            }}
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="ALL">All Services</option>
            {Object.entries(SERVICE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {(serviceFilter !== 'ALL'
              ? SERVICE_CATEGORIES_MAP[serviceFilter as TicketServiceType] ?? []
              : (Object.keys(CATEGORY_LABELS) as TicketCategory[])
            ).map((val) => (
              <option key={val} value={val}>
                {CATEGORY_LABELS[val]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { key: 'ALL', label: 'All' },
            { key: 'OPEN', label: 'Open' },
            { key: 'IN_PROGRESS', label: 'In Progress' },
            { key: 'RESOLVED', label: 'Resolved' },
          ] as const).map((tab) => (
            <Button
              key={tab.key}
              size="sm"
              variant={statusFilter === tab.key ? 'default' : 'outline'}
              onClick={() => {
                setPage(1);
                setStatusFilter(tab.key);
              }}
              className={
                statusFilter === tab.key
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : ''
              }
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex animate-pulse items-center justify-between rounded-lg border border-border/60 p-4"
              >
                <div className="space-y-2">
                  <div className="h-4 w-56 rounded bg-white/10" />
                  <div className="h-3 w-40 rounded bg-white/5" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-6 w-20 rounded-full bg-white/10" />
                  <div className="h-8 w-24 rounded-md bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="mx-auto h-10 w-10 text-muted-foreground/60" />
            <p className="mt-3 text-base font-semibold">No support tickets found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              User-submitted tickets will appear here for review and resolution.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/30 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Replies</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tickets.map((t) => {
                  const st = STATUS_BADGE[t.status] ?? STATUS_BADGE.OPEN;
                  const customerName = t.user
                    ? `${t.user.firstName ?? ''} ${t.user.lastName ?? ''}`.trim() ||
                      'Customer'
                    : 'Customer';
                  return (
                    <tr key={t.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{t.subject}</p>
                        <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                          {t.description}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">
                          {SERVICE_LABELS[t.serviceType ?? 'GENERAL'] ?? 'General'}
                        </Badge>
                        {t.bookingReference && (
                          <p className="mt-1 font-mono text-xs text-primary">
                            {t.bookingReference}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{customerName}</p>
                        {t.user?.phone && (
                          <p className="text-xs text-muted-foreground">{t.user.phone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {CATEGORY_LABELS[t.category] ?? t.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={st.className}>
                          {st.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {t._count?.replies ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDateTime(t.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link href={`/support-tickets/${t.id}`}>
                          <Button size="sm" variant="outline" className="gap-1.5">
                            {t.status === 'RESOLVED' || t.status === 'CLOSED' ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                View
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Manage
                              </>
                            )}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {!isLoading && totalRecords > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-semibold text-foreground">{startRecord}</span>–
            <span className="font-semibold text-foreground">{endRecord}</span> of{' '}
            <span className="font-semibold text-foreground">{totalRecords}</span> tickets
            {' '}• Page <span className="font-semibold text-foreground">{page}</span> of{' '}
            <span className="font-semibold text-foreground">{totalPages}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || isLoading}
              className="gap-1"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
