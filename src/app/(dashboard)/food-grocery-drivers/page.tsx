'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Bike,
  Search,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Eye,
  FileText,
  Phone,
  Mail,
  ShieldCheck,
  X,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Calendar,
  User,
  UtensilsCrossed,
  ShoppingBasket,
  Loader2,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDate, formatDateTime } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { sanitizeSearchQuery } from '@/lib/sanitize';
import { ServerSideTable, type ColumnDef } from '@/components/ui/server-side-table';

interface DriverDocument {
  id: string;
  type: string;
  fileName?: string | null;
  fileUrl: string;
  status: string;
  rejectionReason?: string | null;
  createdAt?: string;
}

interface EmergencyContact {
  name?: string;
  phone?: string;
}

interface FoodGroceryDriver {
  id: string;
  driverId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  status: string;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  countryOfResidence?: string | null;
  nationalId?: string | null;
  homeAddress?: string | null;
  emergencyContacts?: EmergencyContact[] | null;
  selectedServices?: string[];
  approvedServices?: string[];
  licenseNumber?: string | null;
  licenseCategory?: string | null;
  licenseIssueDate?: string | null;
  licenseExpiryDate?: string | null;
  licenseIssuingCountry?: string | null;
  deliveryVehicleType?: string | null;
  deliveryVehicleMake?: string | null;
  deliveryVehicleModel?: string | null;
  deliveryVehiclePlate?: string | null;
  documents?: DriverDocument[];
  createdAt: string;
  [key: string]: unknown;
}

const VEHICLE_PHOTO_TYPES = new Set([
  'VEHICLE_PHOTO_FRONT',
  'VEHICLE_PHOTO_BACK',
  'VEHICLE_PHOTO_SIDE',
  'VEHICLE_PHOTO_RIGHT_SIDE',
  'VEHICLE_PHOTO_INTERIOR',
]);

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

export default function FoodGroceryDriversPage() {
  const [drivers, setDrivers] = useState<FoodGroceryDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);

  const [selectedDriver, setSelectedDriver] = useState<FoodGroceryDriver | null>(null);
  const [rejectModalDriver, setRejectModalDriver] = useState<FoodGroceryDriver | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionState, setActionState] = useState<{
    driverId: string;
    action: 'approve' | 'reject' | 'suspend' | 'activate';
  } | null>(null);
  const actionLoading = actionState !== null;
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    try {
      const sanitized = sanitizeSearchQuery(debouncedSearch);
      const res = await apiClient.get<{ items: FoodGroceryDriver[]; total: number }>(
        '/admin/food-grocery-drivers',
        {
          params: {
            status: statusFilter,
            search: sanitized || undefined,
            page,
            limit,
          },
        },
      );
      setDrivers(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load Food & Grocery drivers',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, page, limit]);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const handleApprove = async (driver: FoodGroceryDriver) => {
    setActionState({ driverId: driver.id, action: 'approve' });
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/food-grocery-drivers/${driver.id}/approve`);
      setFeedback({
        type: 'success',
        text: `${driver.firstName} ${driver.lastName} approved! Login credentials sent to ${driver.email || 'driver'}.`,
      });
      setSelectedDriver(null);
      await fetchDrivers();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to approve driver',
      });
    } finally {
      setActionState(null);
    }
  };

  const handleReject = async () => {
    if (!rejectModalDriver) return;
    setActionState({ driverId: rejectModalDriver.id, action: 'reject' });
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/food-grocery-drivers/${rejectModalDriver.id}/reject`, {
        reason: rejectReason.trim() || 'Application rejected by admin',
      });
      setFeedback({
        type: 'success',
        text: `${rejectModalDriver.firstName} ${rejectModalDriver.lastName} rejected and notified via email.`,
      });
      setRejectModalDriver(null);
      setRejectReason('');
      setSelectedDriver(null);
      await fetchDrivers();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to reject driver',
      });
    } finally {
      setActionState(null);
    }
  };

  const handleToggleStatus = async (
    driver: FoodGroceryDriver,
    nextStatus: 'ACTIVE' | 'SUSPENDED',
  ) => {
    setActionState({
      driverId: driver.id,
      action: nextStatus === 'ACTIVE' ? 'activate' : 'suspend',
    });
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/food-grocery-drivers/${driver.id}/status`, {
        status: nextStatus,
      });
      setFeedback({
        type: 'success',
        text: `${driver.firstName} ${driver.lastName} is now ${nextStatus === 'ACTIVE' ? 'Active' : 'Suspended'}.`,
      });
      setSelectedDriver(null);
      await fetchDrivers();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to update driver status',
      });
    } finally {
      setActionState(null);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-400 whitespace-nowrap">
            <CheckCircle2 className="h-3 w-3 shrink-0" /> Active
          </span>
        );
      case 'NEW_DRIVER':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-400 whitespace-nowrap">
            <AlertCircle className="h-3 w-3 shrink-0" /> Pending Approval
          </span>
        );
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[11px] font-medium text-rose-400 whitespace-nowrap">
            <XCircle className="h-3 w-3 shrink-0" /> Rejected / Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300 whitespace-nowrap">
            {status}
          </span>
        );
    }
  };

  const columns: ColumnDef<FoodGroceryDriver>[] = [
    {
      key: 'driver',
      title: <span className="normal-case">Driver</span>,
      render: (driver) => (
        <div className="flex items-center gap-2.5 min-w-[170px]">
          <div className="h-8 w-8 rounded-full overflow-hidden bg-zinc-800 border border-[#27272A] flex items-center justify-center shrink-0">
            {resolveMediaUrl(driver.avatarUrl) ? (
              <img
                src={resolveMediaUrl(driver.avatarUrl)!}
                alt={`${driver.firstName} ${driver.lastName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-4 w-4 text-zinc-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">
              {driver.firstName} {driver.lastName}
            </div>
            <div className="text-[11px] text-zinc-400 whitespace-nowrap">
              {driver.driverId}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'services',
      title: <span className="normal-case">Services</span>,
      render: (driver) => {
        const services = driver.selectedServices || [];
        return (
          <div className="flex flex-wrap gap-1 whitespace-nowrap">
            {services.includes('FOOD_DELIVERY') && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 border border-orange-500/30 px-2 py-0.5 text-[11px] font-medium text-orange-300">
                <UtensilsCrossed className="h-2.5 w-2.5" /> Food
              </span>
            )}
            {services.includes('GROCERY_DELIVERY') && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                <ShoppingBasket className="h-2.5 w-2.5" /> Grocery
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'vehicle',
      title: <span className="normal-case">Delivery Vehicle</span>,
      render: (driver) => (
        <div className="whitespace-nowrap">
          <div className="text-xs font-medium text-zinc-200">
            {driver.deliveryVehicleType || '—'}
            {driver.deliveryVehicleMake || driver.deliveryVehicleModel
              ? ` · ${[driver.deliveryVehicleMake, driver.deliveryVehicleModel].filter(Boolean).join(' ')}`
              : ''}
          </div>
          <div className="text-[11px] text-zinc-400 font-mono">
            {driver.deliveryVehiclePlate || 'No plate'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: <span className="normal-case">Status</span>,
      render: (driver) => statusBadge(driver.status),
    },
    {
      key: 'createdAt',
      title: <span className="normal-case">Registered</span>,
      render: (driver) => (
        <span className="text-[11px] text-zinc-400 whitespace-nowrap">
          {formatDateTime(driver.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      title: <span className="normal-case block text-center">Actions</span>,
      className: 'text-center',
      render: (driver) => {
        const isApproving = actionState?.driverId === driver.id && actionState.action === 'approve';
        const isRejecting = actionState?.driverId === driver.id && actionState.action === 'reject';
        const isSuspending = actionState?.driverId === driver.id && actionState.action === 'suspend';
        const isActivating = actionState?.driverId === driver.id && actionState.action === 'activate';
        return (
          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => setSelectedDriver(driver)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 transition-colors"
            >
              <Eye className="h-3 w-3" />
              View
            </button>
            {driver.status === 'NEW_DRIVER' && (
              <>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleApprove(driver)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {isApproving ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {isApproving ? 'Approving...' : 'Approve'}
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setRejectReason('');
                    setRejectModalDriver(driver);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                >
                  {isRejecting ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  {isRejecting ? 'Rejecting...' : 'Reject'}
                </button>
              </>
            )}
            {driver.status === 'ACTIVE' && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleToggleStatus(driver, 'SUSPENDED')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 disabled:opacity-50"
              >
                {isSuspending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <PauseCircle className="h-3 w-3" />
                )}
                {isSuspending ? 'Suspending...' : 'Suspend'}
              </button>
            )}
            {driver.status === 'SUSPENDED' && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleToggleStatus(driver, 'ACTIVE')}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {isActivating ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <PlayCircle className="h-3 w-3" />
                )}
                {isActivating ? 'Activating...' : 'Activate'}
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const vehiclePhotos = (selectedDriver?.documents || []).filter((d) =>
    VEHICLE_PHOTO_TYPES.has(d.type),
  );
  const driverDocs = (selectedDriver?.documents || []).filter(
    (d) => !VEHICLE_PHOTO_TYPES.has(d.type),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#072B52] border border-sky-500/30 shrink-0">
            <Bike className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Food &amp; Grocery Drivers
            </h1>
            <p className="text-xs text-zinc-400">
              Review Food &amp; Grocery delivery partner registrations, vehicle details, photos,
              and send login credentials on approval.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchDrivers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#141414] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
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

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#141414] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'ALL', label: 'All' },
            { key: 'NEW_DRIVER', label: 'Pending Approval' },
            { key: 'ACTIVE', label: 'Active' },
            { key: 'SUSPENDED', label: 'Rejected / Suspended' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#FCD223] text-black'
                  : 'bg-zinc-900 text-zinc-400 border border-[#27272A] hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, ID, phone, plate..."
            className="w-full rounded-lg border border-[#27272A] bg-zinc-900 py-1.5 pl-8 pr-8 text-xs text-white placeholder-zinc-500 focus:border-[#FCD223] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#141414]">
        <ServerSideTable<FoodGroceryDriver>
          columns={columns}
          data={drivers}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
          }}
          emptyText="No Food & Grocery drivers found."
        />
      </div>

      {/* View Driver & Vehicle Details Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl border border-[#27272A] bg-[#141414] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-[#FCD223]" />
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {selectedDriver.firstName} {selectedDriver.lastName}
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {selectedDriver.driverId} · Registered {formatDateTime(selectedDriver.createdAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Driver Summary */}
              <div className="flex flex-col sm:flex-row gap-5 rounded-xl border border-[#27272A] bg-zinc-900/50 p-4">
                <div className="h-24 w-24 rounded-xl overflow-hidden border border-[#27272A] bg-zinc-800 flex items-center justify-center shrink-0">
                  {resolveMediaUrl(selectedDriver.avatarUrl) ? (
                    <img
                      src={resolveMediaUrl(selectedDriver.avatarUrl)!}
                      alt={selectedDriver.firstName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10 text-zinc-500" />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 text-sm">
                  <div className="flex items-center gap-2 text-zinc-300">
                    <Phone className="h-4 w-4 text-zinc-400" />
                    <span>{selectedDriver.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-300">
                    <Mail className="h-4 w-4 text-zinc-400" />
                    <span>{selectedDriver.email || '—'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-300">
                    <Calendar className="h-4 w-4 text-zinc-400" />
                    <span>
                      DOB:{' '}
                      {selectedDriver.dateOfBirth
                        ? formatDate(selectedDriver.dateOfBirth)
                        : '—'}
                    </span>
                  </div>
                  <div className="text-zinc-300">
                    <span className="text-zinc-400">National ID:</span>{' '}
                    {selectedDriver.nationalId || '—'}
                  </div>
                  <div className="text-zinc-300 sm:col-span-2">
                    <span className="text-zinc-400">Address:</span>{' '}
                    {selectedDriver.homeAddress || '—'}
                  </div>
                  <div className="text-zinc-300 sm:col-span-2">
                    <span className="text-zinc-400">Licence:</span>{' '}
                    {selectedDriver.licenseNumber || '—'}{' '}
                    {selectedDriver.licenseCategory ? `(${selectedDriver.licenseCategory})` : ''}
                  </div>
                </div>
              </div>

              {/* Delivery Vehicle Details */}
              <div className="rounded-xl border border-[#27272A] bg-zinc-900/50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Bike className="h-4 w-4 text-[#FCD223]" />
                  Delivery Vehicle Details
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-zinc-400">Vehicle Type</div>
                    <div className="font-medium text-white">
                      {selectedDriver.deliveryVehicleType || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Make</div>
                    <div className="font-medium text-white">
                      {selectedDriver.deliveryVehicleMake || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Model</div>
                    <div className="font-medium text-white">
                      {selectedDriver.deliveryVehicleModel || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-400">Plate Number</div>
                    <div className="font-medium font-mono text-[#FCD223]">
                      {selectedDriver.deliveryVehiclePlate || '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Vehicle Photos */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Vehicle Photos ({vehiclePhotos.length})
                </h3>
                {vehiclePhotos.length === 0 ? (
                  <p className="text-xs text-zinc-500">No vehicle photos uploaded.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {vehiclePhotos.map((photo) => {
                      const imgUrl = resolveMediaUrl(photo.fileUrl);
                      return (
                        <a
                          key={photo.id}
                          href={imgUrl || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="group rounded-xl border border-[#27272A] bg-zinc-950 overflow-hidden hover:border-[#FCD223]/60 transition-colors"
                        >
                          <div className="aspect-video bg-zinc-900 flex items-center justify-center overflow-hidden">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={photo.type}
                                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <FileText className="h-6 w-6 text-zinc-500" />
                            )}
                          </div>
                          <div className="px-3 py-2 flex items-center justify-between text-xs text-zinc-300">
                            <span>{photo.type.replace(/_/g, ' ')}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Driver Documents */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Driver Documents ({driverDocs.length})
                </h3>
                {driverDocs.length === 0 ? (
                  <p className="text-xs text-zinc-500">No documents uploaded.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {driverDocs.map((doc) => {
                      const docUrl = resolveMediaUrl(doc.fileUrl);
                      return (
                        <a
                          key={doc.id}
                          href={docUrl || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between rounded-xl border border-[#27272A] bg-zinc-900/60 px-4 py-3 text-sm hover:border-[#FCD223]/50 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 text-[#FCD223] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-white truncate">
                                {doc.type.replace(/_/g, ' ')}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {doc.status}
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="h-4 w-4 text-zinc-400 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#27272A] bg-[#141414] px-6 py-4">
              <button
                type="button"
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg border border-[#27272A] px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Close
              </button>
              {selectedDriver.status === 'NEW_DRIVER' && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setRejectReason('');
                      setRejectModalDriver(selectedDriver);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject &amp; Send Email
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleApprove(selectedDriver)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {actionState?.driverId === selectedDriver.id && actionState.action === 'approve' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    {actionState?.driverId === selectedDriver.id && actionState.action === 'approve'
                      ? 'Approving...'
                      : 'Approve & Send Credentials'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalDriver && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#141414] p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">
              Reject {rejectModalDriver.firstName} {rejectModalDriver.lastName}
            </h3>
            <p className="text-xs text-zinc-400">
              An email with this rejection reason will be sent to{' '}
              <span className="text-zinc-200">{rejectModalDriver.email || 'the driver'}</span>.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason (e.g., unclear vehicle photo or expired licence)..."
              className="w-full rounded-lg border border-[#27272A] bg-zinc-900 p-3 text-sm text-white placeholder-zinc-500 focus:border-[#FCD223] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalDriver(null)}
                className="rounded-lg border border-[#27272A] px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleReject}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {actionState?.driverId === rejectModalDriver.id && actionState.action === 'reject' && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {actionState?.driverId === rejectModalDriver.id && actionState.action === 'reject'
                  ? 'Rejecting...'
                  : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
