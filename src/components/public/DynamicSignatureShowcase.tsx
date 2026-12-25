import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Flame, Pause, Play, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { pickText } from '../../shared/i18n.ts';
import type { MenuCategory, MenuItem } from '../../shared/types.ts';
import { HeritageImage, PriceText } from '../ui/Shared.tsx';

interface Props {
  menuItems: MenuItem[];
  categories: MenuCategory[];
}

export const DynamicSignatureShowcase: React.FC<Props> = ({ menuItems, categories }) => {
  const { lang, t, navigate, addToCart } = useApp();
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const signaturePool = useMemo(() => {
    const sigs = menuItems.filter((m) => m.isSignature && m.isAvailable);
    return sigs.length > 0 ? sigs : menuItems.filter((m) => m.isAvailable).slice(0, 8);
  }, [menuItems]);

  const filterCats = useMemo(() => {
    const ids = new Set(signaturePool.map((m) => m.categoryId));
    return categories.filter((c) => ids.has(c.id)).slice(0, 4);
  }, [categories, signaturePool]);

  const filtered = useMemo(() => {
    if (selectedCat === 'all') return signaturePool;
    return signaturePool.filter((m) => m.categoryId === selectedCat);
  }, [signaturePool, selectedCat]);

  const spotlightItems = filtered.slice(0, 6);
  const safeIdx = spotlightItems.length > 0 ? activeIdx % spotlightItems.length : 0;
  const activeDish = spotlightItems[safeIdx];

  useEffect(() => {
    setActiveIdx(0);
  }, [selectedCat]);

  useEffect(() => {
    if (paused || spotlightItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % spotlightItems.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused, spotlightItems.length]);

  const marqueeItems = useMemo(() => {
    const base = signaturePool.slice(0, 8);
    return [...base, ...base];
  }, [signaturePool]);

  if (!activeDish) return null;

  const prevSlide = () => setActiveIdx((prev) => (prev - 1 + spotlightItems.length) % spotlightItems.length);
  const nextSlide = () => setActiveIdx((prev) => (prev + 1) % spotlightItems.length);

  return (
    <section
      className="bg-[#F1E7D3]/45 py-16 md:py-24 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        {/* Heading & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#78482F] font-medium uppercase">
              02. {t.menu.signatureOnly}
            </p>
            <h2 className="mt-2 font-serif-display text-4xl md:text-5xl text-[#23483B]">
              {t.home.signatureTitle}
            </h2>
            <p className="mt-2 text-sm text-[#5C5951] max-w-xl">{t.home.signatureSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5 border border-[#252522]/12 bg-white/70 p-1">
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCat === 'all'
                    ? 'bg-[#23483B] text-[#F1E7D3]'
                    : 'text-[#252522] hover:bg-[#F1E7D3]/60'
                }`}
              >
                {t.common.viewAll}
              </button>
              {filterCats.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCat === cat.id
                      ? 'bg-[#23483B] text-[#F1E7D3]'
                      : 'text-[#252522] hover:bg-[#F1E7D3]/60'
                  }`}
                >
                  {pickText(cat.name, lang)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#23483B] hover:text-[#78482F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.menu} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Spotlight Carousel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#252522]/10 shadow-sm overflow-hidden mb-10">
          <div className="lg:col-span-7 relative aspect-[4/3] lg:aspect-auto lg:min-h-[420px] bg-[#1A372D] overflow-hidden">
            <div key={activeDish.id} className="w-full h-full mh-fade-up">
              <HeritageImage
                src={activeDish.imageUrl}
                alt={pickText(activeDish.displayName, lang) || activeDish.name}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#162922]/55 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[#F1E7D3]">
              <div className="text-xs font-medium tracking-wider uppercase bg-[#1A372D]/85 backdrop-blur-sm px-3 py-1.5 border border-[#B99A5B]/40">
                {activeDish.originRegion || 'Malaysia'} · {String(safeIdx + 1).padStart(2, '0')} / {String(spotlightItems.length).padStart(2, '0')}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
                  onClick={() => setPaused((p) => !p)}
                  className="w-8 h-8 flex items-center justify-center bg-[#1A372D]/85 hover:bg-[#23483B] border border-[#F1E7D3]/25 cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  aria-label="Previous dish"
                  onClick={prevSlide}
                  className="w-8 h-8 flex items-center justify-center bg-[#1A372D]/85 hover:bg-[#23483B] border border-[#F1E7D3]/25 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next dish"
                  onClick={nextSlide}
                  className="w-8 h-8 flex items-center justify-center bg-[#1A372D]/85 hover:bg-[#23483B] border border-[#F1E7D3]/25 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div key={`copy-${activeDish.id}`} className="lg:col-span-5 p-7 md:p-10 flex flex-col justify-between mh-fade-up">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#78482F]">
                <span className="font-mono font-semibold">{activeDish.sku}</span>
                <span>·</span>
                <span>{activeDish.servingSize}</span>
                {activeDish.spiceLevel > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#9A3412]">
                    {Array.from({ length: activeDish.spiceLevel }).map((_, i) => (
                      <Flame key={i} className="w-3 h-3" />
                    ))}
                  </span>
                )}
              </div>

              <h3 className="mt-3 font-serif-display text-3xl md:text-4xl font-semibold text-[#23483B] leading-tight">
                {pickText(activeDish.displayName, lang) || activeDish.name}
              </h3>

              <p className="mt-4 text-sm md:text-base text-[#5C5951] leading-relaxed">
                {pickText(activeDish.description, lang)}
              </p>

              {activeDish.dietary.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {activeDish.dietary.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 bg-[#F1E7D3] text-[#23483B] border border-[#23483B]/15"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-[#252522]/10 space-y-5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#5C5951]">Chef's Selection</div>
                  <PriceText amountVnd={activeDish.price} className="text-2xl font-semibold text-[#23483B]" />
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(activeDish)}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold hover:bg-[#1A372D] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t.common.addToCart}
                </button>
              </div>

              {/* Slide Progress Bars */}
              <div className="flex items-center gap-2">
                {spotlightItems.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Xem ${item.name}`}
                    onClick={() => setActiveIdx(idx)}
                    className={`h-1 flex-1 transition-all cursor-pointer ${
                      idx === safeIdx ? 'bg-[#B99A5B]' : 'bg-[#252522]/12 hover:bg-[#252522]/30'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Animated Dish Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {spotlightItems.map((dish, idx) => (
            <article
              key={`${selectedCat}-${dish.id}`}
              style={{ animationDelay: `${idx * 65}ms` }}
              className={`group flex flex-col mh-fade-up border transition-colors bg-white/80 ${
                idx === safeIdx ? 'border-[#B99A5B]' : 'border-[#252522]/8 hover:border-[#23483B]/35'
              }`}
            >
              <div
                onClick={() => setActiveIdx(idx)}
                className="aspect-[4/3] overflow-hidden bg-[#23483B]/10 cursor-pointer relative"
              >
                <HeritageImage
                  src={dish.imageUrl}
                  alt={dish.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                />
                {idx === safeIdx && (
                  <span className="absolute top-3 left-3 text-[11px] font-medium px-2 py-0.5 bg-[#23483B] text-[#F1E7D3]">
                    Đang nổi bật
                  </span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-[#78482F] flex items-center gap-2">
                  <span>{dish.originRegion || 'Malaysia'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dish.servingSize}</span>
                </div>
                <h3
                  onClick={() => navigate(`/menu?cat=${dish.categoryId}`)}
                  className="mt-1.5 font-serif-display text-2xl font-semibold text-[#252522] hover:text-[#23483B] cursor-pointer"
                >
                  {pickText(dish.displayName, lang) || dish.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#5C5951] line-clamp-2 flex-1">
                  {pickText(dish.description, lang)}
                </p>
                <div className="mt-4 pt-3 border-t border-[#252522]/10 flex items-center justify-between">
                  <PriceText amountVnd={dish.price} className="text-base font-semibold text-[#23483B]" />
                  <button
                    type="button"
                    onClick={() => addToCart(dish)}
                    className="text-xs font-semibold text-[#23483B] border-b border-[#B99A5B] pb-0.5 hover:text-[#78482F] cursor-pointer"
                  >
                    {t.common.addToCart}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Smooth Infinite Culinary Marquee Strip (pauses on hover) */}
      <div className="mt-14 pt-6 border-y border-[#252522]/10 bg-[#23483B] text-[#F1E7D3] mh-marquee-wrap overflow-hidden">
        <div className="mh-marquee-track pb-6 gap-6 items-center">
          {marqueeItems.map((dish, i) => (
            <button
              key={`${dish.id}-${i}`}
              type="button"
              onClick={() => addToCart(dish)}
              className="flex items-center gap-3 shrink-0 pr-6 border-r border-[#F1E7D3]/15 hover:text-[#D4BD89] transition-colors cursor-pointer group"
            >
              <img
                src={dish.imageUrl}
                alt={dish.name}
                loading="lazy"
                decoding="async"
                className="w-11 h-11 object-cover border border-[#B99A5B]/50 shrink-0 transition-transform duration-300 group-hover:scale-105"
              />
              <div className="text-left">
                <div className="font-serif-display text-lg leading-tight whitespace-nowrap">
                  {pickText(dish.displayName, lang) || dish.name}
                </div>
                <div className="text-[11px] text-[#D4BD89] tabular-nums whitespace-nowrap">
                  {dish.originRegion || 'Malaysia'} · <PriceText amountVnd={dish.price} />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
