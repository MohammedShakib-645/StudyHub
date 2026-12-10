import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Users,
} from 'lucide-react';
import { collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { useAuth, type ApprovalStatus, type UserApprovalRecord } from '../context/AuthContext';
import { getFirebaseServices } from '../services/firebase';
import { formatDateTime } from '../utils/id';

export const AdminDashboardPage: React.FC = () => {
  const { isOwner, getIdToken } = useAuth();
  const [users, setUsers] = useState<UserApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [actionMsg, setActionMsg] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setActionMsg('');
    try {
      const token = await getIdToken();
      if (token) {
        const res = await fetch('/api/admin/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // Fall back to Firestore direct owner-protected read
    }

    const services = getFirebaseServices();
    if (services) {
      try {
        const snap = await getDocs(collection(services.firestore, 'users'));
        const list = snap.docs.map((d) => d.data() as UserApprovalRecord);
        setUsers(list);
      } catch (err) {
        setActionMsg(err instanceof Error ? err.message : 'Failed to load users.');
      }
    }
    setLoading(false);
  }, [getIdToken]);

  useEffect(() => {
    if (isOwner) void loadUsers();
  }, [isOwner, loadUsers]);

  const handleAction = async (uid: string, action: 'approve' | 'reject' | 'revoke') => {
    setBusyUid(uid);
    setActionMsg('');
    try {
      const token = await getIdToken();
      let serverOk = false;
      if (token) {
        const res = await fetch(`/api/admin/${action}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ uid }),
        });
        if (res.ok) serverOk = true;
      }

      if (!serverOk) {
        const services = getFirebaseServices();
        if (services) {
          const nextStatus: ApprovalStatus =
            action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'revoked';
          const nextRole = action === 'approve' ? 'student' : nextStatus;
          await updateDoc(doc(services.firestore, 'users', uid), {
            status: nextStatus,
            role: nextRole,
            reviewedAt: new Date().toISOString(),
          });
        }
      }

      setActionMsg(`User ${action}d successfully.`);
      await loadUsers();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : `Failed to ${action} user.`);
    } finally {
      setBusyUid(null);
    }
  };

  if (!isOwner) {
    return (
      <div className="p-10 text-center">
        <Shield className="h-10 w-10 text-rose-400 mx-auto mb-2" />
        <h1 className="text-lg font-bold">Access Denied</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Only the StudyHub Owner can access the Admin Dashboard.
        </p>
      </div>
    );
  }

  const total = users.length;
  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const approvedCount = users.filter((u) => u.status === 'approved').length;
  const blockedCount = users.filter((u) => u.status === 'rejected' || u.status === 'revoked').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Owner Admin Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Approve, reject, or revoke user access to StudyHub.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Users</span>
            <Users className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{total}</div>
        </div>
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Pending Requests</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-amber-400">{pendingCount}</div>
        </div>
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Approved Users</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-emerald-400">{approvedCount}</div>
        </div>
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Rejected / Revoked</span>
            <Ban className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-rose-400">{blockedCount}</div>
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-300">
          {actionMsg}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or UID..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ApprovalStatus)}
          className="h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      {/* User List */}
      <div className="surface-card rounded-xl divide-y divide-[var(--border-subtle)]">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading users...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">No matching users.</div>
        ) : (
          filtered.map((u) => (
            <div key={u.uid} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {u.displayName}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-mono uppercase ${
                      u.role === 'owner'
                        ? 'bg-violet-500/15 text-violet-400'
                        : u.status === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : u.status === 'pending'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {u.role === 'owner' ? 'OWNER' : u.status}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)]">{u.email}</div>
                <div className="text-[11px] text-[var(--text-muted)] font-mono">
                  UID: {u.uid} · Registered: {formatDateTime(u.createdAt)}
                  {u.lastLoginAt ? ` · Last Login: ${formatDateTime(u.lastLoginAt)}` : ''}
                </div>
              </div>

              {u.role !== 'owner' && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {u.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyUid === u.uid}
                      onClick={() => void handleAction(u.uid, 'approve')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {u.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busyUid === u.uid}
                      onClick={() => void handleAction(u.uid, 'reject')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium disabled:opacity-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  {u.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyUid === u.uid}
                      onClick={() => void handleAction(u.uid, 'revoke')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-medium disabled:opacity-50"
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      Revoke Access
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
