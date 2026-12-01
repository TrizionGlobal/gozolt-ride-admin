'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  ShieldX,
  ExternalLink,
  Package,
  Calendar,
  CreditCard,
  Star,
  Download,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supplierService } from '@/services/admin/supplier.service';
import type { SupplierDetail, SupplierDocument } from '@/services/admin/supplier.types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';

interface FGSupplierDetailDrawerProps {
  supplierId: string | null;
  serviceType: 'RESTAURANT' | 'GROCERY_STORE';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApproveSuccess?: () => void;
  onRejectSuccess?: () => void;
}

export function FGSupplierDetailDrawer({
  supplierId,
  serviceType,
  open,
  onOpenChange,
  onApproveSuccess,
  onRejectSuccess,
}: FGSupplierDetailDrawerProps) {
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [documents, setDocuments] = useState<SupplierDocument[]>([]);
  const [business, setBusiness] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'documents' | 'menu' | 'banking'>('profile');

  useEffect(() => {
    if (supplierId && open) {
      setLoading(true);
      Promise.all([
        supplierService.getSupplierDetail(supplierId),
        supplierService.getSupplierDocuments(supplierId),
        apiClient.get(`/food-grocery/admin/businesses?search=${supplierId}`).catch(() => ({ data: { data: [] } })),
      ])
        .then(([sup, docs, bizRes]) => {
          setSupplier(sup);
          setDocuments(docs);
          const biz = bizRes?.data?.data?.[0] || null;
          setBusiness(biz);
        })
        .catch(() => toast.error('Failed to load details'))
        .finally(() => setLoading(false));
    } else {
      setSupplier(null);
      setDocuments([]);
      setBusiness(null);
    }
  }, [supplierId, open]);

  const handleApprove = async () => {
    if (!supplierId) return;
    setActionLoading(true);
    try {
      await supplierService.approveSupplier(supplierId);
      toast.success(`${supplier?.companyName || 'Supplier'} approved. Approval email sent.`);
      if (onApproveSuccess) onApproveSuccess();
      onOpenChange(false);
    } catch {
      toast.error('Failed to approve supplier');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!supplierId) return;
    const reason = window.prompt('Enter rejection reason (this will be sent in the rejection email to the supplier):');
    if (!reason) return;
    setActionLoading(true);
    try {
      await supplierService.rejectSupplier(supplierId, { reason });
      toast.success(`${supplier?.companyName || 'Supplier'} registration rejected. Notification email sent.`);
      if (onRejectSuccess) onRejectSuccess();
      onOpenChange(false);
    } catch {
      toast.error('Failed to reject supplier');
    } finally {
      setActionLoading(false);
    }
  };

  const isPending = supplier?.status === 'PENDING_VERIFICATION';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl border-[#2A2A2A] bg-[#141414] text-white p-0 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="border-b border-[#2A2A2A] p-6 bg-[#0A0A0A]/50">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2A2A2A] bg-[#1A1A1A]">
                <Building2 className="h-6 w-6 text-[#FCD223]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-xl font-bold text-white">
                    {supplier?.companyName || 'Partner Registration'}
                  </DialogTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-xs font-semibold',
                      serviceType === 'RESTAURANT'
                        ? 'border-orange-500/30 bg-orange-500/10 text-orange-400'
                        : 'border-green-500/30 bg-green-500/10 text-green-400',
                    )}
                  >
                    {serviceType === 'RESTAURANT' ? '🍽️ Restaurant' : '🛒 Grocery Store'}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-xs font-semibold',
                      supplier?.status === 'ACTIVE'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : supplier?.status === 'PENDING_VERIFICATION'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                        : 'border-red-500/30 bg-red-500/10 text-red-400',
                    )}
                  >
                    {supplier?.status || '—'}
                  </Badge>
                </div>
                <DialogDescription className="mt-1 text-xs text-[#6B7280]">
                  Registered on {supplier?.createdAt ? new Date(supplier.createdAt).toLocaleDateString() : '—'} · Supplier ID: {supplier?.id?.substring(0, 8)}...
                </DialogDescription>
              </div>
            </div>

            {/* Quick Action Buttons */}
            {isPending && (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  className="bg-emerald-600 text-white hover:bg-emerald-500"
                  onClick={handleApprove}
                  disabled={actionLoading}
                >
                  <ShieldCheck className="mr-1.5 h-4 w-4" />
                  Approve Registration
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                  onClick={handleReject}
                  disabled={actionLoading}
                >
                  <ShieldX className="mr-1.5 h-4 w-4" />
                  Reject
                </Button>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 border-t border-[#2A2A2A] mt-4 pt-2 -mb-2">
            {[
              { key: 'profile', label: 'Registration Profile' },
              { key: 'documents', label: `Documents (${documents.length})` },
              { key: 'menu', label: serviceType === 'RESTAURANT' ? 'Menu & Store Info' : 'Catalogue & Store' },
              { key: 'banking', label: 'Bank & Settlement' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={cn(
                  'relative px-3 py-2 text-xs font-semibold transition-colors',
                  activeTab === tab.key
                    ? 'text-[#FACC15]'
                    : 'text-[#6B7280] hover:text-[#9CA3AF]',
                )}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FACC15]" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full bg-[#2A2A2A]" />
              <Skeleton className="h-20 w-full bg-[#2A2A2A]" />
              <Skeleton className="h-20 w-full bg-[#2A2A2A]" />
            </div>
          ) : (
            <>
              {activeTab === 'profile' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#2A2A2A] bg-[#0A0A0A] p-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Company &amp; Legal Info
                    </p>
                    <DetailRow label="Company Name" value={supplier?.companyName} />
                    <DetailRow label="VAT Number" value={supplier?.vatNumber || '—'} />
                    <DetailRow label="Service Type" value={supplier?.registeredService} />
                    <DetailRow label="Email Verified" value={supplier?.emailVerified ? 'Yes (Verified)' : 'Pending'} />
                    <DetailRow label="Commission Rate" value={`${supplier?.commissionRate ?? 15}%`} />
                  </div>

                  <div className="rounded-xl border border-[#2A2A2A] bg-[#0A0A0A] p-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Contact Details
                    </p>
                    <DetailRow label="Email" value={supplier?.email} />
                    <DetailRow label="Phone" value={supplier?.contactPhone || '—'} />
                    <DetailRow label="City / Region" value={business?.city || 'Malta'} />
                    <DetailRow label="Address" value={business?.address || '—'} />
                  </div>
                </div>
              )}

              {activeTab === 'documents' && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Submitted Verification Documents
                  </p>
                  {documents.length === 0 ? (
                    <div className="py-12 text-center rounded-xl border border-[#2A2A2A] bg-[#0A0A0A]">
                      <FileText className="mx-auto h-8 w-8 text-[#52525B] mb-2" />
                      <p className="text-sm font-medium text-white">No documents uploaded yet</p>
                      <p className="text-xs text-[#6B7280] mt-1">
                        Supplier registered with standard contact verification.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#2A2A2A] rounded-xl border border-[#2A2A2A] bg-[#0A0A0A]">
                      {documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E1E1E]">
                              <FileText className="h-4 w-4 text-[#FCD223]" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white">{doc.type}</p>
                              <p className="text-xs text-[#6B7280]">
                                Uploaded {new Date(doc.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-xs',
                                doc.status === 'APPROVED'
                                  ? 'border-emerald-500/30 text-emerald-400'
                                  : 'border-amber-500/30 text-amber-400',
                              )}
                            >
                              {doc.status}
                            </Badge>
                            {doc.fileUrl && (
                              <Button
                                size="sm"
                                variant="ghost"
                                asChild
                                className="h-8 text-[#9CA3AF] hover:text-white"
                              >
                                <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'menu' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#2A2A2A] bg-[#0A0A0A] p-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Store &amp; Listing Profile
                    </p>
                    <DetailRow label="Public Store Name" value={business?.name || supplier?.companyName} />
                    <DetailRow label="Operational Status" value={business?.status || 'OPEN'} />
                    <DetailRow label="Min Order" value={`€${Number(business?.minimumOrder ?? 0).toFixed(2)}`} />
                    <DetailRow label="Delivery Fee" value={`€${Number(business?.deliveryFee ?? 0).toFixed(2)}`} />
                    <DetailRow label="Total Listed Products" value={String(business?._count?.products ?? 0)} />
                    <DetailRow label="Total Orders" value={String(business?._count?.orders ?? 0)} />
                  </div>
                </div>
              )}

              {activeTab === 'banking' && (
                <div className="rounded-xl border border-[#2A2A2A] bg-[#0A0A0A] p-4 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Bank &amp; Disbursement Account
                  </p>
                  <DetailRow label="Bank Name" value={supplier?.supplierBankName || '—'} />
                  <DetailRow label="Account Holder" value={supplier?.supplierAccountHolder || supplier?.companyName} />
                  <DetailRow label="IBAN / Account" value={supplier?.supplierAccountNumber || '—'} />
                  <DetailRow label="SWIFT / BIC" value={supplier?.supplierSwiftCode || '—'} />
                  <DetailRow label="Stripe Connected" value={supplier?.stripeAccountId ? 'Yes (Connected)' : 'Not Connected'} />
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-[#1E1E1E] last:border-0 text-sm">
      <span className="text-[#6B7280]">{label}</span>
      <span className="font-medium text-white">{value || '—'}</span>
    </div>
  );
}

