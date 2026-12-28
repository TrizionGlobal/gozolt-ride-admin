'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { useAdminSocket } from '@/hooks/use-admin-socket';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/utils';

type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

interface TicketReply {
  id: string;
  authorId: string;
  authorRole: string;
  message: string;
  createdAt: string;
}

interface TicketDetail {
  id: string;
  subject: string;
  description: string;
  serviceType?: string;
  bookingReference?: string | null;
  category: string;
  status: TicketStatus;
  createdAt: string;
  resolvedAt?: string | null;
  user?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  ride?: {
    id: string;
    pickupAddress?: string | null;
    dropoffAddress?: string | null;
    status?: string | null;
    driver?: {
      firstName?: string | null;
      lastName?: string | null;
      driverId?: string | null;
    } | null;
  } | null;
  replies: TicketReply[];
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
    label: 'Closed',
    className: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  },
};

export default function SupportTicketDetailPage() {
  const params = useParams<{ id: string }>();
  const ticketId = params?.id;

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [resolutionText, setResolutionText] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const { socket } = useAdminSocket();

  const loadDetail = useCallback(async () => {
    if (!ticketId) return;
    setIsLoading(true);
    try {
      const res = await apiClient.get(`/admin/disputes/${ticketId}`);
      setTicket(res.data);
    } catch (err) {
      console.warn('Failed to load ticket detail:', err);
      toast.error('Failed to load ticket details');
    } finally {
      setIsLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!socket || !ticketId) return;

    const onReply = (data: { ticketId?: string; reply?: TicketReply; status?: TicketStatus }) => {
      if (data?.ticketId !== ticketId || !data.reply) return;
      setTicket((prev) => {
        if (!prev) return prev;
        if (prev.replies.some((r) => r.id === data.reply!.id)) {
          return data.status ? { ...prev, status: data.status } : prev;
        }
        return {
          ...prev,
          ...(data.status ? { status: data.status } : {}),
          replies: [...prev.replies, data.reply!],
        };
      });
    };

    const onStatus = (data: { ticketId?: string; status?: TicketStatus; resolvedAt?: string | null }) => {
      if (data?.ticketId !== ticketId || !data.status) return;
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              status: data.status!,
              ...(data.resolvedAt !== undefined ? { resolvedAt: data.resolvedAt } : {}),
            }
          : prev,
      );
    };

    socket.on('support:ticket:reply', onReply);
    socket.on('support:ticket:status', onStatus);

    return () => {
      socket.off('support:ticket:reply', onReply);
      socket.off('support:ticket:status', onStatus);
    };
  }, [socket, ticketId]);

  const handleSendReply = async () => {
    if (!ticketId || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      const res = await apiClient.post(`/admin/disputes/${ticketId}/reply`, {
        message: replyText.trim(),
      });
      const createdReply = res?.data as TicketReply | undefined;
      setReplyText('');
      if (createdReply?.id) {
        setTicket((prev) => {
          if (!prev) return prev;
          if (prev.replies.some((r) => r.id === createdReply.id)) return prev;
          return {
            ...prev,
            status: prev.status === 'OPEN' ? 'IN_PROGRESS' : prev.status,
            replies: [...prev.replies, createdReply],
          };
        });
      }
      toast.success('Reply sent to user');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to send reply');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleUpdateStatus = async (status: TicketStatus) => {
    if (!ticketId) return;
    if (status === 'RESOLVED' && !resolutionText.trim()) {
      toast.error('Please enter resolution notes before resolving this ticket.');
      return;
    }
    setIsUpdatingStatus(true);
    try {
      await apiClient.patch(`/admin/disputes/${ticketId}/status`, {
        status,
        ...(resolutionText.trim() ? { resolution: resolutionText.trim() } : {}),
      });
      setResolutionText('');
      toast.success(`Ticket marked as ${STATUS_BADGE[status].label}`);
      await loadDetail();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update ticket status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-white/10" />
        <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <p className="text-base font-semibold">Ticket not found</p>
        <Link href="/support-tickets" className="mt-3 inline-block">
          <Button variant="outline" size="sm">
            Back to Support Tickets
          </Button>
        </Link>
      </div>
    );
  }

  const st = STATUS_BADGE[ticket.status] ?? STATUS_BADGE.OPEN;
  const customerName = ticket.user
    ? `${ticket.user.firstName ?? ''} ${ticket.user.lastName ?? ''}`.trim() || 'Customer'
    : 'Customer';
  const isClosed = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/support-tickets">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold">{ticket.subject}</h1>
              <Badge variant="outline" className={st.className}>
                {st.label}
              </Badge>
              <Badge variant="outline">
                {(ticket.serviceType ?? 'GENERAL').replace(/_/g, ' ')}
              </Badge>
              <Badge variant="secondary">{ticket.category.replace(/_/g, ' ')}</Badge>
              {ticket.bookingReference && (
                <Badge variant="secondary" className="font-mono text-primary">
                  {ticket.bookingReference}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Created {formatDateTime(ticket.createdAt)}
              {ticket.resolvedAt ? ` • Resolved ${formatDateTime(ticket.resolvedAt)}` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Conversation */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Initial Description
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
              {ticket.description}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">
                Conversation ({ticket.replies.length})
              </h2>
            </div>

            {ticket.replies.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No replies yet. Send a reply below to update the customer.
              </p>
            ) : (
              <div className="space-y-3">
                {ticket.replies.map((r) => {
                  const isAdmin = r.authorRole === 'ADMIN';
                  const isResolvedNote = isAdmin && r.message.startsWith('[Resolved]');
                  const displayMessage = isResolvedNote
                    ? r.message.replace(/^\[Resolved\]\s*/, '')
                    : r.message;
                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl border p-3.5 text-sm ${
                        isResolvedNote
                          ? 'border-emerald-500/30 bg-emerald-500/10 ml-6'
                          : isAdmin
                            ? 'border-primary/30 bg-primary/5 ml-6'
                            : 'border-border bg-muted/20 mr-6'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span
                          className={`font-semibold ${
                            isResolvedNote ? 'text-emerald-400' : 'text-foreground'
                          }`}
                        >
                          {isResolvedNote
                            ? 'Ticket Resolved'
                            : isAdmin
                              ? 'Admin Support'
                              : customerName}
                        </span>
                        <span>{formatDateTime(r.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{displayMessage}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {!isClosed && (
              <div className="space-y-2 border-t border-border pt-4">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={3}
                  placeholder="Write a reply to the customer..."
                  className="w-full rounded-lg border border-border bg-background p-3 text-sm focus:border-primary focus:outline-none"
                />
                <div className="flex justify-end">
                  <Button
                    onClick={handleSendReply}
                    disabled={isSendingReply || !replyText.trim()}
                    className="gap-2"
                  >
                    <Send className="h-4 w-4" />
                    {isSendingReply ? 'Sending...' : 'Send Reply'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Customer & Resolution Controls */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <User className="h-4 w-4 text-primary" />
              Customer Details
            </h2>
            <p className="font-semibold">{customerName}</p>
            {ticket.user?.phone && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
                {ticket.user.phone}
              </p>
            )}
            {ticket.user?.email && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                {ticket.user.email}
              </p>
            )}
          </div>

          {ticket.ride && (
            <div className="rounded-xl border border-border bg-card p-5 space-y-2 text-xs">
              <h2 className="text-sm font-semibold">Linked Ride</h2>
              {ticket.ride.pickupAddress && (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Pickup:</span>{' '}
                  {ticket.ride.pickupAddress}
                </p>
              )}
              {ticket.ride.dropoffAddress && (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Dropoff:</span>{' '}
                  {ticket.ride.dropoffAddress}
                </p>
              )}
              {ticket.ride.driver && (
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Driver:</span>{' '}
                  {ticket.ride.driver.firstName} {ticket.ride.driver.lastName} (
                  {ticket.ride.driver.driverId})
                </p>
              )}
            </div>
          )}

          {!isClosed && (
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Resolve / Update Status
              </h2>
              <textarea
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                rows={3}
                placeholder="Enter resolution notes (required to resolve)..."
                className="w-full rounded-lg border border-border bg-background p-2.5 text-sm focus:border-primary focus:outline-none"
              />
              <div className="flex flex-col gap-2">
                {ticket.status !== 'RESOLVED' && (
                  <Button
                    onClick={() => handleUpdateStatus('RESOLVED')}
                    disabled={isUpdatingStatus}
                    className="w-full gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Resolve Ticket
                  </Button>
                )}
                {ticket.status === 'OPEN' && (
                  <Button
                    variant="outline"
                    onClick={() => handleUpdateStatus('IN_PROGRESS')}
                    disabled={isUpdatingStatus}
                    className="w-full gap-2"
                  >
                    <Clock className="h-4 w-4" />
                    Mark In Progress
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
