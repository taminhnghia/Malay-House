import React, { useMemo, useState } from 'react';
import { Printer, Minus, Plus, Trash2, DollarSign } from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase, Order, OrderChannel } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';
import { PriceText } from '../ui/Shared.tsx';

export const PosWorkspace: React.FC<{ db: AppDatabase; reload: () => Promise<void> }> = ({ db, reload }) => {
  const { toast } = useApp();
  const [catId, setCatId] = useState('all');
  const [channel, setChannel] = useState<OrderChannel>('pos');
  const [tableId, setTableId] = useState(db.tables[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bank_qr'>('bank_qr');
  const [ticket, setTicket] = useState<Array<{ menuItemId: string; name: string; price: number; qty: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const openShift = db.shifts.find((s) => s.status === 'open');
  const items = useMemo(
    () => db.menuItems.filter((m) => m.isAvailable && (catId === 'all' || m.categoryId === catId)),
    [db.menuItems, catId]
  );

  const subtotal = ticket.reduce((s, x) => s + x.price * x.qty, 0);
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + tax;

  const addItem = (id: string, name: string, price: number) => {
    setTicket((prev) => {
      const idx = prev.findIndex((p) => p.menuItemId === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { menuItemId: id, name, price, qty: 1 }];
    });
  };

  const adjustQty = (id: string, delta: number) => {
    setTicket((prev) => prev.map((p) => (p.menuItemId === id ? { ...p, qty: p.qty + delta } : p)).filter((p) => p.qty > 0));
  };

  const submitPosOrder = async () => {
    if (ticket.length === 0) return toast('Chưa chọn món nào.', 'error');
    setBusy(true);
    try {
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: `pos-${Date.now()}`,
          branchId: 'br-q1',
          channel,
          tableId: channel === 'pos' ? tableId : undefined,
          customerName: channel === 'pos' ? 'Khách tại bàn' : 'Khách quầy',
          customerPhone: '0000000000',
          paymentMethod,
          payNow: true,
          items: ticket.map((t) => ({ menuItemId: t.menuItemId, qty: t.qty })),
        }),
      });
      setLastOrder(res.order);
      setTicket([]);
      await reload();
      toast(`Đã thanh toán & gửi bếp đơn ${res.order.orderNumber}!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi thanh toán POS.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleShift = async () => {
    try {
      await apiFetch('/api/admin/shifts/toggle', {
        method: 'POST',
        body: JSON.stringify({ openingCash: 3000000, actualCash: 3000000 }),
      });
      await reload();
      toast(openShift ? 'Đã đóng ca & chốt két!' : 'Đã mở ca bán hàng mới!', 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi thao tác ca.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">POS Bán hàng cảm ứng</h1>
          <p className="text-xs text-neutral-500">
            Ca hiện tại: {openShift ? `Đang mở (${openShift.openedBy})` : 'Đã đóng'} · Tiền đầu ca: <PriceText amountVnd={openShift?.openingCash || 0} />
          </p>
        </div>
        <button type="button" onClick={toggleShift} className="inline-flex items-center gap-1.5 px-4 py-2 border border-neutral-300 bg-white text-xs font-medium hover:bg-neutral-50 cursor-pointer">
          <DollarSign className="w-3.5 h-3.5" /> {openShift ? 'Đóng ca / Đối soát két' : 'Mở ca bán hàng'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Product Grid */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => setCatId('all')} className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${catId === 'all' ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'bg-white border-neutral-200'}`}>
              Tất cả
            </button>
            {db.categories.map((c) => (
              <button key={c.id} type="button" onClick={() => setCatId(c.id)} className={`px-3.5 py-2 text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${catId === c.id ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'bg-white border-neutral-200'}`}>
                {c.name.vi}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {items.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => addItem(m.id, m.name, m.price)}
                className="p-3 bg-white border border-neutral-200 hover:border-[#23483B] hover:bg-[#F1E7D3]/30 text-left flex flex-col justify-between min-h-[96px] cursor-pointer active:scale-[0.98] transition-transform"
              >
                <div className="text-xs font-semibold text-neutral-900 line-clamp-2">{m.name}</div>
                <PriceText amountVnd={m.price} className="text-sm font-semibold text-[#23483B] mt-2" />
              </button>
            ))}
          </div>
        </div>

        {/* Order Ticket Panel */}
        <div className="lg:col-span-4 bg-white border border-neutral-200 p-4 flex flex-col gap-4 h-fit sticky top-4">
          <div className="grid grid-cols-3 gap-1.5">
            {(['pos', 'takeaway', 'delivery'] as OrderChannel[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`py-2 text-xs font-semibold border cursor-pointer ${channel === ch ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-neutral-200'}`}
              >
                {ch === 'pos' ? 'Tại bàn' : ch === 'takeaway' ? 'Mang đi' : 'Giao hàng'}
              </button>
            ))}
          </div>

          {channel === 'pos' && (
            <select value={tableId} onChange={(e) => setTableId(e.target.value)} className="w-full px-3 py-2 border border-neutral-300 text-xs bg-white">
              {db.tables.filter((t) => t.branchId === 'br-q1').map((t) => (
                <option key={t.id} value={t.id}>Bàn {t.code} ({t.capacity} chỗ · {t.status})</option>
              ))}
            </select>
          )}

          <div className="divide-y divide-neutral-100 max-h-64 overflow-y-auto min-h-[140px]">
            {ticket.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-400">Chạm món ăn bên trái để tạo đơn</div>
            ) : (
              ticket.map((it) => (
                <div key={it.menuItemId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{it.name}</div>
                    <PriceText amountVnd={it.price * it.qty} className="text-[#23483B]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => adjustQty(it.menuItemId, -1)} className="w-7 h-7 border border-neutral-200 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                    <span className="w-6 text-center tabular-nums font-medium">{it.qty}</span>
                    <button type="button" onClick={() => adjustQty(it.menuItemId, 1)} className="w-7 h-7 border border-neutral-200 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-1.5 text-xs pt-3 border-t border-neutral-200">
            <div className="flex justify-between"><span>Tạm tính</span><PriceText amountVnd={subtotal} /></div>
            <div className="flex justify-between"><span>VAT (8%)</span><PriceText amountVnd={tax} /></div>
            <div className="flex justify-between text-base font-semibold pt-2 border-t border-neutral-200">
              <span>Tổng cộng</span><PriceText amountVnd={total} className="text-[#23483B]" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'bank_qr', label: 'VietQR' },
              { id: 'cash', label: 'Tiền mặt' },
              { id: 'card', label: 'Thẻ' },
            ] as const).map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id)}
                className={`py-2 text-xs font-medium border cursor-pointer ${paymentMethod === pm.id ? 'bg-neutral-900 text-white border-neutral-900' : 'border-neutral-200'}`}
              >
                {pm.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setTicket([])} aria-label="Clear" className="px-3 py-3 border border-neutral-300 hover:bg-neutral-50 cursor-pointer">
              <Trash2 className="w-4 h-4 text-neutral-600" />
            </button>
            <button type="button" disabled={busy || ticket.length === 0} onClick={submitPosOrder} className="flex-1 py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] disabled:opacity-45 cursor-pointer">
              {busy ? 'Đang gửi...' : 'Thanh toán & Gửi bếp'}
            </button>
          </div>

          {lastOrder && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between">
              <span>Vừa tạo: <strong className="font-mono">{lastOrder.orderNumber}</strong></span>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 underline font-medium cursor-pointer">
                <Printer className="w-3 h-3" /> In bill
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
