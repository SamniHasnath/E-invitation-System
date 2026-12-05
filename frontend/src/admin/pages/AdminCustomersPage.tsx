import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { Badge } from '../../components/ui/Badge';
import { MoreIcons } from '../../components/ui/Icons';
import { formatDate, initials } from '../../utils/format';

export function AdminCustomersPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    const t = setTimeout(() => { setDebounced(q); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, error, loading, reload } = useFetch(() => adminApi.customers({ page, pageSize: 10, q: debounced || undefined, status: status || undefined }), [page, debounced, status]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHeader eyebrow="Admin console" title="Customers" description="Registered customers, their events and template requests." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">Search customers</span>
          <MoreIcons.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="h-11 w-full rounded-full border border-beige bg-surface pl-9 pr-4 text-sm outline-none focus:border-gold" />
        </label>
        <select aria-label="Filter customers" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-11 rounded-full border border-beige bg-surface px-4 text-sm outline-none focus:border-gold">
          <option value="">All customers</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
          <option value="unverified">Unverified email</option>
        </select>
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-beige/70 bg-ivory/60 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Email</th>
                <th className="px-6 py-3 font-medium">Events</th>
                <th className="px-6 py-3 font-medium">Requests</th>
                <th className="px-6 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/50">
              {loading && Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan={6} className="px-6 py-4"><div className="h-5 animate-pulse rounded bg-beige/40" /></td></tr>)}
              {!loading && data?.items.length === 0 && <tr><td colSpan={6} className="px-6 py-14 text-center text-muted">No customers match.</td></tr>}
              {!loading && data?.items.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/50">
                  <td className="px-6 py-4">
                    <Link to={`/admin/customers/${c.id}`} className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-beige/70 text-xs font-medium text-cocoa">{initials(c.name)}</span>
                      <span>
                        <span className="block font-medium text-cocoa hover:text-gold-dark">{c.name}</span>
                        <span className="block text-xs text-muted">{c.email}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-6 py-4"><Badge tone={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Active' : 'Disabled'}</Badge></td>
                  <td className="px-6 py-4"><Badge tone={c.emailVerified ? 'success' : 'warning'}>{c.emailVerified ? 'Verified' : 'Unverified'}</Badge></td>
                  <td className="px-6 py-4 text-cocoa-light">{c._count?.events ?? 0}</td>
                  <td className="px-6 py-4 text-cocoa-light">{c._count?.templateRequests ?? 0}</td>
                  <td className="px-6 py-4 text-cocoa-light">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && data.total > data.pageSize && (
          <div className="flex items-center justify-between border-t border-beige/60 px-6 py-3 text-sm text-muted">
            <span>Page {page} of {pages} · {data.total} customers</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-beige px-3 py-1 disabled:opacity-40">Previous</button>
              <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-beige px-3 py-1 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
