import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Search, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { Reservation } from '../../shared/types.ts';
import { PriceText } from '../ui/Shared.tsx';

interface SlotItem {
  time: string;
  available: boolean;
  freeTableCount: number;
}

export const ReservationPage: React.FC = () => {
  const { bootstrap, activeBranchId, t, toast, navigate } = useApp();
  const [branchId, setBranchId] = useState(activeBranchId);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [partySize, setPartySize] = useState(4);
  const [zone, setZone] = useState<'any' | 'indoor' | 'outdoor' | 'vip'>('any');
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [occasion, setOccasion] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<Reservation[]>([]);

  useEffect(() => {
    setLoadingSlots(true);
    apiFetch<{ slots: SlotItem[] }>(
      `/api/reservations/availability?branchId=${branchId}&date=${date}&partySize=${partySize}&zone=${zone}`
    )
      .then((res) => {
        setSlots(res.slots);
        if (!res.slots.some((s) => s.time === selectedTime && s.available)) {
          setSelectedTime(res.slots.find((s) => s.available)?.time || '');
        }
      })
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [branchId, date, partySize, zone]);

  if (!bootstrap) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) {
      toast('Vui lòng chọn khung giờ còn trống.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ reservation: Reservation }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          date,
          time: selectedTime,
          partySize,
          seatingZone: zone,
          customerName,
          customerPhone,
          customerEmail,
          occasion,
          specialRequests,
        }),
      });
      setConfirmed(res.reservation);
      toast(`Đã ghi nhận đặt bàn ${res.reservation.code}!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể đặt bàn.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const runLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    try {
      const res = await apiFetch<{ reservations: Reservation[] }>(
        `/api/reservations/lookup?q=${encodeURIComponent(lookupQuery)}`
      );
      setLookupResults(res.reservations);
      if (res.reservations.length === 0) toast('Không tìm thấy mã đặt bàn tương ứng.', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tra cứu.', 'error');
    }
  };

  const cancelBooking = async (id: string) => {
    try {
      await apiFetch(`/api/reservations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      toast('Đã hủy lịch đặt bàn.', 'info');
      setLookupResults((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể hủy.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-12">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Transactional Booking Engine</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">{t.reserve.title}</h1>
        <p className="text-sm text-[#5C5951] mt-2">{t.reserve.subtitle}</p>
      </div>

      {confirmed ? (
        <div className="p-8 bg-white border border-[#252522]/12 space-y-5 max-w-xl mx-auto">
          <div className="flex items-center gap-3 text-[#23483B]">
            <CheckCircle2 className="w-7 h-7" />
            <div>
              <h2 className="font-serif-display text-3xl font-semibold">{t.reserve.confirmedTitle}</h2>
              <div className="font-mono text-sm text-[#78482F]">Mã: {confirmed.code}</div>
            </div>
          </div>
          <div className="py-4 border-y border-[#252522]/10 text-sm space-y-2">
            <div className="flex justify-between"><span>Trạng thái:</span><strong className="text-[#23483B]">{confirmed.status === 'pending' ? 'Chờ xác nhận (VIP/Nhóm lớn)' : 'Đã xác nhận'}</strong></div>
            <div className="flex justify-between"><span>Ngày / Giờ:</span><span className="tabular-nums">{confirmed.date} · {confirmed.time}</span></div>
            <div className="flex justify-between"><span>Số khách:</span><span>{confirmed.partySize} khách</span></div>
            <div className="flex justify-between"><span>Khu vực:</span><span>{confirmed.seatingZone}</span></div>
            {confirmed.depositRequired > 0 && (
              <div className="flex justify-between"><span>Tiền cọc dự kiến:</span><PriceText amountVnd={confirmed.depositRequired} /></div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setConfirmed(null)} className="px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
              Đặt bàn khác
            </button>
            <button type="button" onClick={() => navigate('/menu')} className="px-5 py-2.5 border border-[#23483B] text-[#23483B] text-xs font-semibold cursor-pointer">
              Xem trước thực đơn
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="bg-white border border-[#252522]/12 p-6 md:p-10 space-y-8">
          <div className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">{t.reserve.stepBranch}</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">{t.common.branch}</label>
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm bg-white">
                  {bootstrap.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Ngày</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Số khách</label>
                <input type="number" min={1} max={16} value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm tabular-nums" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">{t.reserve.stepTime}</h2>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'any', label: t.reserve.anyZone },
                { key: 'indoor', label: t.reserve.indoor },
                { key: 'outdoor', label: t.reserve.outdoor },
                { key: 'vip', label: t.reserve.vip },
              ].map((z) => (
                <button
                  key={z.key}
                  type="button"
                  onClick={() => setZone(z.key as typeof zone)}
                  className={`px-4 py-2 text-xs border cursor-pointer ${
                    zone === z.key ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/15'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {loadingSlots ? (
              <div className="text-xs text-[#5C5951]">Đang kiểm tra bàn trống...</div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedTime(slot.time)}
                    className={`py-2.5 px-2 text-center border text-sm tabular-nums transition-colors ${
                      !slot.available
                        ? 'opacity-35 line-through cursor-not-allowed border-[#252522]/10'
                        : selectedTime === slot.time
                        ? 'bg-[#B99A5B] text-[#1A221E] border-[#B99A5B] font-semibold cursor-pointer'
                        : 'border-[#252522]/20 hover:border-[#23483B] cursor-pointer'
                    }`}
                  >
                    <div>{slot.time}</div>
                    <div className="text-[11px] opacity-75">{slot.available ? `${slot.freeTableCount} bàn` : 'Kín'}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">{t.reserve.stepDetails}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input required placeholder="Họ và tên *" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
              <input required placeholder="Số điện thoại *" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
              <input type="email" placeholder="Email (không bắt buộc)" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
              <input placeholder="Dịp đặc biệt (Sinh nhật, Tiếp khách...)" value={occasion} onChange={(e) => setOccasion(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <textarea rows={2} placeholder="Ghi chú thêm (ghế trẻ em, dị ứng thực phẩm, vị trí ngồi)..." value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="w-full px-3.5 py-2 border border-[#252522]/15 text-sm" />
          </div>

          <button type="submit" disabled={submitting || !selectedTime} className="w-full md:w-auto px-10 py-3.5 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] disabled:opacity-45 cursor-pointer">
            {submitting ? 'Đang xử lý...' : t.common.confirm}
          </button>
        </form>
      )}

      {/* Lookup Reservation */}
      <div className="p-6 bg-[#F1E7D3]/45 border border-[#252522]/10 space-y-4">
        <h3 className="font-serif-display text-2xl text-[#23483B]">{t.reserve.lookupTitle}</h3>
        <form onSubmit={runLookup} className="flex gap-3 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5C5951] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Mã đặt bàn (vd: MHB-8801) hoặc SĐT"
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#252522]/15 text-sm"
            />
          </div>
          <button type="submit" className="px-5 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
            {t.reserve.lookupBtn}
          </button>
        </form>
        {lookupResults.length > 0 && (
          <div className="divide-y divide-[#252522]/10 border-t border-[#252522]/10">
            {lookupResults.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div>
                  <strong className="font-mono text-[#23483B]">{r.code}</strong> · {r.date} {r.time} · {r.partySize} khách ({r.seatingZone})
                  <div className="text-xs text-[#5C5951]">Trạng thái: {r.status}</div>
                </div>
                {['requested', 'pending', 'confirmed'].includes(r.status) && (
                  <button type="button" onClick={() => cancelBooking(r.id)} className="text-xs text-[#991B1B] underline cursor-pointer">
                    Hủy đặt bàn
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
