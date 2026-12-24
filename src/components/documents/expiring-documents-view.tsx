'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Bell, AlertTriangle, Clock, Search, RefreshCw, Loader2, CheckCircle2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { documentService } from '@/services/admin/document.service';
import type {
  ExpiringDocumentItem,
  ExpiringModuleFilter,
} from '@/services/admin/document.types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ExpiringDocumentsViewProps {
  module: ExpiringModuleFilter;
  title?: string;
  subtitle?: string;
  showModuleFilter?: boolean;
}

export function ExpiringDocumentsView({
  module,
  title,
  subtitle,
  showModuleFilter = false,
}: ExpiringDocumentsViewProps) {
  const [selectedModule, setSelectedModule] =
    useState<ExpiringModuleFilter>(module);
  const [days, setDays] = useState<number>(30);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<ExpiringDocumentItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    expired: 0,
    expiringIn7Days: 0,
    expiringIn30Days: 0,
  });
  const [loading, setLoading] = useState(true);
  const [remindingId, setRemindingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await documentService.getExpiringDocuments(days, selectedModule);
    setItems(res.items || []);
    setSummary(
      res.summary || {
        total: 0,
        expired: 0,
        expiringIn7Days: 0,
        expiringIn30Days: 0,
      },
    );
    setLoading(false);
  }, [days, selectedModule]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.entityName.toLowerCase().includes(q) ||
        it.entityDisplayId.toLowerCase().includes(q) ||
        it.documentLabel.toLowerCase().includes(q) ||
        (it.vehiclePlate && it.vehiclePlate.toLowerCase().includes(q)) ||
        (it.supplierName && it.supplierName.toLowerCase().includes(q)) ||
        (it.email && it.email.toLowerCase().includes(q)),
    );
  }, [items, search]);

  const handleSendReminder = async (item: ExpiringDocumentItem) => {
    setRemindingId(item.id);
    try {
      await documentService.sendExpiringReminder({
        entityType: item.entityType,
        entityId: item.entityId,
        documentType: item.type,
        expiryDate: item.expiresAt,
        documentId: item.documentId,
      });
      toast.success(`Expiry reminder sent to ${item.entityName}`);
    } catch {
      toast.error('Failed to send reminder');
    } finally {
      setRemindingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {(title || subtitle) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title && <h1 className="text-2xl font-bold text-white">{title}</h1>}
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#6B7280]">{subtitle}</p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="border-[#27272A] bg-[#141416] text-zinc-200 hover:bg-[#1E1E22]"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#27272A] bg-[#111111] p-4">
          <p className="text-xs font-medium text-[#71717A]">Total Flagged</p>
          <p className="mt-1 text-2xl font-bold text-white">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-xs font-medium text-red-400">Already Expired</p>
          <p className="mt-1 text-2xl font-bold text-red-400">{summary.expired}</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-xs font-medium text-amber-400">Expiring in ≤ 7 Days</p>
          <p className="mt-1 text-2xl font-bold text-amber-400">
            {summary.expiringIn7Days}
          </p>
        </div>
        <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
          <p className="text-xs font-medium text-[#FACC15]">Expiring in ≤ 30 Days</p>
          <p className="mt-1 text-2xl font-bold text-[#FACC15]">
            {summary.expiringIn30Days}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#71717A]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by driver, supplier, plate, or document..."
            className="h-9 w-full rounded-lg border border-[#27272A] bg-[#111111] pl-9 pr-3 text-sm text-white placeholder-[#52525B] focus:border-[#FACC15] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showModuleFilter && (
            <select
              value={selectedModule}
              onChange={(e) =>
                setSelectedModule(e.target.value as ExpiringModuleFilter)
              }
              className="h-9 rounded-lg border border-[#27272A] bg-[#111111] px-3 text-xs font-medium text-white focus:border-[#FACC15] focus:outline-none"
            >
              <option value="CAB_FLEET">All Fleet & Suppliers</option>
              <option value="SUPPLIER">Suppliers Only</option>
              <option value="VEHICLE">Vehicles Only</option>
              <option value="ALL">All Platform Modules</option>
            </select>
          )}

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 rounded-lg border border-[#27272A] bg-[#111111] px-3 text-xs font-medium text-white focus:border-[#FACC15] focus:outline-none"
          >
            <option value={30}>Next 30 Days + Expired</option>
            <option value={15}>Next 15 Days + Expired</option>
            <option value={7}>Next 7 Days + Expired</option>
            <option value={0}>Expired Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#111111]">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full bg-[#1A1A1A]" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <CheckCircle2 className="mb-2 h-9 w-9 text-emerald-500/70" />
            <p className="text-sm font-medium text-white">
              No expiring or expired documents
            </p>
            <p className="mt-1 text-xs text-[#71717A]">
              All tracked documents in this module are up to date.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272A] hover:bg-transparent">
                <TableHead className="text-xs text-[#71717A]">Entity</TableHead>
                <TableHead className="text-xs text-[#71717A]">Document</TableHead>
                <TableHead className="text-xs text-[#71717A]">Vehicle / Supplier</TableHead>
                <TableHead className="text-xs text-[#71717A]">Expiry Date</TableHead>
                <TableHead className="text-xs text-[#71717A]">Status</TableHead>
                <TableHead className="text-center text-xs text-[#71717A]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => {
                const isExpired = item.daysUntilExpiry <= 0;
                const isUrgent = item.daysUntilExpiry > 0 && item.daysUntilExpiry <= 7;
                const formattedDate = new Date(item.expiresAt).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <TableRow
                    key={item.id}
                    className="border-[#27272A] hover:bg-[#18181B]"
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-white">
                          {item.entityName}
                        </span>
                        <span className="text-xs text-[#71717A]">
                          {item.entityType} • {item.entityDisplayId}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-zinc-200">
                      {item.documentLabel}
                    </TableCell>
                    <TableCell className="text-xs text-[#A1A1AA]">
                      {item.vehiclePlate || item.supplierName || '—'}
                    </TableCell>
                    <TableCell className="text-sm text-zinc-200">
                      {formattedDate}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${isExpired
                          ? 'bg-red-500/15 text-red-400'
                          : isUrgent
                            ? 'bg-amber-500/15 text-amber-400'
                            : 'bg-yellow-500/15 text-[#FACC15]'
                          }`}
                      >
                        {isExpired ? (
                          <>
                            <AlertTriangle className="h-3 w-3" />
                            {item.daysUntilExpiry === 0
                              ? 'Expires Today'
                              : `Expired ${Math.abs(item.daysUntilExpiry)}d ago`}
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            {item.daysUntilExpiry} day{item.daysUntilExpiry === 1 ? '' : 's'} left
                          </>
                        )}
                      </span>
                    </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={!item.fileUrl}
                              title={
                                item.fileUrl
                                  ? 'View document'
                                  : 'No document file uploaded'
                              }
                              onClick={() => {
                                if (item.fileUrl) {
                                  window.open(
                                    item.fileUrl,
                                    '_blank',
                                    'noopener,noreferrer',
                                  );
                                }
                              }}
                              className="border-[#27272A] bg-[#18181B] text-xs text-zinc-200 hover:bg-[#27272A] disabled:opacity-40"
                            >
                              <Eye className="mr-1.5 h-3.5 w-3.5" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={remindingId === item.id}
                              onClick={() => handleSendReminder(item)}
                              className="border-[#27272A] bg-[#18181B] text-xs text-[#FACC15] hover:bg-[#27272A]"
                            >
                              {remindingId === item.id ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Bell className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              Send Reminder
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      );
              })}
                    </TableBody>
                  </Table>
                )
              }
      </div>
          </div>
        );
}
