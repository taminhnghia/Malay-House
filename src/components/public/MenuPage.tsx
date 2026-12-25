import React, { useMemo, useState } from 'react';
import { Search, Heart, Printer, X, Flame, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { pickText } from '../../shared/i18n.ts';
import type { MenuItem } from '../../shared/types.ts';
import { HeritageImage, PriceText } from '../ui/Shared.tsx';

export const MenuPage: React.FC = () => {
  const { bootstrap, lang, t, addToCart, favorites, toggleFavorite, navigate, route } = useApp();
  const [mode, setMode] = useState<'order' | 'editorial'>('order');
  const [activeCat, setActiveCat] = useState<string>(() => {
    const qIdx = route.indexOf('?');
    if (qIdx >= 0) {
      const cat = new URLSearchParams(route.slice(qIdx + 1)).get('cat');
      if (cat) return cat;
    }
    return 'all';
  });
  const [search, setSearch] = useState('');
  const [signatureOnly, setSignatureOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [dietFilter, setDietFilter] = useState<string>('all');
  const [maxSpice, setMaxSpice] = useState<number>(3);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedModIds, setSelectedModIds] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState('');

  const items = useMemo(() => {
    if (!bootstrap) return [];
    return bootstrap.menuItems.filter((item) => {
      if (activeCat !== 'all' && item.categoryId !== activeCat) return false;
      if (signatureOnly && !item.isSignature) return false;
      if (favoritesOnly && !favorites.includes(item.id)) return false;
      if (dietFilter !== 'all' && !item.dietary.includes(dietFilter)) return false;
      if (item.spiceLevel > maxSpice) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.name} ${pickText(item.displayName, lang)} ${pickText(item.description, lang)} ${item.originRegion || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bootstrap, activeCat, signatureOnly, favoritesOnly, favorites, dietFilter, maxSpice, search, lang]);

  if (!bootstrap) return null;

  const openDetail = (dish: MenuItem) => {
    setSelectedDish(dish);
    setSelectedVariantId(dish.variants[0]?.id || '');
    setSelectedModIds([]);
    setItemNote('');
  };

  const pairedDishes = selectedDish
    ? selectedDish.pairingIds
        .map((pid) => bootstrap.menuItems.find((m) => m.id === pid && m.isAvailable))
        .filter((x): x is MenuItem => !!x)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#252522]/12">
        <div>
          <p className="text-xs tracking-[0.12em] text-[#78482F]">Malay House · {bootstrap.menuItems.length} món ăn</p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#23483B] mt-2">{t.menu.title}</h1>
          <p className="text-sm text-[#5C5951] mt-2 max-w-xl">{t.menu.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 no-print">
          <div className="inline-flex border border-[#252522]/15 p-1 bg-[#F1E7D3]/40">
            <button
              type="button"
              onClick={() => setMode('order')}
              className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                mode === 'order' ? 'bg-[#23483B] text-[#F1E7D3]' : 'text-[#252522]'
              }`}
            >
              {t.menu.orderMode}
            </button>
            <button
              type="button"
              onClick={() => setMode('editorial')}
              className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                mode === 'editorial' ? 'bg-[#23483B] text-[#F1E7D3]' : 'text-[#252522]'
              }`}
            >
              {t.menu.editorialMode}
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#252522]/20 text-xs font-medium hover:bg-[#F1E7D3] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> {t.menu.printMenu}
          </button>
          <button
            type="button"
            onClick={() => navigate('/meal-builder')}
            className="px-4 py-2 bg-[#B99A5B] text-[#1A221E] text-xs font-semibold hover:bg-[#D4BD89] cursor-pointer"
          >
            {t.nav.mealBuilder}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="py-6 space-y-4 no-print">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#5C5951] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.menu.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#252522]/15 text-sm focus:border-[#23483B] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSignatureOnly((v) => !v)}
              className={`px-3.5 py-2 text-xs font-medium border cursor-pointer ${
                signatureOnly ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/15 text-[#252522] hover:bg-[#F1E7D3]'
              }`}
            >
              {t.menu.signatureOnly}
            </button>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`px-3.5 py-2 text-xs font-medium border inline-flex items-center gap-1 cursor-pointer ${
                favoritesOnly ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/15 text-[#252522] hover:bg-[#F1E7D3]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" /> {t.menu.favoritesOnly} ({favorites.length})
            </button>
            <select
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-[#252522]/15 focus:outline-none"
            >
              <option value="all">{t.menu.dietaryFilter}: {t.common.all}</option>
              <option value="vegetarian">Chay (Vegetarian)</option>
              <option value="vegan">Thuần chay (Vegan)</option>
              <option value="gluten_free">Không Gluten</option>
              <option value="no_pork">Không thịt heo</option>
            </select>
            <select
              value={maxSpice}
              onChange={(e) => setMaxSpice(Number(e.target.value))}
              className="px-3 py-2 text-xs bg-white border border-[#252522]/15 focus:outline-none"
            >
              <option value={3}>{t.menu.spicyFilter}: Tất cả</option>
              <option value={0}>Không cay</option>
              <option value={1}>Cay nhẹ (≤1)</option>
              <option value={2}>Cay vừa (≤2)</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
              activeCat === 'all' ? 'border-[#23483B] text-[#23483B] font-semibold' : 'border-transparent text-[#5C5951] hover:text-[#23483B]'
            }`}
          >
            {t.common.all}
          </button>
          {bootstrap.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                activeCat === cat.id ? 'border-[#23483B] text-[#23483B] font-semibold' : 'border-transparent text-[#5C5951] hover:text-[#23483B]'
              }`}
            >
              {pickText(cat.name, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Allergen transparency banner */}
      <div className="mb-8 px-4 py-3 bg-[#F1E7D3]/50 border border-[#252522]/10 text-xs text-[#5C5951] flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#78482F] shrink-0" />
        <span>{t.menu.allergenWarning}</span>
      </div>

      {/* Content */}
      {items.length === 0 ? (
        <div className="py-20 text-center text-sm text-[#5C5951]">
          Không tìm thấy món ăn phù hợp với bộ lọc hiện tại.
        </div>
      ) : mode === 'editorial' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
          {items.map((dish) => (
            <div
              key={dish.id}
              onClick={() => openDetail(dish)}
              className="flex items-start justify-between gap-6 pb-6 border-b border-[#252522]/12 cursor-pointer group"
            >
              <div className="flex-1">
                <div className="text-xs text-[#78482F] flex items-center gap-2">
                  <span>{dish.originRegion || 'Malaysia'}</span>
                  {dish.isSignature && <><span>·</span><span>Biểu tượng</span></>}
                  {dish.spiceLevel > 0 && (
                    <><span>·</span><span className="inline-flex items-center gap-0.5">{Array.from({ length: dish.spiceLevel }).map((_, idx) => <Flame key={idx} className="w-3 h-3 text-[#B45309]" />)}</span></>
                  )}
                </div>
                <h3 className="font-serif-display text-2xl font-semibold text-[#252522] group-hover:text-[#23483B] mt-0.5">
                  {pickText(dish.displayName, lang) || dish.name}
                </h3>
                <p className="text-sm text-[#5C5951] mt-1">{pickText(dish.description, lang)}</p>
              </div>
              <div className="text-right shrink-0">
                <PriceText amountVnd={dish.price} className="text-base font-semibold text-[#23483B]" />
                <div className="text-xs text-[#5C5951] mt-1">{dish.servingSize}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((dish) => {
            const isFav = favorites.includes(dish.id);
            return (
              <article key={dish.id} className="flex flex-col border-b border-[#252522]/12 pb-6 group">
                <div
                  onClick={() => openDetail(dish)}
                  className="relative aspect-[4/3] overflow-hidden bg-[#F1E7D3] cursor-pointer"
                >
                  <HeritageImage
                    src={dish.imageUrl}
                    alt={dish.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <button
                    type="button"
                    aria-label="Favorite"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(dish.id);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 bg-[#FBF9F4]/90 flex items-center justify-center cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-[#78482F] text-[#78482F]' : 'text-[#252522]'}`} />
                  </button>
                </div>

                <div className="pt-4 flex-1 flex flex-col">
                  <div className="text-xs text-[#78482F] flex items-center gap-2">
                    <span>{dish.originRegion || 'Malaysia'}</span>
                    <span>·</span>
                    <span>{dish.prepTimeMin} phút</span>
                    {!dish.isAvailable && <><span>·</span><span className="text-[#991B1B] font-semibold">{t.common.unavailable}</span></>}
                  </div>
                  <h3
                    onClick={() => openDetail(dish)}
                    className="font-serif-display text-2xl font-semibold text-[#252522] mt-1 cursor-pointer hover:text-[#23483B]"
                  >
                    {pickText(dish.displayName, lang) || dish.name}
                  </h3>
                  <p className="text-sm text-[#5C5951] mt-1.5 line-clamp-2 flex-1">
                    {pickText(dish.description, lang)}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <PriceText amountVnd={dish.price} className="text-base font-semibold text-[#23483B]" />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openDetail(dish)}
                        className="text-xs text-[#5C5951] hover:text-[#23483B] cursor-pointer"
                      >
                        Tùy chỉnh
                      </button>
                      <button
                        type="button"
                        disabled={!dish.isAvailable}
                        onClick={() => addToCart(dish)}
                        className="px-4 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-medium hover:bg-[#1A372D] disabled:opacity-40 cursor-pointer"
                      >
                        {t.common.addToCart}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Dish Detail & Customization Modal */}
      {selectedDish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedDish(null)} />
          <div className="relative bg-[#FBF9F4] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <button
              type="button"
              aria-label={t.common.close}
              onClick={() => setSelectedDish(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 bg-[#FBF9F4]/90 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="aspect-[16/9] overflow-hidden bg-[#F1E7D3]">
              <HeritageImage src={selectedDish.imageUrl} alt={selectedDish.name} />
            </div>
            <div className="p-6 md:p-8 space-y-5">
              <div>
                <div className="text-xs text-[#78482F]">
                  {selectedDish.sku} · {selectedDish.originRegion || 'Malaysia'} · {selectedDish.servingSize}
                </div>
                <h2 className="font-serif-display text-3xl font-semibold text-[#23483B] mt-1">
                  {pickText(selectedDish.displayName, lang) || selectedDish.name}
                </h2>
                <p className="text-sm text-[#5C5951] mt-2 leading-relaxed">{pickText(selectedDish.description, lang)}</p>
                {selectedDish.allergens.length > 0 && (
                  <p className="text-xs text-[#78482F] mt-2">
                    Dị nguyên có thể có: {selectedDish.allergens.join(', ')}
                  </p>
                )}
              </div>

              {selectedDish.variants.length > 1 && (
                <div>
                  <h4 className="text-xs font-semibold text-[#252522] mb-2">Phiên bản</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedDish.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-4 py-2 text-xs border cursor-pointer ${
                          selectedVariantId === v.id ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'border-[#252522]/20'
                        }`}
                      >
                        {v.name} {v.priceDelta > 0 && `(+${v.priceDelta.toLocaleString('vi-VN')}đ)`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedDish.modifiers.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-[#252522] mb-2">Tùy chọn thêm</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedDish.modifiers.map((m) => {
                      const active = selectedModIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setSelectedModIds((prev) =>
                              active ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                            )
                          }
                          className={`px-3.5 py-1.5 text-xs border cursor-pointer ${
                            active ? 'bg-[#F1E7D3] border-[#23483B] text-[#23483B] font-medium' : 'border-[#252522]/20'
                          }`}
                        >
                          {m.name} {m.priceDelta > 0 && `(+${m.priceDelta.toLocaleString('vi-VN')}đ)`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#252522] mb-1.5">Ghi chú cho bếp</label>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="Ví dụ: để riêng sốt sambal, ít ngọt..."
                  className="w-full px-3.5 py-2 bg-white border border-[#252522]/15 text-sm"
                />
              </div>

              {pairedDishes.length > 0 && (
                <div className="pt-4 border-t border-[#252522]/10">
                  <h4 className="text-xs font-semibold text-[#78482F] mb-3">{t.menu.pairingsTitle}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pairedDishes.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 p-3 bg-[#F1E7D3]/45">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{p.name}</div>
                          <PriceText amountVnd={p.price} className="text-xs text-[#23483B]" />
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(p)}
                          className="text-xs font-semibold text-[#23483B] underline shrink-0 cursor-pointer"
                        >
                          + Thêm
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#252522]/10 flex items-center justify-between gap-4">
                <PriceText
                  amountVnd={
                    selectedDish.price +
                    (selectedDish.variants.find((v) => v.id === selectedVariantId)?.priceDelta || 0) +
                    selectedModIds.reduce((s, id) => s + (selectedDish.modifiers.find((m) => m.id === id)?.priceDelta || 0), 0)
                  }
                  className="text-xl font-semibold text-[#23483B]"
                />
                <button
                  type="button"
                  disabled={!selectedDish.isAvailable}
                  onClick={() => {
                    addToCart(selectedDish, {
                      variantId: selectedVariantId,
                      modifierIds: selectedModIds,
                      note: itemNote || undefined,
                    });
                    setSelectedDish(null);
                  }}
                  className="px-7 py-3 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] cursor-pointer"
                >
                  {t.common.addToCart}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
