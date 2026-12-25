import React, { useEffect, useState } from 'react';
import { MapPin, Clock, Phone, CheckCircle2, Gift, Award, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { Customer, EventInquiry, GiftCard, LoyaltyTransaction, Order, Promotion, Reservation } from '../../shared/types.ts';
import { HeritageImage, PriceText } from '../ui/Shared.tsx';

export const HeritagePage: React.FC = () => {
  const { bootstrap, addToCart } = useApp();
  if (!bootstrap) return null;
  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Khám phá văn hóa ẩm thực</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">
          8 vùng ẩm thực đặc trưng của Malaysia
        </h1>
        <p className="text-sm text-[#5C5951] mt-3 leading-relaxed">
          Mỗi bang và thương cảng của Malaysia sở hữu một di sản gia vị riêng biệt. Các bài viết giới thiệu nền tảng văn hóa chung và liên kết trực tiếp với những món hiện có trong thực đơn Malay House.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {bootstrap.culturalRegions.map((reg) => {
          const linked = reg.linkedMenuItemIds
            .map((id) => bootstrap.menuItems.find((m) => m.id === id))
            .filter((x): x is NonNullable<typeof x> => !!x);
          return (
            <article key={reg.id} className="pb-8 border-b border-[#252522]/12 flex flex-col">
              <div className="aspect-[16/10] overflow-hidden bg-[#F1E7D3]">
                <HeritageImage src={reg.imageUrl} alt={reg.name} />
              </div>
              <div className="text-xs text-[#78482F] mt-4">{reg.subtitle}</div>
              <h2 className="font-serif-display text-3xl text-[#23483B] mt-1">{reg.name}</h2>
              <p className="text-sm text-[#5C5951] mt-2 leading-relaxed">{reg.description}</p>
              <div className="text-xs text-[#252522]/80 mt-3">
                <strong>Nguyên liệu tiêu biểu:</strong> {reg.keyIngredients.join(' · ')}
              </div>
              {linked.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#252522]/10 space-y-2">
                  {linked.map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#252522]">{m.name}</span>
                      <button
                        type="button"
                        onClick={() => addToCart(m)}
                        className="text-[#23483B] font-semibold underline cursor-pointer"
                      >
                        Thêm món (<PriceText amountVnd={m.price} />)
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export const StoryPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-12">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Về Malay House</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">
          Modern Malaysian Heritage
        </h1>
      </div>
      <div className="aspect-[16/9] overflow-hidden bg-[#F1E7D3]">
        <HeritageImage src="/src/assets/images/hero_malay_house_1798194347602.jpg" alt="Không gian Malay House Concept" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-sm text-[#252522]/85 leading-relaxed">
        <div className="space-y-4">
          <h2 className="font-serif-display text-2xl text-[#23483B]">Triết lý ẩm thực</h2>
          <p>
            Chúng tôi lấy cảm hứng từ những bữa cơm gia đình Malaysia giàu gia vị rang chậm — sả, riềng, nghệ tươi, nước cốt dừa và đường thốt nốt Melaka. Mỗi món ăn được chuẩn hóa công thức nhằm giữ sự cân bằng giữa vị đậm đà nguyên bản và khẩu vị hiện đại.
          </p>
        </div>
        <div className="space-y-4">
          <h2 className="font-serif-display text-2xl text-[#23483B]">Minh bạch thông tin</h2>
          <p>
            Theo nguyên tắc thương hiệu, phiên bản trình diễn này không bịa đặt tiểu sử đầu bếp, giải thưởng, chứng nhận Halal chính thức hay đánh giá giả. Toàn bộ nội dung chính thức sẽ được cập nhật trực tiếp qua CMS Malay House 360 sau khi phê duyệt.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 pt-4">
        <button type="button" onClick={() => navigate('/menu')} className="px-6 py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-medium cursor-pointer">
          Khám phá thực đơn
        </button>
        <button type="button" onClick={() => navigate('/reservations')} className="px-6 py-3 border border-[#23483B] text-[#23483B] text-sm font-medium cursor-pointer">
          Đặt bàn ngay
        </button>
      </div>
    </div>
  );
};

export const EventsPage: React.FC = () => {
  const { bootstrap, activeBranchId, toast } = useApp();
  const [branchId, setBranchId] = useState(activeBranchId);
  const [eventType, setEventType] = useState('Private Heritage VIP Dinner');
  const [eventDate, setEventDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(14);
  const [budgetPerGuest, setBudgetPerGuest] = useState(550000);
  const [venuePreference, setVenuePreference] = useState('Phòng VIP riêng');
  const [companyName, setCompanyName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitted, setSubmitted] = useState<EventInquiry | null>(null);
  const [busy, setBusy] = useState(false);

  if (!bootstrap) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ inquiry: EventInquiry }>('/api/events/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          branchId,
          eventType,
          eventDate,
          guestCount,
          venuePreference,
          budgetPerGuest,
          companyName: companyName || undefined,
          customerName,
          customerPhone,
          customerEmail,
          specialRequests,
        }),
      });
      setSubmitted(res.inquiry);
      toast('Đã gửi yêu cầu tư vấn sự kiện!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi gửi yêu cầu.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 aspect-[16/10] overflow-hidden bg-[#23483B]">
          <HeritageImage src="/src/assets/images/private_dining_vip_1798194351371.jpg" alt="Phòng VIP & Sự kiện" />
        </div>
        <div className="lg:col-span-5 flex flex-col justify-center">
          <p className="text-xs tracking-[0.12em] text-[#78482F]">Private Dining · Events · Corporate</p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">
            Tiệc riêng & Sự kiện doanh nghiệp
          </h1>
          <p className="text-sm text-[#5C5951] mt-4 leading-relaxed">
            Quy trình quản lý khép kín: Tiếp nhận yêu cầu → Tư vấn → Báo giá → Phê duyệt → Đặt cọc → Tổ chức → Quyết toán. Yêu cầu gửi tại đây chỉ mang tính chất tư vấn, chưa phải lịch đặt đã xác nhận.
          </p>
        </div>
      </div>

      {/* Packages */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {bootstrap.eventPackages.map((pkg) => (
          <div key={pkg.id} className="p-6 bg-[#F1E7D3]/45 border border-[#252522]/10 flex flex-col">
            <div className="text-xs text-[#78482F]">{pkg.minGuests}–{pkg.maxGuests} khách</div>
            <h3 className="font-serif-display text-2xl text-[#23483B] mt-1">{pkg.name}</h3>
            <p className="text-xs text-[#5C5951] mt-2 flex-1">{pkg.description}</p>
            <ul className="mt-3 space-y-1 text-xs text-[#252522]/80">
              {pkg.highlights.map((h) => <li key={h}>· {h}</li>)}
            </ul>
            <div className="mt-4 pt-3 border-t border-[#252522]/10 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#23483B]"><PriceText amountVnd={pkg.pricePerGuest} /> / khách</span>
              <button
                type="button"
                onClick={() => {
                  setEventType(pkg.name);
                  setBudgetPerGuest(pkg.pricePerGuest);
                  setGuestCount(pkg.minGuests);
                }}
                className="text-xs font-semibold text-[#23483B] underline cursor-pointer"
              >
                Chọn gói này
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Inquiry Form / Printable Quote Preview */}
      {submitted ? (
        <div className="max-w-2xl mx-auto p-8 bg-white border border-[#252522]/12 space-y-4">
          <div className="flex items-center gap-2 text-[#23483B]">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="font-serif-display text-3xl font-semibold">Đã ghi nhận yêu cầu {submitted.code}</h2>
          </div>
          <p className="text-sm text-[#5C5951]">
            Trạng thái: <strong>Yêu cầu tư vấn (Chưa xác nhận đặt chỗ)</strong>. Bộ phận sự kiện trong Malay House 360 đã nhận hồ sơ của bạn.
          </p>
          <div className="py-4 border-y border-[#252522]/10 text-sm space-y-1.5">
            <div className="flex justify-between"><span>Loại sự kiện:</span><strong>{submitted.eventType}</strong></div>
            <div className="flex justify-between"><span>Ngày dự kiến:</span><span>{submitted.eventDate}</span></div>
            <div className="flex justify-between"><span>Số lượng khách:</span><span>{submitted.guestCount} khách</span></div>
            <div className="flex justify-between"><span>Dự toán tạm tính:</span><PriceText amountVnd={submitted.quotedTotal} className="font-semibold text-[#23483B]" /></div>
            <div className="flex justify-between"><span>Mức cọc dự kiến (30%):</span><PriceText amountVnd={submitted.depositAmount} /></div>
          </div>
          <div className="flex gap-3 no-print">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-[#252522]/20 text-xs font-medium cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> In dự toán
            </button>
            <button type="button" onClick={() => setSubmitted(null)} className="px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-medium cursor-pointer">
              Tạo yêu cầu khác
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="max-w-3xl mx-auto p-6 md:p-10 bg-white border border-[#252522]/12 space-y-5">
          <h2 className="font-serif-display text-3xl text-[#23483B]">Gửi yêu cầu lập báo giá sự kiện</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Chi nhánh</label>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm bg-white">
                {bootstrap.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Loại sự kiện / Gói</label>
              <input value={eventType} onChange={(e) => setEventType(e.target.value)} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngày dự kiến</label>
              <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Số khách dự kiến</label>
              <input type="number" min={4} max={250} value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ngân sách mỗi khách (VND)</label>
              <input type="number" min={200000} step={50000} value={budgetPerGuest} onChange={(e) => setBudgetPerGuest(Number(e.target.value))} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Khu vực mong muốn</label>
              <input value={venuePreference} onChange={(e) => setVenuePreference(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Họ tên người liên hệ *</label>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Số điện thoại *</label>
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} required className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Doanh nghiệp (nếu có)</label>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-2.5 border border-[#252522]/15 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Yêu cầu trang trí, âm thanh, thực đơn chay...</label>
            <textarea rows={3} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="w-full px-3 py-2 border border-[#252522]/15 text-sm" />
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-[#252522]/10">
            <div className="text-sm">
              Dự toán tạm tính: <PriceText amountVnd={guestCount * budgetPerGuest} className="font-semibold text-[#23483B]" />
            </div>
            <button type="submit" disabled={busy} className="px-7 py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] disabled:opacity-50 cursor-pointer">
              {busy ? 'Đang gửi...' : 'Gửi yêu cầu tư vấn'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export const RewardsPage: React.FC = () => {
  const { toast } = useApp();
  const [data, setData] = useState<{
    customer: Customer;
    orders: Order[];
    reservations: Reservation[];
    loyaltyTransactions: LoyaltyTransaction[];
    giftCards: GiftCard[];
    promotions: Promotion[];
  } | null>(null);

  useEffect(() => {
    apiFetch<typeof data>('/api/customer/me?customerId=cust-1')
      .then(setData)
      .catch((err) => toast(err.message, 'error'));
  }, [toast]);

  if (!data) {
    return <div className="max-w-5xl mx-auto px-5 py-16 text-sm text-[#5C5951]">Đang tải hồ sơ thành viên mẫu...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12 space-y-10">
      {/* Digital Member Card */}
      <div className="bg-[#23483B] text-[#F1E7D3] p-8 md:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-2">
          <div className="text-xs tracking-[0.14em] text-[#D4BD89] flex items-center gap-2">
            <Award className="w-4 h-4" /> MALAY HOUSE REWARDS (DEMO MEMBER)
          </div>
          <h1 className="font-serif-display text-4xl text-white">{data.customer.fullName}</h1>
          <div className="text-sm text-[#F1E7D3]/80 font-mono">{data.customer.code} · Hạng {data.customer.tier}</div>
        </div>
        <div className="md:col-span-5 md:text-right border-t md:border-t-0 md:border-l border-[#F1E7D3]/20 pt-6 md:pt-0 md:pl-8">
          <div className="text-xs text-[#D4BD89]">Số dư điểm khả dụng</div>
          <div className="font-serif-display text-5xl text-white tabular-nums mt-1">
            {data.customer.pointsBalance.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-[#F1E7D3]/70 mt-1">
            Tổng chi tiêu tích lũy: <PriceText amountVnd={data.customer.lifetimeSpend} />
          </div>
        </div>
      </div>

      {/* Points Ledger & Gift Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div>
          <h2 className="font-serif-display text-2xl text-[#23483B] mb-4">Sổ cái điểm thưởng</h2>
          <div className="divide-y divide-[#252522]/10 border-t border-b border-[#252522]/10">
            {data.loyaltyTransactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-[#252522]">{tx.note}</div>
                  <div className="text-xs text-[#5C5951]">{tx.referenceId} · {tx.createdAt.slice(0, 10)}</div>
                </div>
                <span className={`font-mono font-semibold tabular-nums ${tx.pointsDelta >= 0 ? 'text-[#23483B]' : 'text-[#991B1B]'}`}>
                  {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-serif-display text-2xl text-[#23483B] mb-4 flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#B99A5B]" /> Thẻ quà tặng điện tử
          </h2>
          <div className="space-y-3">
            {data.giftCards.map((gc) => (
              <div key={gc.id} className="p-4 bg-[#F1E7D3]/45 border border-[#252522]/10 flex items-center justify-between">
                <div>
                  <div className="font-mono text-sm font-semibold text-[#23483B]">{gc.code}</div>
                  <div className="text-xs text-[#5C5951]">Người nhận: {gc.recipientName}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#5C5951]">Còn lại</div>
                  <PriceText amountVnd={gc.balance} className="font-semibold text-[#23483B]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const JournalPage: React.FC = () => {
  const { bootstrap } = useApp();
  if (!bootstrap) return null;
  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12 space-y-10">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Malay House Journal</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">Câu chuyện gia vị & văn hóa</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {bootstrap.journalArticles.map((art) => (
          <article key={art.id} className="pb-8 border-b border-[#252522]/12">
            <div className="aspect-[16/10] overflow-hidden bg-[#F1E7D3]">
              <HeritageImage src={art.imageUrl} alt={art.title} />
            </div>
            <div className="text-xs text-[#78482F] mt-4">
              {art.category} · {art.publishedAt} · {art.readTimeMin} phút đọc
            </div>
            <h2 className="font-serif-display text-2xl md:text-3xl text-[#23483B] mt-1">{art.title}</h2>
            <p className="text-sm text-[#5C5951] mt-2 leading-relaxed">{art.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

export const LocationsPage: React.FC = () => {
  const { bootstrap, navigate } = useApp();
  if (!bootstrap) return null;
  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12 space-y-10">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Hệ thống chi nhánh (Địa chỉ minh họa)</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">Tìm Malay House gần bạn</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {bootstrap.branches.map((b) => (
          <div key={b.id} className="p-6 bg-white border border-[#252522]/12 flex flex-col gap-3">
            <div className="font-mono text-xs text-[#78482F]">{b.code}</div>
            <h2 className="font-serif-display text-2xl text-[#23483B]">{b.name}</h2>
            <p className="text-sm text-[#5C5951] flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /> {b.address}</p>
            <p className="text-sm text-[#5C5951] flex items-center gap-2"><Clock className="w-4 h-4 shrink-0" /> {b.openingHours}</p>
            <p className="text-sm text-[#5C5951] flex items-center gap-2"><Phone className="w-4 h-4 shrink-0" /> {b.phone}</p>
            <div className="text-xs text-[#252522]/70 pt-2 border-t border-[#252522]/10">
              Sức chứa: {b.seatingCapacity} chỗ · {b.vipRooms} phòng VIP · Giao hàng bán kính {b.deliveryRadiusKm}km
            </div>
            <button type="button" onClick={() => navigate('/reservations')} className="mt-2 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
              Đặt bàn chi nhánh này
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { toast } = useApp();
  const [form, setForm] = useState({ customerName: '', customerContact: '', category: 'inquiry', subject: '', message: '' });
  const [ticketNo, setTicketNo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ ticket: { ticketNo: string } }>('/api/support-tickets', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setTicketNo(res.ticket.ticketNo);
      toast('Đã tiếp nhận yêu cầu hỗ trợ!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi gửi tin.', 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Chăm sóc khách hàng</p>
        <h1 className="font-serif-display text-4xl text-[#23483B] mt-2">Liên hệ & Hỗ trợ</h1>
      </div>
      {ticketNo ? (
        <div className="p-8 bg-white border border-[#252522]/12 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-[#23483B] mx-auto" />
          <h2 className="font-serif-display text-2xl">Đã tạo phiếu hỗ trợ {ticketNo}</h2>
          <p className="text-sm text-[#5C5951]">Phiếu đã được chuyển trực tiếp vào trung tâm CSKH của Malay House 360.</p>
          <button type="button" onClick={() => setTicketNo(null)} className="px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs cursor-pointer">
            Gửi yêu cầu khác
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="p-6 md:p-8 bg-white border border-[#252522]/12 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input required placeholder="Họ và tên" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
            <input required placeholder="Số điện thoại hoặc Email" value={form.customerContact} onChange={(e) => setForm({ ...form, customerContact: e.target.value })} className="px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
          </div>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm bg-white">
            <option value="inquiry">Câu hỏi chung</option>
            <option value="reservation">Hỗ trợ đặt bàn</option>
            <option value="order">Hỗ trợ đơn hàng</option>
            <option value="event">Tư vấn tiệc / Sự kiện</option>
            <option value="complaint">Phản hồi dịch vụ</option>
          </select>
          <input required placeholder="Tiêu đề" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
          <textarea required rows={4} placeholder="Nội dung chi tiết..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3.5 py-2.5 border border-[#252522]/15 text-sm" />
          <button type="submit" className="px-7 py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold cursor-pointer">
            Gửi yêu cầu
          </button>
        </form>
      )}
    </div>
  );
};

export const PoliciesPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-6 text-sm text-[#252522]/85 leading-relaxed">
    <h1 className="font-serif-display text-4xl text-[#23483B]">Chính sách & Bảo mật (Bản Demo)</h1>
    <p><strong>1. Môi trường trình diễn:</strong> Mọi đơn hàng, lịch đặt bàn, thanh toán và hồ sơ thành viên trong ứng dụng này là dữ liệu minh họa nhằm mục đích đánh giá nền tảng.</p>
    <p><strong>2. Bảo vệ thông tin dị ứng:</strong> Nhà hàng xử lý đậu phộng, hải sản có vỏ, trứng và gluten trong cùng khu vực bếp. Khách hàng có dị ứng nghiêm trọng cần thông báo trực tiếp cho nhân viên.</p>
    <p><strong>3. Chứng nhận & Pháp lý:</strong> Bản demo không tuyên bố bất kỳ chứng nhận Halal, vệ sinh an toàn thực phẩm hay tuân thủ hóa đơn điện tử pháp định nào trước khi được cơ quan chuyên môn phê duyệt.</p>
  </div>
);
