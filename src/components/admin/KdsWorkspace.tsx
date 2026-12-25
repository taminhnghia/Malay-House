import React, { useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase, KitchenStation, KitchenTicket } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';

export const KdsWorkspace: React.FC<{ db: AppDatabase; reload: () => Promise<void> }> = ({ db, reload }) => {
  const { toast } = useApp();
  const [stationFilter, setStationFilter] = useState<'all' | KitchenStation>('all');

  const tickets = db.kitchenTickets.filter(
    (t) => t.status !== 'cancelled' && (stationFilter === 'all' || t.station === stationFilter)
  );

  const advance = async (ticket: KitchenTicket) => {
    const nextMap: Record<KitchenTicket['status'], KitchenTicket['status']> = {
      new: 'preparing',
      accepted: 'preparing',
      preparing: 'ready',
      ready: 'served',
      served: 'served',
      cancelled: 'cancelled',
    };
    const next = nextMap[ticket.status];
    try {
      await apiFetch(`/api/admin/kds/${ticket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      await reload();
      toast(`Phiếu ${ticket.ticketNumber} → ${next}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi cập nhật bếp.', 'error');
    }
  };

  const stations: Array<{ id: 'all' | KitchenStation; label: string }> = [
    { id: 'all', label: 'Tất cả trạm' },
    { id: 'hot_kitchen', label: 'Bếp nóng' },
    { id: 'rice_noodles', label: 'Cơm & Mì' },
    { id: 'grill', label: 'Nướng Satay' },
    { id: 'cold_kitchen', label: 'Bếp lạnh' },
    { id: 'beverage_bar', label: 'Quầy Bar' },
    { id: 'desserts', label: 'Tráng miệng' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Màn hình hiển thị bếp (KDS)</h1>
        <p className="text-xs text-neutral-500">Đồng bộ trực tiếp với POS, QR gọi món và trang theo dõi đơn hàng của khách.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {stations.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStationFilter(s.id)}
            className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
              stationFilter === s.id ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'bg-white border-neutral-200'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {tickets.length === 0 ? (
        <div className="py-16 bg-white border border-neutral-200 text-center text-sm text-neutral-500">
          Không có phiếu bếp nào tại trạm này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tickets.map((t) => {
            const elapsedMin = Math.max(1, Math.floor((Date.now() - new Date(t.createdAt).getTime()) / 60000));
            const statusBg =
              t.status === 'ready'
                ? 'border-emerald-500 bg-emerald-50/40'
                : t.status === 'preparing'
                ? 'border-amber-500 bg-amber-50/40'
                : t.status === 'served'
                ? 'border-neutral-200 bg-neutral-50 opacity-70'
                : 'border-[#23483B] bg-white';
            return (
              <div key={t.id} className={`border-2 p-4 flex flex-col gap-3 ${statusBg}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-mono text-sm font-bold text-neutral-900">{t.ticketNumber} · {t.tableCode}</div>
                    <div className="text-xs text-neutral-500">{t.orderNumber} · {t.station} · {t.channel}</div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-mono text-neutral-700">
                    <Clock className="w-3.5 h-3.5" /> {elapsedMin}m
                  </div>
                </div>

                {t.allergens.length > 0 && (
                  <div className="px-2.5 py-1.5 bg-red-50 border border-red-200 text-red-800 text-[11px] font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Dị nguyên: {t.allergens.join(', ')}
                  </div>
                )}

                <ul className="space-y-2 border-t border-b border-neutral-200 py-3 text-sm flex-1">
                  {t.items.map((item) => (
                    <li key={item.orderItemId} className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold tabular-nums mr-1.5">{item.qty}×</span>
                        <span className="text-neutral-900">{item.name}</span>
                        {item.note && <div className="text-xs text-amber-800 italic">"{item.note}"</div>}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-neutral-600">{t.status}</span>
                  {t.status !== 'served' ? (
                    <button
                      type="button"
                      onClick={() => advance(t)}
                      className="px-4 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold hover:bg-[#1A372D] cursor-pointer"
                    >
                      {t.status === 'new' || t.status === 'accepted' ? 'Bắt đầu chế biến' : t.status === 'preparing' ? 'Báo xong (Ready)' : 'Đã phục vụ'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                      <CheckCircle2 className="w-4 h-4" /> Hoàn tất
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
