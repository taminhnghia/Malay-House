import React, { useEffect, useState } from 'react';
import { CheckCircle2, QrCode, Search, Users, Plus, Minus, Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { GroupOrderSession, KitchenTicket, Order, OrderChannel } from '../../shared/types.ts';
import { HeritageImage, PriceText } from '../ui/Shared.tsx';

export const CheckoutPage: React.FC = () => {
  const { bootstrap, activeBranchId, cart, cartSubtotal, updateCartQty, clearCart, t, toast, navigate } = useApp();
  const [branchId, setBranchId] = useState(activeBranchId);
  const [channel, setChannel] = useState<OrderChannel>('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [scheduledSlot, setScheduledSlot] = useState('Ngay khi sẵn sàng');
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'bank_qr' | 'card' | 'cod' | 'cash'>('bank_qr');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!bootstrap) return null;

  const branch = bootstrap.branches.find((b) => b.id === branchId) || bootstrap.branches[0];
  const deliveryFee = channel === 'delivery' ? branch.baseDeliveryFee : 0;
  const taxable = Math.max(0, cartSubtotal - appliedDiscount);
  const taxAmount = Math.round(taxable * 0.08);
  const total = taxable + deliveryFee + taxAmount;

  const applyVoucher = () => {
    const promo = bootstrap.promotions.find((p) => p.code.toUpperCase() === voucherCode.trim().toUpperCase());
    if (!promo) {
      toast('Mã ưu đãi không hợp lệ.', 'error');
      return;
    }
    if (cartSubtotal < promo.minOrder) {
      toast(`Đơn tối thiểu ${promo.minOrder.toLocaleString('vi-VN')}đ để dùng mã này.`, 'error');
      return;
    }
    const val = promo.discountType === 'percent' ? Math.round((cartSubtotal * promo.discountValue) / 100) : promo.discountValue;
    setAppliedDiscount(val);
    toast(`Đã áp dụng mã ${promo.code}!`, 'success');
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast('Giỏ hàng đang trống.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          branchId,
          channel,
          customerName,
          customerPhone,
          deliveryAddress: channel === 'delivery' ? deliveryAddress : undefined,
          scheduledSlot,
          voucherCode: appliedDiscount > 0 ? voucherCode : undefined,
          paymentMethod,
          payNow: paymentMethod !== 'cod',
          note,
          items: cart.map((c) => ({
            menuItemId: c.menuItemId,
            qty: c.qty,
            variantId: c.variantId,
            modifierIds: c.modifierIds,
            note: c.note,
          })),
        }),
      });
      setConfirmedOrder(res.order);
      clearCart();
      toast(t.commerce.orderConfirmed, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể đặt món.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16">
        <div className="p-8 bg-white border border-[#252522]/12 space-y-5 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#23483B] mx-auto" />
          <h1 className="font-serif-display text-3xl text-[#23483B]">{t.commerce.orderConfirmed}</h1>
          <div className="font-mono text-lg font-semibold text-[#78482F]">{confirmedOrder.orderNumber}</div>
          <p className="text-sm text-[#5C5951]">
            Đơn hàng đã tự động tạo phiếu bếp KDS, khấu trừ định lượng kho và ghi sổ kế toán minh họa.
          </p>
          <div className="text-sm py-4 border-y border-[#252522]/10 space-y-1.5 text-left">
            <div className="flex justify-between"><span>Kênh:</span><strong>{confirmedOrder.channel}</strong></div>
            <div className="flex justify-between"><span>Tổng thanh toán:</span><PriceText amountVnd={confirmedOrder.totalAmount} className="font-semibold text-[#23483B]" /></div>
            <div className="flex justify-between"><span>Thanh toán:</span><span>{confirmedOrder.paymentStatus}</span></div>
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => navigate(`/track?code=${confirmedOrder.orderNumber}`)} className="px-6 py-3 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
              Theo dõi đơn ngay
            </button>
            <button type="button" onClick={() => navigate('/menu')} className="px-6 py-3 border border-[#23483B] text-[#23483B] text-xs font-semibold cursor-pointer">
              Quay lại thực đơn
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12">
      <h1 className="font-serif-display text-4xl text-[#23483B] mb-8">{t.commerce.checkoutTitle}</h1>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 bg-white border border-[#252522]/12 space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">{t.commerce.orderChannel}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { key: 'delivery', label: t.commerce.delivery },
                { key: 'takeaway', label: t.commerce.takeaway },
                { key: 'pre_order', label: 'Đặt trước' },
              ].map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => setChannel(ch.key as OrderChannel)}
                  className={`py-2.5 text-xs font-semibold border cursor-pointer ${
                    channel === ch.key ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/15'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.common.branch}</label>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm bg-white">
                {bootstrap.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input required placeholder={`${t.commerce.customerName} *`} value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
              <input required placeholder={`${t.commerce.phone} *`} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            {channel === 'delivery' && (
              <input required placeholder={`${t.commerce.address} * (Bán kính ${branch.deliveryRadiusKm}km)`} value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select value={scheduledSlot} onChange={(e) => setScheduledSlot(e.target.value)} className="px-3 py-2.5 border border-[#252522]/15 text-sm bg-white">
                <option>Ngay khi sẵn sàng (30–40 phút)</option>
                <option>Hôm nay · 12:00</option>
                <option>Hôm nay · 18:30</option>
                <option>Hôm nay · 19:30</option>
              </select>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)} className="px-3 py-2.5 border border-[#252522]/15 text-sm bg-white">
                <option value="bank_qr">Chuyển khoản VietQR / PayOS (Demo)</option>
                <option value="card">Thẻ ngân hàng (Demo)</option>
                <option value="cod">Thanh toán khi nhận hàng (COD)</option>
                <option value="cash">Tiền mặt tại quầy</option>
              </select>
            </div>
            <input placeholder="Ghi chú đơn hàng..." value={note} onChange={(e) => setNote(e.target.value)} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
          </div>
        </div>

        {/* Cart Summary */}
        <div className="lg:col-span-5">
          <div className="p-6 bg-[#F1E7D3]/45 border border-[#252522]/12 space-y-5">
            <h2 className="font-serif-display text-2xl text-[#23483B]">{t.commerce.cartTitle}</h2>
            {cart.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#5C5951]">
                <p>{t.commerce.emptyCart}</p>
                <button type="button" onClick={() => navigate('/menu')} className="mt-4 px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs cursor-pointer">
                  {t.home.exploreMenu}
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#252522]/10 max-h-72 overflow-y-auto">
                  {cart.map((c) => (
                    <div key={c.key} className="py-3 flex items-center justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{c.name}</div>
                        <PriceText amountVnd={c.unitPrice * c.qty} className="text-xs text-[#23483B]" />
                      </div>
                      <div className="flex items-center border border-[#252522]/20 shrink-0">
                        <button type="button" onClick={() => updateCartQty(c.key, -1)} className="w-6 h-6 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                        <span className="w-6 text-center text-xs tabular-nums">{c.qty}</span>
                        <button type="button" onClick={() => updateCartQty(c.key, 1)} className="w-6 h-6 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input value={voucherCode} onChange={(e) => setVoucherCode(e.target.value)} placeholder={t.commerce.voucherPlaceholder} className="flex-1 px-3 py-2 bg-white border border-[#252522]/15 text-xs" />
                  <button type="button" onClick={applyVoucher} className="px-4 py-2 bg-[#252522] text-[#F1E7D3] text-xs font-medium cursor-pointer">
                    {t.commerce.apply}
                  </button>
                </div>

                <div className="space-y-2 text-sm pt-3 border-t border-[#252522]/12">
                  <div className="flex justify-between"><span>{t.common.subtotal}</span><PriceText amountVnd={cartSubtotal} /></div>
                  {appliedDiscount > 0 && (
                    <div className="flex justify-between text-[#23483B]"><span>{t.common.discount}</span><span>-<PriceText amountVnd={appliedDiscount} /></span></div>
                  )}
                  <div className="flex justify-between"><span>{t.common.deliveryFee}</span><PriceText amountVnd={deliveryFee} /></div>
                  <div className="flex justify-between"><span>{t.common.tax}</span><PriceText amountVnd={taxAmount} /></div>
                  <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#252522]/15">
                    <span>{t.common.total}</span><PriceText amountVnd={total} className="text-[#23483B]" />
                  </div>
                </div>

                <button type="submit" disabled={busy} className="w-full py-3.5 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] disabled:opacity-50 cursor-pointer">
                  {busy ? 'Đang gửi đơn...' : t.commerce.placeOrder}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export const OrderTrackPage: React.FC = () => {
  const { toast } = useApp();
  const [code, setCode] = useState(() => new URLSearchParams(window.location.search).get('code') || 'MH-26000');
  const [order, setOrder] = useState<Order | null>(null);
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);

  const lookup = async (target: string) => {
    try {
      const res = await apiFetch<{ order: Order; kitchenTickets: KitchenTicket[] }>(`/api/orders/track/${encodeURIComponent(target.trim())}`);
      setOrder(res.order);
      setTickets(res.kitchenTickets);
    } catch (err) {
      setOrder(null);
      toast(err instanceof Error ? err.message : 'Không tìm thấy đơn.', 'error');
    }
  };

  useEffect(() => {
    if (code) lookup(code);
  }, []);

  const steps = ['pending', 'confirmed', 'preparing', 'ready', 'completed'];
  const currentIdx = order ? Math.max(0, steps.indexOf(order.status)) : 0;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Đồng bộ trực tiếp với Bếp (KDS)</p>
        <h1 className="font-serif-display text-4xl text-[#23483B] mt-2">Theo dõi trạng thái đơn hàng</h1>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); lookup(code); }} className="flex gap-3 max-w-md">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5951]" />
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mã đơn (vd: MH-26000)" className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#252522]/15 text-sm font-mono" />
        </div>
        <button type="submit" className="px-6 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
          Kiểm tra
        </button>
      </form>

      {order && (
        <div className="p-6 md:p-8 bg-white border border-[#252522]/12 space-y-6">
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <div className="font-mono text-lg font-semibold text-[#23483B]">{order.orderNumber}</div>
              <div className="text-xs text-[#5C5951]">{order.customerName} · {order.channel} · {order.createdAt.slice(0, 16).replace('T', ' ')}</div>
            </div>
            <span className="px-3 py-1 bg-[#F1E7D3] text-[#23483B] text-xs font-semibold uppercase tracking-wide">{order.status}</span>
          </div>

          {/* Progress Steps */}
          <div className="grid grid-cols-5 gap-2">
            {steps.map((s, idx) => (
              <div key={s} className={`pt-2 border-t-2 text-xs ${idx <= currentIdx ? 'border-[#23483B] text-[#23483B] font-semibold' : 'border-[#252522]/15 text-[#5C5951]'}`}>
                {s}
              </div>
            ))}
          </div>

          <div className="divide-y divide-[#252522]/10 border-t border-b border-[#252522]/10">
            {order.items.map((x) => (
              <div key={x.id} className="py-2.5 flex justify-between text-sm">
                <span>{x.name} × {x.qty}</span>
                <PriceText amountVnd={x.unitPrice * x.qty} />
              </div>
            ))}
          </div>

          <div className="flex justify-between font-semibold">
            <span>Tổng thanh toán</span>
            <PriceText amountVnd={order.totalAmount} className="text-[#23483B]" />
          </div>

          {tickets.length > 0 && (
            <div className="pt-4 border-t border-[#252522]/10 text-xs text-[#5C5951]">
              <strong>Phiếu bếp KDS liên kết:</strong> {tickets.map((t) => `${t.ticketNumber} (${t.station}: ${t.status})`).join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const GroupOrderPage: React.FC = () => {
  const { bootstrap, activeBranchId, toast } = useApp();
  const [hostName, setHostName] = useState('');
  const [joinToken, setJoinToken] = useState('');
  const [participant, setParticipant] = useState('');
  const [session, setSession] = useState<GroupOrderSession | null>(null);

  if (!bootstrap) return null;

  const createGroup = async () => {
    if (!hostName.trim()) return toast('Nhập tên trưởng nhóm.', 'error');
    try {
      const res = await apiFetch<{ session: GroupOrderSession }>('/api/group-sessions', {
        method: 'POST',
        body: JSON.stringify({ branchId: activeBranchId, hostName }),
      });
      setSession(res.session);
      setParticipant(hostName);
      toast(`Đã tạo phòng nhóm ${res.session.token}!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tạo nhóm.', 'error');
    }
  };

  const joinGroup = async () => {
    try {
      const res = await apiFetch<{ session: GroupOrderSession }>(`/api/group-sessions/${encodeURIComponent(joinToken)}`);
      setSession(res.session);
      toast(`Đã vào phòng ${res.session.token}`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không tìm thấy phòng.', 'error');
    }
  };

  const addItem = async (menuItemId: string) => {
    if (!session || !participant.trim()) return toast('Nhập tên thành viên trước.', 'error');
    try {
      const res = await apiFetch<{ session: GroupOrderSession }>(`/api/group-sessions/${session.token}/items`, {
        method: 'POST',
        body: JSON.stringify({ participantName: participant, menuItemId, qty: 1 }),
      });
      setSession(res.session);
      toast('Đã thêm món vào giỏ nhóm!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Shared Ordering Session</p>
        <h1 className="font-serif-display text-4xl text-[#23483B] mt-2 flex items-center gap-3">
          <Users className="w-8 h-8 text-[#B99A5B]" /> Đặt món theo nhóm
        </h1>
      </div>

      {!session ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-white border border-[#252522]/12 space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">Tạo phiên mới</h2>
            <input placeholder="Tên của bạn (Host)" value={hostName} onChange={(e) => setHostName(e.target.value)} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
            <button type="button" onClick={createGroup} className="w-full py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold cursor-pointer">
              Tạo mã phòng đặt nhóm
            </button>
          </div>
          <div className="p-6 bg-[#F1E7D3]/45 border border-[#252522]/12 space-y-4">
            <h2 className="font-serif-display text-2xl text-[#23483B]">Tham gia phòng có sẵn</h2>
            <input placeholder="Nhập mã phòng (vd: MHGRP-XXXXXX)" value={joinToken} onChange={(e) => setJoinToken(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#252522]/15 text-sm font-mono" />
            <button type="button" onClick={joinGroup} className="w-full py-3 bg-[#252522] text-[#F1E7D3] text-sm font-semibold cursor-pointer">
              Vào phòng
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-5 bg-[#23483B] text-[#F1E7D3] flex flex-wrap justify-between items-center gap-4">
            <div>
              <div className="text-xs text-[#D4BD89]">Mã chia sẻ (Hết hạn sau 4 giờ)</div>
              <div className="font-mono text-2xl text-white font-semibold">{session.token}</div>
            </div>
            <input value={participant} onChange={(e) => setParticipant(e.target.value)} placeholder="Tên bạn khi thêm món" className="px-3.5 py-2 text-sm text-[#252522] bg-[#FBF9F4]" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {bootstrap.menuItems.slice(0, 8).map((m) => (
                <div key={m.id} className="p-3 bg-white border border-[#252522]/10 flex items-center gap-3">
                  <div className="w-16 h-14 shrink-0 overflow-hidden bg-[#F1E7D3]"><HeritageImage src={m.imageUrl} alt={m.name} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate">{m.name}</div>
                    <PriceText amountVnd={m.price} className="text-xs text-[#23483B]" />
                    <button type="button" onClick={() => addItem(m.id)} className="block mt-1 text-xs underline text-[#78482F] cursor-pointer">+ Thêm cho {participant || 'nhóm'}</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-5 p-5 bg-[#F1E7D3]/45 border border-[#252522]/12 h-fit space-y-3">
              <h3 className="font-serif-display text-2xl text-[#23483B]">Giỏ nhóm ({session.items.length})</h3>
              {session.items.map((it) => (
                <div key={it.id} className="flex justify-between text-xs py-1.5 border-b border-[#252522]/10">
                  <span><strong>{it.participantName}:</strong> {it.name} ×{it.qty}</span>
                  <PriceText amountVnd={it.price * it.qty} />
                </div>
              ))}
              <div className="flex justify-between font-semibold pt-2">
                <span>Tổng cộng</span>
                <PriceText amountVnd={session.items.reduce((s, x) => s + x.price * x.qty, 0)} className="text-[#23483B]" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const QrTableOrderPage: React.FC<{ tableCode: string }> = ({ tableCode }) => {
  const { bootstrap, toast, addToCart, navigate } = useApp();
  if (!bootstrap) return null;
  const table = bootstrap.tablesPublic.find((t) => t.qrCode === tableCode) || bootstrap.tablesPublic[1];

  const sendRequest = async (type: 'waiter' | 'water' | 'utensils' | 'bill') => {
    try {
      await apiFetch('/api/table-requests', {
        method: 'POST',
        body: JSON.stringify({ tableId: table.id, branchId: table.branchId, type }),
      });
      toast(`Đã gửi yêu cầu (${type}) tới nhân viên phục vụ!`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi gửi yêu cầu.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 py-10 space-y-8">
      <div className="p-6 bg-[#23483B] text-[#F1E7D3] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <QrCode className="w-8 h-8 text-[#D4BD89]" />
          <div>
            <div className="text-xs text-[#D4BD89]">Gọi món tại bàn (QR Session)</div>
            <h1 className="font-serif-display text-3xl text-white">Bàn {table.code} · {table.zone}</h1>
          </div>
        </div>
        <button type="button" onClick={() => navigate('/order')} className="px-5 py-2.5 bg-[#B99A5B] text-[#1A221E] text-xs font-semibold cursor-pointer">
          Xem giỏ & Gửi bếp
        </button>
      </div>

      {/* Quick service buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'waiter', label: 'Gọi nhân viên' },
          { key: 'water', label: 'Thêm nước lọc' },
          { key: 'utensils', label: 'Chén / Đũa' },
          { key: 'bill', label: 'Yêu cầu thanh toán' },
        ].map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => sendRequest(btn.key as 'waiter' | 'water' | 'utensils' | 'bill')}
            className="py-3 px-3 bg-white border border-[#252522]/15 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F1E7D3] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-[#78482F]" /> {btn.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {bootstrap.menuItems.slice(0, 10).map((m) => (
          <div key={m.id} className="p-3 bg-white border border-[#252522]/10 flex gap-3 items-center">
            <div className="w-20 h-16 shrink-0 overflow-hidden bg-[#F1E7D3]"><HeritageImage src={m.imageUrl} alt={m.name} /></div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{m.name}</div>
              <PriceText amountVnd={m.price} className="text-xs text-[#23483B]" />
              <button type="button" onClick={() => addToCart(m)} className="mt-1.5 block px-3 py-1 bg-[#23483B] text-[#F1E7D3] text-[11px] font-medium cursor-pointer">
                + Chọn món
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
