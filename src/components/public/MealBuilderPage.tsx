import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ShoppingBag, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import type { MenuItem } from '../../shared/types.ts';
import { HeritageImage, PriceText } from '../ui/Shared.tsx';

export const MealBuilderPage: React.FC = () => {
  const { bootstrap, addToCart, navigate, toast } = useApp();
  const [guests, setGuests] = useState(4);
  const [budgetPerGuest, setBudgetPerGuest] = useState(280000);
  const [occasion, setOccasion] = useState('Gia đình sum vầy');
  const [maxSpice, setMaxSpice] = useState(2);
  const [diet, setDiet] = useState<'any' | 'vegetarian' | 'no_pork' | 'gluten_free'>('any');
  const [excludeAllergens, setExcludeAllergens] = useState<string[]>([]);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const toggleAllergen = (a: string) => {
    setExcludeAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const recommendation = useMemo(() => {
    if (!bootstrap) return [];
    const eligible = bootstrap.menuItems.filter((m) => {
      if (!m.isAvailable || m.courseType === 'combo') return false;
      if (m.spiceLevel > maxSpice) return false;
      if (diet !== 'any' && !m.dietary.includes(diet)) return false;
      if (excludeAllergens.some((a) => m.allergens.includes(a))) return false;
      return true;
    });

    const pickBy = (course: MenuItem['courseType'], count: number) => {
      const pool = eligible
        .filter((x) => x.courseType === course)
        .sort((a, b) => ((a.soldCount90d + shuffleSeed * 37) % 100) - ((b.soldCount90d + shuffleSeed * 37) % 100));
      return pool.slice(0, count);
    };

    const budgetTotal = guests * budgetPerGuest;
    const plan: Array<{ item: MenuItem; qty: number; label: string }> = [];

    const apps = pickBy('appetizer', Math.min(2, Math.max(1, Math.floor(guests / 2))));
    apps.forEach((item) => plan.push({ item, qty: 1, label: 'Khai vị' }));

    const mainsCount = Math.min(3, Math.max(1, Math.ceil(guests / 2)));
    const mains = pickBy('main', mainsCount);
    mains.forEach((item) => plan.push({ item, qty: 1, label: 'Món chính' }));

    const sides = pickBy('side', 1);
    sides.forEach((item) => plan.push({ item, qty: 1, label: 'Rau & Ăn kèm' }));

    const drinks = pickBy('beverage', 1);
    drinks.forEach((item) => plan.push({ item, qty: guests, label: 'Thức uống' }));

    const desserts = pickBy('dessert', 1);
    desserts.forEach((item) => plan.push({ item, qty: Math.max(1, Math.floor(guests / 2)), label: 'Tráng miệng' }));

    // Trim if exceeds budget significantly
    while (
      plan.length > 2 &&
      plan.reduce((s, p) => s + p.item.price * p.qty, 0) > budgetTotal * 1.15
    ) {
      const removableIdx = plan.findIndex((p) => p.label === 'Tráng miệng' || p.label === 'Rau & Ăn kèm');
      if (removableIdx >= 0) plan.splice(removableIdx, 1);
      else break;
    }

    return plan;
  }, [bootstrap, guests, budgetPerGuest, maxSpice, diet, excludeAllergens, shuffleSeed]);

  if (!bootstrap) return null;

  const totalCost = recommendation.reduce((s, r) => s + r.item.price * r.qty, 0);
  const perPerson = guests > 0 ? Math.round(totalCost / guests) : 0;

  const addAllToCart = () => {
    recommendation.forEach((r) => addToCart(r.item, { qty: r.qty }));
    toast(`Đã thêm ${recommendation.length} món từ gợi ý vào giỏ hàng!`, 'success');
    navigate('/order');
  };

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs tracking-[0.12em] text-[#78482F]">Smart Meal Builder</p>
        <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">
          Gợi ý mâm ẩm thực Malaysia theo khẩu vị
        </h1>
        <p className="text-sm text-[#5C5951] mt-2">
          Tự động tính toán dựa trên giá niêm yết thực tế, số lượng khách, độ cay và loại trừ dị nguyên.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Input panel */}
        <div className="lg:col-span-4 space-y-5 p-6 bg-white border border-[#252522]/12 h-fit">
          <div>
            <label className="block text-xs font-semibold mb-1">Số lượng khách ({guests})</label>
            <input type="range" min={1} max={12} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full accent-[#23483B]" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Ngân sách mỗi khách: <PriceText amountVnd={budgetPerGuest} className="text-[#23483B]" />
            </label>
            <input type="range" min={150000} max={700000} step={25000} value={budgetPerGuest} onChange={(e) => setBudgetPerGuest(Number(e.target.value))} className="w-full accent-[#23483B]" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Dịp dùng bữa</label>
            <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="w-full px-3 py-2 border border-[#252522]/15 text-sm bg-white">
              <option>Gia đình sum vầy</option>
              <option>Bữa trưa doanh nghiệp</option>
              <option>Hẹn hò / Kỷ niệm</option>
              <option>Tiệc nhóm bạn</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Chế độ ăn</label>
            <select value={diet} onChange={(e) => setDiet(e.target.value as typeof diet)} className="w-full px-3 py-2 border border-[#252522]/15 text-sm bg-white">
              <option value="any">Linh hoạt</option>
              <option value="vegetarian">Chay (Vegetarian)</option>
              <option value="gluten_free">Không Gluten</option>
              <option value="no_pork">Không thịt heo</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Mức cay tối đa</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setMaxSpice(lvl)}
                  className={`py-2 text-xs border cursor-pointer ${maxSpice === lvl ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/15'}`}
                >
                  {lvl === 0 ? 'Không' : `≤${lvl}`}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-2">Loại trừ dị nguyên</label>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'peanuts', label: 'Đậu phộng' },
                { key: 'shellfish', label: 'Hải sản vỏ' },
                { key: 'fish', label: 'Cá' },
                { key: 'dairy', label: 'Sữa' },
                { key: 'egg', label: 'Trứng' },
              ].map((al) => {
                const active = excludeAllergens.includes(al.key);
                return (
                  <button
                    key={al.key}
                    type="button"
                    onClick={() => toggleAllergen(al.key)}
                    className={`px-3 py-1.5 text-xs border inline-flex items-center gap-1 cursor-pointer ${
                      active ? 'bg-[#78482F] text-white border-[#78482F]' : 'border-[#252522]/15'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />} {al.label}
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="w-full py-2.5 border border-[#23483B] text-[#23483B] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#F1E7D3] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Đổi gợi ý món khác
          </button>
        </div>

        {/* Output Plan */}
        <div className="lg:col-span-8 space-y-6">
          <div className="px-4 py-3 bg-[#F1E7D3]/55 border border-[#252522]/10 text-xs text-[#5C5951] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#78482F] shrink-0" />
            <span>
              Hệ thống đã lọc theo dị nguyên chọn trước, tuy nhiên không cam kết tuyệt đối không có vết lây nhiễm chéo trong bếp.
            </span>
          </div>

          {recommendation.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#5C5951] border border-[#252522]/10 bg-white">
              Không tìm thấy tổ hợp món phù hợp với bộ lọc quá khắt khe. Hãy nới rộng chế độ ăn hoặc dị nguyên.
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#252522]/12 border-t border-b border-[#252522]/12">
                {recommendation.map((entry, idx) => (
                  <div key={`${entry.item.id}-${idx}`} className="py-4 flex items-center gap-4">
                    <div className="w-20 h-16 shrink-0 overflow-hidden bg-[#F1E7D3]">
                      <HeritageImage src={entry.item.imageUrl} alt={entry.item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-[#78482F]">{entry.label} · SL: {entry.qty}</div>
                      <h3 className="font-serif-display text-xl font-semibold text-[#252522] truncate">{entry.item.name}</h3>
                    </div>
                    <PriceText amountVnd={entry.item.price * entry.qty} className="font-semibold text-[#23483B] shrink-0" />
                  </div>
                ))}
              </div>

              <div className="p-6 bg-[#23483B] text-[#F1E7D3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#D4BD89]">Dự toán trọn mâm · {occasion}</div>
                  <div className="font-serif-display text-3xl text-white mt-0.5">
                    <PriceText amountVnd={totalCost} />
                  </div>
                  <div className="text-xs text-[#F1E7D3]/75 mt-1">
                    Trung bình <PriceText amountVnd={perPerson} /> / khách ({guests} khách)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addAllToCart}
                  className="px-6 py-3.5 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" /> Thêm trọn bộ vào giỏ
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
