'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Camera,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Eye,
  UserCheck,
  Car,
  Phone,
  Mail,
  ShieldCheck,
  X,
  Building2,
  User,
  Wifi,
  WifiOff,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDateTime } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { sanitizeSearchQuery } from '@/lib/sanitize';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';
import { useAdminSocket } from '@/hooks/use-admin-socket';

interface VehicleSummary {
  make?: string | null;
  model?: string | null;
  plateNumber?: string | null;
  type?: string | null;
}

interface DriverVerificationItem {
  id: string;
  driverId: string;
  driverCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  driverType: 'SELF_OWNED' | 'FLEET' | string;
  avatarUrl?: string | null;
  selfieUrl: string;
  passed: boolean;
  matchScore?: number | null;
  verifiedAt: string;
  isOnline: boolean;
  driverStatus: string;
  supplierName?: string | null;
  vehicle?: VehicleSummary | null;
  preferredServices?: string[];
  selectedServices?: string[];
  approvedServices?: string[];
  [key: string]: unknown;
}

interface PaginatedVerificationResponse {
  items: DriverVerificationItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:')
  ) {
    return url;
  }
  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:4000'
  ).replace(/\/v1\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function DriverVerificationView({
  serviceCategory = 'CAB',
}: {
  serviceCategory?: 'CAB' | 'FOOD_GROCERY';
}) {
  const isFoodGrocery = serviceCategory === 'FOOD_GROCERY';
  const [items, setItems] = useState<DriverVerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'APPROVED' | 'ALL'>('PENDING');
  const [driverTypeFilter, setDriverTypeFilter] = useState<'ALL' | 'INDIVIDUAL' | 'FLEET'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);

  const [selectedItem, setSelectedItem] = useState<DriverVerificationItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const actionLoading = approvingId !== null || rejectingId !== null;
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const fetchVerifications = useCallback(async () => {
    setLoading(true);
    try {
      const sanitized = sanitizeSearchQuery(debouncedSearch);
      const res = await apiClient.get<PaginatedVerificationResponse>(
        '/admin/driver-verifications',
        {
          params: {
            status: statusFilter,
            driverType: isFoodGrocery ? 'ALL' : driverTypeFilter,
            serviceCategory,
            search: sanitized || undefined,
            page,
            limit,
          },
        },
      );
      setItems(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load driver verifications',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, driverTypeFilter, serviceCategory, isFoodGrocery, debouncedSearch, page, limit]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, driverTypeFilter, debouncedSearch]);

  useEffect(() => {
    fetchVerifications();
  }, [fetchVerifications]);

  const { socket } = useAdminSocket();
  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => {
      fetchVerifications();
    };
    socket.on('driver_selfie:refresh', onRefresh);
    return () => {
      socket.off('driver_selfie:refresh', onRefresh);
    };
  }, [socket, fetchVerifications]);

  const handleApprove = async (item: DriverVerificationItem) => {
    setApprovingId(item.id);
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/driver-verifications/${item.id}/approve`);
      setFeedback({
        type: 'success',
        text: `${item.firstName} ${item.lastName} verified! Driver is now Online and push notification sent.`,
      });
      setSelectedItem(null);
      await fetchVerifications();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to approve driver verification',
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (item: DriverVerificationItem) => {
    setRejectingId(item.id);
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/driver-verifications/${item.id}/reject`, {
        reason: rejectReason.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        text: `Selfie rejected for ${item.firstName} ${item.lastName}. Driver remains offline and was notified to retake.`,
      });
      setRejectReason('');
      setSelectedItem(null);
      await fetchVerifications();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to reject driver verification',
      });
    } finally {
      setRejectingId(null);
    }
  };

  const columns: ColumnDef<DriverVerificationItem>[] = [
    {
      key: 'driver',
      title: <span className="normal-case">Driver</span>,
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[190px]">
          <div className="h-10 w-10 rounded-full overflow-hidden bg-zinc-800 border border-[#27272A] flex items-center justify-center shrink-0">
            {resolveMediaUrl(row.avatarUrl) ? (
              <img
                src={resolveMediaUrl(row.avatarUrl)!}
                alt={`${row.firstName} ${row.lastName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-zinc-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              {row.firstName} {row.lastName}
            </div>
            <div className="text-xs text-zinc-400 whitespace-nowrap">
              {row.driverCode}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'driverType',
      title: (
        <span className="normal-case">
          {isFoodGrocery ? 'Selected Services' : 'Driver Type'}
        </span>
      ),
      render: (row) => {
        if (isFoodGrocery) {
          const services =
            row.preferredServices && row.preferredServices.length > 0
              ? row.preferredServices
              : row.approvedServices && row.approvedServices.length > 0
              ? row.approvedServices
              : row.selectedServices ?? [];
          return (
            <div className="flex flex-wrap gap-1.5 whitespace-nowrap">
              {services.includes('FOOD_DELIVERY') && (
                <span className="inline-flex items-center rounded-full bg-orange-500/15 border border-orange-500/30 px-2.5 py-0.5 text-xs font-medium text-orange-300">
                  Food
                </span>
              )}
              {services.includes('GROCERY_DELIVERY') && (
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  Grocery
                </span>
              )}
              {services.length === 0 && (
                <span className="text-xs text-zinc-500">—</span>
              )}
            </div>
          );
        }
        return (
          <div className="whitespace-nowrap">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${row.driverType === 'SELF_OWNED'
                ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                }`}
            >
              {row.driverType === 'SELF_OWNED' ? (
                <>
                  <User className="h-3 w-3 shrink-0" /> Individual
                </>
              ) : (
                <>
                  <Building2 className="h-3 w-3 shrink-0" /> Fleet
                </>
              )}
            </span>
            {row.supplierName && (
              <div className="mt-1 text-xs text-zinc-400 truncate max-w-[160px]">
                {row.supplierName}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'photos',
      title: <span className="normal-case">Profile vs Selfie</span>,
      render: (row) => {
        const profileImg = resolveMediaUrl(row.avatarUrl);
        const selfieImg = resolveMediaUrl(row.selfieUrl);
        return (
          <button
            type="button"
            onClick={() => {
              setRejectReason('');
              setSelectedItem(row);
            }}
            className="flex items-center gap-2 group whitespace-nowrap"
            title="Click to compare photos side-by-side"
          >
            <div className="h-11 w-11 rounded-lg overflow-hidden border border-[#27272A] bg-zinc-900 flex items-center justify-center shrink-0">
              {profileImg ? (
                <img src={profileImg} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <User className="h-4 w-4 text-zinc-500" />
              )}
            </div>
            <span className="text-xs font-medium text-zinc-500">vs</span>
            <div className="h-11 w-11 rounded-lg overflow-hidden border border-amber-500/50 bg-zinc-900 flex items-center justify-center shrink-0 group-hover:border-amber-400">
              {selfieImg ? (
                <img src={selfieImg} alt="Selfie" className="h-full w-full object-cover" />
              ) : (
                <Camera className="h-4 w-4 text-zinc-500" />
              )}
            </div>
          </button>
        );
      },
    },
    {
      key: 'vehicle',
      title: <span className="normal-case">Vehicle</span>,
      render: (row) =>
        row.vehicle ? (
          <div className="whitespace-nowrap">
            <div className="text-sm font-medium text-zinc-200">
              {row.vehicle.make} {row.vehicle.model}
            </div>
            <div className="text-xs text-zinc-400 font-mono">{row.vehicle.plateNumber}</div>
          </div>
        ) : (
          <span className="text-xs text-zinc-500 whitespace-nowrap">Not assigned</span>
        ),
    },
    {
      key: 'status',
      title: <span className="normal-case">Verification Status</span>,
      render: (row) => (
        <div className="flex flex-col gap-1 whitespace-nowrap">
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${row.passed
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
          >
            {row.passed ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Verified
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Pending Review
              </>
            )}
          </span>
          <span
            className={`inline-flex w-fit items-center gap-1 text-xs ${row.isOnline ? 'text-emerald-400' : 'text-zinc-400'
              }`}
          >
            {row.isOnline ? (
              <>
                <Wifi className="h-3 w-3 shrink-0" /> Online
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 shrink-0" /> Offline
              </>
            )}
          </span>
        </div>
      ),
    },
    {
      key: 'verifiedAt',
      title: <span className="normal-case">Submitted</span>,
      render: (row) => (
        <span className="text-xs text-zinc-400 whitespace-nowrap">
          {formatDateTime(row.verifiedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      title: <span className="normal-case">Actions</span>,
      render: (row) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => {
              setRejectReason('');
              setSelectedItem(row);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 shrink-0" />
            Compare
          </button>
          {!row.passed && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleApprove(row)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {approvingId === row.id ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  Verify &amp; Go Online
                </>
              )}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#072B52] border border-sky-500/30 shrink-0">
            <Camera className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {isFoodGrocery
                ? 'Food & Grocery Driver Verification'
                : "Driver's Verification"}
            </h1>
            <p className="text-sm text-zinc-400">
              {isFoodGrocery
                ? 'Compare registration profile photos with live selfies for Food & Grocery delivery drivers before placing them online.'
                : 'Compare registration profile photos with live selfies for Individual & Fleet cab drivers before placing them online.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchVerifications}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${feedback.type === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#141414] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['PENDING', 'APPROVED', 'ALL'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${statusFilter === tab
                ? 'bg-[#FCD223] text-black'
                : 'bg-zinc-900 text-zinc-400 border border-[#27272A] hover:bg-zinc-800 hover:text-zinc-200'
                }`}
            >
              {tab === 'PENDING' ? 'Pending Review' : tab === 'APPROVED' ? 'Verified' : 'All'}
            </button>
          ))}

          {!isFoodGrocery && (
            <>
              <div className="mx-1 h-5 w-px bg-[#27272A] hidden sm:block" />

              {(['ALL', 'INDIVIDUAL', 'FLEET'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setDriverTypeFilter(type)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${driverTypeFilter === type
                    ? 'bg-sky-600 text-white'
                    : 'bg-zinc-900 text-zinc-400 border border-[#27272A] hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                >
                  {type === 'ALL' ? 'All Cab Drivers' : type === 'INDIVIDUAL' ? 'Individual' : 'Fleet'}
                </button>
              ))}
            </>
          )}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search driver name, ID, phone..."
            className="w-full rounded-lg border border-[#27272A] bg-zinc-900 py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-[#FCD223] focus:outline-none"
          />
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#141414]">
        <ServerSideTable<DriverVerificationItem>
          columns={columns}
          data={items}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
          }}
          emptyText="No driver selfie verifications found for the selected filters."
        />
      </div>

      {/* Side-by-Side Photo Comparison Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl border border-[#27272A] bg-[#141414] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-[#FCD223]" />
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Identity Comparison — {selectedItem.firstName} {selectedItem.lastName}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {selectedItem.driverCode} ·{' '}
                    {selectedItem.driverType === 'SELF_OWNED'
                      ? 'Individual Cab Driver'
                      : `Fleet Driver${selectedItem.supplierName ? ` (${selectedItem.supplierName})` : ''}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Side-by-Side Photos */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-[#27272A] bg-zinc-950/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-200">
                      1. Registration Profile Photo
                    </span>
                    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-400">
                      On File
                    </span>
                  </div>
                  <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#27272A] bg-zinc-900 flex items-center justify-center">
                    {resolveMediaUrl(selectedItem.avatarUrl) ? (
                      <img
                        src={resolveMediaUrl(selectedItem.avatarUrl)!}
                        alt="Registration Profile Photo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-500">
                        <User className="h-12 w-12" />
                        <span className="text-xs">No registration profile photo</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-zinc-950/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-amber-300">
                      2. Live Online Selfie
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-300">
                      {formatDateTime(selectedItem.verifiedAt)}
                    </span>
                  </div>
                  <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#27272A] bg-zinc-900 flex items-center justify-center">
                    {resolveMediaUrl(selectedItem.selfieUrl) ? (
                      <img
                        src={resolveMediaUrl(selectedItem.selfieUrl)!}
                        alt="Online Selfie"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-500">
                        <Camera className="h-12 w-12" />
                        <span className="text-xs">No selfie uploaded</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Driver & Vehicle Metadata */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#27272A] bg-zinc-900/50 p-4 sm:grid-cols-3 text-sm">
                <div className="flex items-center gap-2.5 text-zinc-300">
                  <Phone className="h-4 w-4 text-zinc-400 shrink-0" />
                  <span>{selectedItem.phone}</span>
                </div>
                <div className="flex items-center gap-2.5 text-zinc-300">
                  <Mail className="h-4 w-4 text-zinc-400 shrink-0" />
                  <span className="truncate">{selectedItem.email || '—'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-zinc-300">
                  <Car className="h-4 w-4 text-zinc-400 shrink-0" />
                  <span>
                    {selectedItem.vehicle
                      ? `${selectedItem.vehicle.make} ${selectedItem.vehicle.model} (${selectedItem.vehicle.plateNumber})`
                      : 'No vehicle assigned'}
                  </span>
                </div>
              </div>

              {/* Rejection Reason Input */}
              {!selectedItem.passed && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Rejection Reason (optional — sent to driver if rejected)
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Face does not match profile photo, or selfie is too blurry"
                    className="w-full rounded-lg border border-[#27272A] bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#FCD223] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#27272A] bg-[#141414] px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg border border-[#27272A] px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Close
              </button>
              {!selectedItem.passed && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleReject(selectedItem)}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    {rejectingId === selectedItem.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Rejecting...
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        Reject &amp; Notify Driver
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleApprove(selectedItem)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {approvingId === selectedItem.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Approving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Approve &amp; Put Driver Online
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
