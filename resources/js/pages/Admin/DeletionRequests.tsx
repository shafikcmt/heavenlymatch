/// <reference path="../../types/ziggy.d.ts" />
import { Head, router } from '@inertiajs/react'
import AdminLayout from '@/layouts/AdminLayout'

interface Req {
  id: number; registration_id: string | null; email: string | null; mobile: string | null; note: string | null
  status: string; created_at: string; account: { registration_id: string; name: string; email: string; mobile: string } | null
}

export default function DeletionRequests({ requests }: { requests: Req[] }) {
  const act = (id: number, action: 'delete' | 'reject') => {
    if (action === 'delete' && !confirm('Verify the requester first. Permanently delete this account?')) return
    router.post(route('admin.deletion-requests.handle', { id }), { action }, { preserveScroll: true })
  }
  return (
    <AdminLayout>
      <Head title="Deletion requests" />
      <div className="p-4 sm:p-6">
        <h1 className="mb-1 text-xl font-bold text-slate-900">Account deletion requests</h1>
        <p className="mb-4 text-sm text-slate-500">Requests come from the public Delete Account page. Confirm the person really owns the account (reply to the account email or call the number) before deleting.</p>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="p-2">Requested</th><th className="p-2">Given details</th><th className="p-2">Matched account</th><th className="p-2">Status</th><th className="p-2" /></tr>
            </thead>
            <tbody>
              {requests.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-slate-400">No requests.</td></tr>}
              {requests.map(r => (
                <tr key={r.id} className="border-t align-top">
                  <td className="p-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="p-2">{[r.registration_id, r.email, r.mobile].filter(Boolean).join(' · ')}{r.note && <div className="mt-1 text-xs text-slate-500">{r.note}</div>}</td>
                  <td className="p-2">{r.account ? <>{r.account.name} <span className="text-xs text-slate-400">{r.account.registration_id}</span><div className="text-xs text-slate-500">{r.account.email} {r.account.mobile}</div></> : <span className="text-slate-400">No match</span>}</td>
                  <td className="p-2"><span className={r.status === 'pending' ? 'font-semibold text-amber-600' : 'text-slate-500'}>{r.status}</span></td>
                  <td className="p-2">
                    {r.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => act(r.id, 'delete')} className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">Delete account</button>
                        <button onClick={() => act(r.id, 'reject')} className="rounded border px-2.5 py-1 text-xs">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
