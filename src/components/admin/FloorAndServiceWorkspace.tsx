import React, { useState } from 'react';
import { Bell, CheckCircle2, QrCode } from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase, ReservationStatus, TableStatus } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';

export const FloorAndServiceWorkspace: React.FC<{ db: AppDatabase; reload: () => Promise<void> }> = ({ db, reload }) => {
  const { toast, navigate } = useApp();
  const [branchId, setBranchId] = useState('br-q1');
  const [selectedTableId, setSelectedTableId] = useState<string>(db.tables[0]?.id || '');

  const tables = db.tables.filter((t) => t.branchId === branchId);
  const selectedTable = db.tables.find((t) => t.id === selectedTableId);

  const statusColor: Record<TableStatus, string> = {
    available: 'bg-emerald-50 border-emerald-500 text-emerald-900',
    reserved: 'bg-amber-50 border-amber-500 text-amber-900',
    occupied: 'bg-sky-50 border-sky-500 text-sky-900',
    ordering: 'bg-indigo-50 border-indigo-500 text-indigo-900',
    dining: 'bg-[#23483B] border-[#23483B] text-[#F1E7D3]',
    awaiting_payment: 'bg-orange-50 border-orange-500 text-orange-900',
    cleaning: 'bg-neutral-100 border-neutral-400 text-neutral-700',
    unavailable: 'bg-red-50 border-red-400 text-red-900',
  };

  const setTableStatus = async (status: TableStatus) => {
    if (!selectedTable) return;
    await apiFetch(`/api/admin/tables/${selectedTable.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await reload();
    toast(`Đã đổi bàn ${selectedTable.code} → ${status}`, 'success');
  };

  const updateRes = async (id: string, status: ReservationStatus) => {
    try {
      await apiFetch(`/api/reservations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await reload();
      toast(`Cập nhật đặt bàn → ${status}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi.', 'error');
    }
  };

  const completeReq = async (id: string) => {
    await apiFetch(`/api/admin/table-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed' }),
    });
    await reload();
    toast('Đã xử lý yêu cầu tại bàn!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Sơ đồ bàn, Đặt bàn & Phục vụ</h1>
          <p className="text-xs text-neutral-500">Quản lý trạng thái bàn trực quan, tiếp nhận đặt chỗ và yêu cầu từ QR bàn.</p>
        </div>
        <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
          {db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      {/* 2D Floor Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-neutral-200 p-4 overflow-x-auto">
          <div className="relative w-[680px] h-[440px] bg-[#FBF9F4] border border-dashed border-neutral-300">
            {tables.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTableId(t.id)}
                style={{ left: t.x, top: t.y, width: t.width, height: t.height }}
                className={`absolute border-2 flex flex-col items-center justify-center text-xs font-semibold transition-all cursor-pointer ${
                  t.shape === 'round' ? 'rounded-full' : ''
                } ${statusColor[t.status]} ${selectedTableId === t.id ? 'ring-2 ring-[#B99A5B] ring-offset-2' : ''}`}
              >
                <span>{t.code}</span>
                <span className="text-[10px] font-normal opacity-80">{t.capacity} chỗ</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {selectedTable && (
            <div className="p-4 bg-white border border-neutral-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Bàn {selectedTable.code}</h3>
                <span className="text-xs font-mono text-neutral-500">{selectedTable.floor} · {selectedTable.zone}</span>
              </div>
              <div className="text-xs text-neutral-600">Sức chứa: {selectedTable.capacity} khách · Trạng thái: <strong>{selectedTable.status}</strong></div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['available', 'reserved', 'occupied', 'dining', 'awaiting_payment', 'cleaning'] as TableStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTableStatus(st)}
                    className={`py-1.5 text-[11px] border cursor-pointer ${selectedTable.status === st ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-neutral-200 hover:bg-neutral-50'}`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigate(`/qr/${selectedTable.qrCode}`)}
                className="w-full py-2 border border-[#23483B] text-[#23483B] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" /> Mở giao diện QR ({selectedTable.qrCode})
              </button>
            </div>
          )}

          {/* Waiter Service Queue */}
          <div className="p-4 bg-white border border-neutral-200 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5"><Bell className="w-4 h-4 text-amber-600" /> Yêu cầu phục vụ tại bàn</h3>
            {db.tableRequests.filter((r) => r.status !== 'completed').length === 0 ? (
              <div className="text-xs text-neutral-400">Tất cả yêu cầu đã hoàn tất.</div>
            ) : (
              db.tableRequests
                .filter((r) => r.status !== 'completed')
                .map((req) => (
                  <div key={req.id} className="p-2.5 bg-amber-50 border border-amber-200 text-xs flex items-center justify-between gap-2">
                    <div>
                      <strong>{db.tables.find((t) => t.id === req.tableId)?.code || req.tableId}</strong> · {req.type}
                      {req.note && <div className="text-[11px] text-neutral-600">{req.note}</div>}
                    </div>
                    <button type="button" onClick={() => completeReq(req.id)} className="text-emerald-700 font-semibold cursor-pointer inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Xong
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white border border-neutral-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-200">
          <h3 className="text-sm font-semibold">Danh sách đặt bàn ({db.reservations.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
              <tr>
                <th className="text-left px-4 py-2.5">Mã</th>
                <th className="text-left px-4 py-2.5">Khách</th>
                <th className="text-left px-4 py-2.5">Ngày giờ</th>
                <th className="text-left px-4 py-2.5">Số khách</th>
                <th className="text-left px-4 py-2.5">Khu</th>
                <th className="text-left px-4 py-2.5">Trạng thái</th>
                <th className="text-right px-4 py-2.5">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {db.reservations.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono font-medium text-[#23483B]">{r.code}</td>
                  <td className="px-4 py-2.5">{r.customerName} <div className="text-[11px] text-neutral-500">{r.customerPhone}</div></td>
                  <td className="px-4 py-2.5 tabular-nums">{r.date} {r.time}</td>
                  <td className="px-4 py-2.5 tabular-nums">{r.partySize}</td>
                  <td className="px-4 py-2.5">{r.seatingZone}</td>
                  <td className="px-4 py-2.5 font-medium">{r.status}</td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    {(r.status === 'pending' || r.status === 'requested') && (
                      <button type="button" onClick={() => updateRes(r.id, 'confirmed')} className="text-[#23483B] font-semibold underline cursor-pointer">Xác nhận</button>
                    )}
                    {r.status === 'confirmed' && (
                      <button type="button" onClick={() => updateRes(r.id, 'seated')} className="text-sky-700 font-semibold underline cursor-pointer">Nhận bàn</button>
                    )}
                    {r.status === 'seated' && (
                      <button type="button" onClick={() => updateRes(r.id, 'completed')} className="text-emerald-700 font-semibold underline cursor-pointer">Hoàn tất</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
