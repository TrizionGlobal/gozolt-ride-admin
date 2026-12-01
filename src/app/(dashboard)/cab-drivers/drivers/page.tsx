'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Car,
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
  Fuel,
  Users,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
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

interface OwnedVehicle {
  id: string;
  type: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  vin?: string | null;
  fuelType?: string | null;
  seats?: number | null;
  insurancePolicyNumber?: string | null;
  status: string;
  photoUrls?: string[];
  documents?: DriverDocument[];
}

interface EmergencyContact {
  name?: string;
  phone?: string;
}

interface IndividualDriver {
  id: string;
  driverId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: string;
  driverType: string;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  countryOfResidence?: string | null;
  nationalId?: string | null;
  homeAddress?: string | null;
  emergencyContacts?: EmergencyContact[] | null;
  selectedServices?: string[];
  licenseNumber?: string | null;
  licenseCategory?: string | null;
  licenseIssueDate?: string | null;
  licenseExpiryDate?: string | null;
  licenseExpiry?: string | null;
  licenseIssuingCountry?: string | null;
  cpcCertificateNumber?: string | null;
  taxiPhvLicenseNumber?: string | null;
  insurancePolicyNumber?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  ownedVehicle?: OwnedVehicle | null;
  documents?: DriverDocument[];
}

type StatusFilter = 'ALL' | 'NEW_DRIVER' | 'ACTIVE' | 'SUSPENDED';

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'NEW_DRIVER', label: 'Pending Approval' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'SUSPENDED', label: 'Suspended' },
];

const STATUS_BADGE: Record<string, string> = {
  NEW_DRIVER: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  ACTIVE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  SUSPENDED: 'bg-red-500/15 text-red-400 border-red-500/30',
  ADMIN_SUSPENDED: 'bg-red-500/15 text-red-400 border-red-500/30',
};

const STATUS_LABEL: Record<string, string> = {
  NEW_DRIVER: 'Pending Approval',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  ADMIN_SUSPENDED: 'Rejected / Suspended',
};

export default function CabDriversManagementPage() {
  const [drivers, setDrivers] = useState<IndividualDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<IndividualDriver | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [rejectModalDriver, setRejectModalDriver] = useState<IndividualDriver | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const debouncedSearch = useDebounce(search, 350);

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        limit,
      };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const { data } = await apiClient.get<
        { items?: IndividualDriver[]; total?: number } | IndividualDriver[]
      >('/admin/individual-drivers', { params });

      if (Array.isArray(data)) {
        setDrivers(data);
        setTotal(data.length);
      } else {
        setDrivers(data?.items ?? []);
        setTotal(data?.total ?? 0);
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Failed to load individual cab drivers. Ensure the backend server is running the latest build.',
      });
      setDrivers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, page, limit]);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const handleApprove = async (driver: IndividualDriver) => {
    setActionLoadingId(driver.id);
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/individual-drivers/${driver.id}/approve`);
      setFeedback({
        type: 'success',
        message: `${driver.firstName} ${driver.lastName} approved and vehicle activated for cab bookings.`,
      });
      if (selectedDriver?.id === driver.id) setSelectedDriver(null);
      await fetchDrivers();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to approve individual driver.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectModalDriver) return;
    const reason = rejectReason.trim() || 'Application rejected by admin';
    setActionLoadingId(rejectModalDriver.id);
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/individual-drivers/${rejectModalDriver.id}/reject`, { reason });
      setFeedback({
        type: 'success',
        message: `${rejectModalDriver.firstName} ${rejectModalDriver.lastName} application rejected.`,
      });
      setRejectModalDriver(null);
      setRejectReason('');
      if (selectedDriver?.id === rejectModalDriver.id) setSelectedDriver(null);
      await fetchDrivers();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to reject individual driver.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleStatus = async (driver: IndividualDriver) => {
    const nextStatus = driver.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setActionLoadingId(driver.id);
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/individual-drivers/${driver.id}/status`, { status: nextStatus });
      setFeedback({
        type: 'success',
        message: `${driver.firstName} ${driver.lastName} marked as ${nextStatus}.`,
      });
      if (selectedDriver?.id === driver.id) setSelectedDriver(null);
      await fetchDrivers();
    } catch {
      setFeedback({ type: 'error', message: 'Failed to update driver status.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const allDocsForDriver = (driver: IndividualDriver): DriverDocument[] => {
    const driverDocs = driver.documents ?? [];
    const vehicleDocs = driver.ownedVehicle?.documents ?? [];
    const seen = new Set<string>();
    const combined: DriverDocument[] = [];
    for (const doc of [...driverDocs, ...vehicleDocs]) {
      if (!seen.has(doc.id)) {
        seen.add(doc.id);
        combined.push(doc);
      }
    }
    return combined;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Drivers Management</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Full details of independent individual cab drivers, their own vehicles, photos, and documents.
          </p>
        </div>
        <button
          onClick={fetchDrivers}
          className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141414] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-600 hover:bg-[#1E1E1E]"
        >
          <RefreshCw className="h-4 w-4 text-[#FACC15]" />
          Refresh
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${feedback.type === 'success'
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

      {/* Filters & Search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${active
                  ? 'bg-[#FACC15] text-black'
                  : 'border border-[#27272A] bg-[#141414] text-zinc-300 hover:bg-[#1E1E1E]'
                  }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(sanitizeSearchQuery(e.target.value));
              setPage(1);
            }}
            placeholder="Search name, ID, phone, license, plate..."
            className="w-full rounded-lg border border-[#27272A] bg-[#141414] py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-[#FACC15] focus:outline-none"
          />
        </div>
      </div>

      {/* Drivers & Vehicles Table */}
      <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#141414]">
        <ServerSideTable<IndividualDriver>
          columns={[
            {
              key: 'driver',
              title: <span className="normal-case">Driver</span>,
              render: (driver) => (
                <div className="whitespace-nowrap">
                  <div className="text-xs font-medium text-white">
                    {driver.firstName} {driver.lastName}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {driver.driverId} · {formatDate(driver.createdAt)}
                  </div>
                </div>
              ),
            },
            {
              key: 'contact',
              title: <span className="normal-case">Contact</span>,
              render: (driver) => (
                <div className="whitespace-nowrap">
                  <div className="text-xs text-zinc-200">{driver.phone}</div>
                  <div className="text-[11px] text-zinc-500">{driver.email}</div>
                </div>
              ),
            },
            {
              key: 'license',
              title: <span className="normal-case">License</span>,
              render: (driver) => {
                const expiry = driver.licenseExpiryDate || driver.licenseExpiry;
                return (
                  <div className="whitespace-nowrap">
                    <div className="text-xs text-zinc-200">{driver.licenseNumber || 'N/A'}</div>
                    <div className="text-[11px] text-zinc-500">
                      {expiry ? `Exp: ${formatDate(expiry)}` : 'No expiry'}
                    </div>
                  </div>
                );
              },
            },
            {
              key: 'category',
              title: <span className="normal-case">Cab Category</span>,
              render: (driver) => {
                const raw = driver.ownedVehicle?.type;
                const label = raw
                  ? raw
                    .toLowerCase()
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase())
                  : 'N/A';
                return (
                  <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#27272A] bg-[#1E1E1E] px-2 py-0.5 text-[11px] font-medium text-[#FACC15]">
                    {label}
                  </span>
                );
              },
            },
            {
              key: 'vehicle',
              title: <span className="normal-case">Vehicle Details</span>,
              render: (driver) => {
                const vehicle = driver.ownedVehicle;
                const fuelLabel = vehicle?.fuelType
                  ? vehicle.fuelType.charAt(0).toUpperCase() + vehicle.fuelType.slice(1).toLowerCase()
                  : 'N/A';
                return vehicle ? (
                  <div className="whitespace-nowrap">
                    <div className="text-xs font-medium text-zinc-200">
                      {vehicle.make} {vehicle.model} ({vehicle.year})
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {vehicle.plateNumber} · {vehicle.color}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {fuelLabel} · {vehicle.seats ?? 4} Seats
                    </div>
                  </div>
                ) : (
                  <span className="text-[11px] text-zinc-500 whitespace-nowrap">No vehicle attached</span>
                );
              },
            },
            {
              key: 'status',
              title: <span className="normal-case">Status</span>,
              render: (driver) => (
                <span
                  className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[driver.status] ?? 'border-zinc-700 bg-zinc-800 text-zinc-300'
                    }`}
                >
                  {STATUS_LABEL[driver.status] ?? driver.status}
                </span>
              ),
            },
            {
              key: 'actions',
              title: <span className="normal-case">Actions</span>,
              className: 'text-center',
              render: (driver) => {
                const isBusy = actionLoadingId === driver.id;
                return (
                  <div
                    className="flex items-center justify-center gap-1.5 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {driver.status === 'NEW_DRIVER' && (
                      <>
                        <button
                          disabled={isBusy}
                          onClick={() => handleApprove(driver)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          disabled={isBusy}
                          onClick={() => {
                            setRejectModalDriver(driver);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600/80 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
                        >
                          <XCircle className="h-3 w-3" />
                          Reject
                        </button>
                      </>
                    )}
                    {(driver.status === 'ACTIVE' || driver.status === 'SUSPENDED') && (
                      <button
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(driver)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-white transition disabled:opacity-50 ${driver.status === 'ACTIVE'
                          ? 'bg-amber-600/80 hover:bg-amber-500'
                          : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                      >
                        {driver.status === 'ACTIVE' ? (
                          <>
                            <PauseCircle className="h-3 w-3" />
                            Suspend
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3 w-3" />
                            Activate
                          </>
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedDriver(driver)}
                      title="View Full Details"
                      aria-label="View Full Details"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#27272A] bg-[#1E1E1E] text-zinc-200 transition hover:border-zinc-600 hover:text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              },
            },
          ] satisfies ColumnDef<IndividualDriver>[]}
          data={drivers}
          isLoading={loading}
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
          onRowClick={(driver) => setSelectedDriver(driver)}
          emptyText="No individual cab drivers found"
        />
      </div>

      {/* Full Details Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#27272A] bg-[#141414] p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#27272A] pb-4">
              <div className="flex items-center gap-3">
                {selectedDriver.avatarUrl && (
                  <a href={selectedDriver.avatarUrl} target="_blank" rel="noreferrer">
                    <img
                      src={selectedDriver.avatarUrl}
                      alt={`${selectedDriver.firstName} ${selectedDriver.lastName}`}
                      className="h-12 w-12 rounded-full border border-[#27272A] object-cover"
                    />
                  </a>
                )}
                <div>
                  <h2 className="text-xl font-bold">
                    {selectedDriver.firstName} {selectedDriver.lastName}
                  </h2>
                  <p className="text-sm text-zinc-400">
                    {selectedDriver.driverId} · Registered{' '}
                    {formatDate(selectedDriver.createdAt)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-[#1E1E1E] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Driver Details */}
              <div className="rounded-xl border border-[#27272A] bg-[#0F0F0F] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                  <Users className="h-4 w-4" />
                  Personal &amp; Contact Details
                </h3>
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <span className="block text-[11px] text-zinc-500">Phone</span>
                    <span className="font-medium text-zinc-200">{selectedDriver.phone}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Email</span>
                    <span className="block truncate font-medium text-zinc-200">
                      {selectedDriver.email || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Date of Birth</span>
                    <span className="font-medium text-zinc-200">
                      {formatDate(selectedDriver.dateOfBirth)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Nationality / Country</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.nationality || selectedDriver.countryOfResidence || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">National ID / Passport</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.nationalId || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Emergency Contact</span>
                    <span className="font-medium text-zinc-200">
                      {Array.isArray(selectedDriver.emergencyContacts) &&
                        selectedDriver.emergencyContacts.length > 0
                        ? selectedDriver.emergencyContacts
                          .map((c) => [c.name, c.phone].filter(Boolean).join(' · '))
                          .join(', ')
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="block text-[11px] text-zinc-500">Home Address</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.homeAddress || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Driver Type &amp; Status</span>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#1E1E1E] px-2 py-0.5 text-[11px] text-zinc-200">
                        {selectedDriver.driverType}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS_BADGE[selectedDriver.status] ?? 'border-zinc-700 text-zinc-300'
                          }`}
                      >
                        {STATUS_LABEL[selectedDriver.status] ?? selectedDriver.status}
                      </span>
                    </div>
                  </div>
                </div>
                {selectedDriver.rejectionReason && (
                  <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                    Rejection Reason: {selectedDriver.rejectionReason}
                  </div>
                )}
              </div>

              {/* Licence & Certificates */}
              <div className="rounded-xl border border-[#27272A] bg-[#0F0F0F] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                  <ShieldCheck className="h-4 w-4" />
                  Licence &amp; Certificates
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="block text-[11px] text-zinc-500">Licence Number</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.licenseNumber || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Licence Category</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.licenseCategory || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Issue Date</span>
                    <span className="font-medium text-zinc-200">
                      {formatDate(selectedDriver.licenseIssueDate)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Expiry Date</span>
                    <span className="font-medium text-zinc-200">
                      {formatDate(selectedDriver.licenseExpiryDate || selectedDriver.licenseExpiry)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Issuing Country</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.licenseIssuingCountry || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">CPC Certificate #</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.cpcCertificateNumber || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Taxi / PHV Licence #</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.taxiPhvLicenseNumber || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-zinc-500">Insurance Policy #</span>
                    <span className="font-medium text-zinc-200">
                      {selectedDriver.insurancePolicyNumber ||
                        selectedDriver.ownedVehicle?.insurancePolicyNumber ||
                        'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Own Vehicle Details */}
              {selectedDriver.ownedVehicle && (
                <div className="rounded-xl border border-[#27272A] bg-[#0F0F0F] p-4">
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                    <Car className="h-4 w-4" />
                    Own Vehicle Details
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                    <div>
                      <span className="block text-xs text-zinc-500">Cab Category</span>
                      <span className="font-medium text-[#FACC15]">{selectedDriver.ownedVehicle.type}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-zinc-500">Make &amp; Model</span>
                      <span className="font-medium">
                        {selectedDriver.ownedVehicle.make} {selectedDriver.ownedVehicle.model}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-zinc-500">Year &amp; Color</span>
                      <span className="font-medium">
                        {selectedDriver.ownedVehicle.year} · {selectedDriver.ownedVehicle.color}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-zinc-500">Plate Number</span>
                      <span className="font-medium">{selectedDriver.ownedVehicle.plateNumber}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Fuel className="h-3.5 w-3.5 text-zinc-500" />
                      <div>
                        <span className="block text-xs text-zinc-500">Fuel &amp; Seats</span>
                        <span className="font-medium">
                          {selectedDriver.ownedVehicle.fuelType || 'N/A'} ·{' '}
                          {selectedDriver.ownedVehicle.seats ?? 4} seats
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="block text-xs text-zinc-500">Insurance Policy</span>
                      <span className="font-medium">
                        {selectedDriver.ownedVehicle.insurancePolicyNumber || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-zinc-500">Vehicle Status</span>
                      <span className="font-medium">{selectedDriver.ownedVehicle.status}</span>
                    </div>
                  </div>

                  {/* Vehicle Photos */}
                  {selectedDriver.ownedVehicle.photoUrls &&
                    selectedDriver.ownedVehicle.photoUrls.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-zinc-400">Vehicle Photos</p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {selectedDriver.ownedVehicle.photoUrls.map((url, idx) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="group relative overflow-hidden rounded-lg border border-[#27272A] bg-[#1A1A1A]"
                            >
                              <img
                                src={url}
                                alt={`Vehicle photo ${idx + 1}`}
                                className="h-28 w-full object-cover transition group-hover:scale-105"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Documents */}
              <div className="rounded-xl border border-[#27272A] bg-[#0F0F0F] p-4">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                  <FileText className="h-4 w-4" />
                  Uploaded Driver &amp; Vehicle Documents
                </h3>
                {allDocsForDriver(selectedDriver).filter(
                  (doc) => !doc.type.startsWith('VEHICLE_PHOTO_'),
                ).length === 0 ? (
                  <p className="text-sm text-zinc-500">No documents uploaded.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {allDocsForDriver(selectedDriver)
                      .filter((doc) => !doc.type.startsWith('VEHICLE_PHOTO_'))
                      .map((doc) => (
                        <a
                          key={doc.id}
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#141414] px-3 py-2.5 text-sm transition hover:border-zinc-600"
                        >
                          <div className="font-medium text-zinc-200">
                            {doc.type === 'OTHER' && doc.fileName
                              ? doc.fileName
                              : doc.type.replace(/_/g, ' ')}
                          </div>
                          <ExternalLink className="h-4 w-4 text-zinc-400" />
                        </a>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#27272A] pt-4">
              {selectedDriver.status === 'NEW_DRIVER' && (
                <>
                  <button
                    disabled={actionLoadingId === selectedDriver.id}
                    onClick={() => {
                      setRejectModalDriver(selectedDriver);
                      setRejectReason('');
                    }}
                    className="rounded-lg border border-red-500/40 bg-red-600/20 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-600/30 disabled:opacity-50"
                  >
                    Reject Application
                  </button>
                  <button
                    disabled={actionLoadingId === selectedDriver.id}
                    onClick={() => handleApprove(selectedDriver)}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    Approve &amp; Activate
                  </button>
                </>
              )}
              {(selectedDriver.status === 'ACTIVE' || selectedDriver.status === 'SUSPENDED') && (
                <button
                  disabled={actionLoadingId === selectedDriver.id}
                  onClick={() => handleToggleStatus(selectedDriver)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${selectedDriver.status === 'ACTIVE'
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                >
                  {selectedDriver.status === 'ACTIVE' ? 'Suspend Driver' : 'Activate Driver'}
                </button>
              )}
              <button
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg border border-[#27272A] bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#141414] p-6 text-white shadow-2xl">
            <h3 className="text-lg font-bold">
              Reject {rejectModalDriver.firstName} {rejectModalDriver.lastName}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Provide a reason for rejecting this individual cab driver application.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Unclear vehicle registration document"
              className="mt-4 w-full rounded-lg border border-[#27272A] bg-[#0F0F0F] p-3 text-sm text-white placeholder-zinc-500 focus:border-[#FACC15] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={() => setRejectModalDriver(null)}
                className="rounded-lg border border-[#27272A] bg-[#1E1E1E] px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                disabled={actionLoadingId === rejectModalDriver.id}
                onClick={handleRejectSubmit}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
