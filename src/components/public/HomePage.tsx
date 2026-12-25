import React from 'react';
import { ArrowRight, MapPin, Clock, Phone, UtensilsCrossed, ShoppingBag, Users, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { pickText } from '../../shared/i18n.ts';
import { HeritageDivider, HeritageImage, PriceText } from '../ui/Shared.tsx';

export const HomePage: React.FC = () => {
  const { bootstrap, lang, t, navigate, addToCart } = useApp();
  if (!bootstrap) return null;

  const { cms, menuItems, categories, culturalRegions, eventPackages, promotions, branches } = bootstrap;
  const signatures = menuItems.filter((m) => m.isSignature && m.isAvailable).slice(0, 6);
  const enabledSections = [...cms.homepageSections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'hero':
        return (
          <section key="hero" className="relative min-h-[76vh] md:min-h-[82vh] flex items-end overflow-hidden bg-[#1A372D]">
            <div className="absolute inset-0">
              <HeritageImage
                src={cms.heroImageUrl}
                alt="Malay House Dining Room"
                loading="eager"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#162922]/90 via-[#162922]/45 to-[#162922]/25" />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto w-full px-5 md:px-8 py-14 md:py-20">
              <div className="max-w-2xl text-[#F1E7D3]">
                <p className="text-xs md:text-sm tracking-[0.14em] text-[#D4BD89] mb-4">
                  {pickText(cms.tagline, lang)} · {t.common.conceptImagery}
                </p>
                <h1 className="font-serif-display text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[1.06] font-semibold text-balance text-white">
                  {pickText(cms.heroHeadline, lang)}
                </h1>
                <p className="mt-5 text-base md:text-lg text-[#F1E7D3]/88 leading-relaxed max-w-xl">
                  {pickText(cms.heroSubheadline, lang)}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/reservations')}
                    className="px-7 py-3.5 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.nav.bookTable}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/menu')}
                    className="px-7 py-3.5 border border-[#F1E7D3]/60 text-[#F1E7D3] text-sm font-medium hover:bg-[#F1E7D3]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.home.exploreMenu}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/order')}
                    className="text-sm text-[#D4BD89] hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.nav.orderNow}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );

      case 'quick_actions':
        return (
          <section key="quick_actions" className="bg-[#F1E7D3]/55 border-b border-[#252522]/10">
            <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#252522]/10">
              {[
                { label: t.home.quickDineIn, sub: 'Xác nhận bàn trống tức thì', path: '/reservations', icon: UtensilsCrossed, show: cms.businessLines.dine_in },
                { label: t.home.quickDelivery, sub: 'Giao nóng & Tự đến lấy', path: '/order', icon: ShoppingBag, show: cms.businessLines.delivery || cms.businessLines.takeaway },
                { label: t.home.quickMealBuilder, sub: 'Gợi ý mâm theo ngân sách', path: '/meal-builder', icon: Sparkles, show: true },
                { label: t.home.quickEvents, sub: 'VIP, Gia đình & Doanh nghiệp', path: '/events', icon: Users, show: cms.businessLines.events || cms.businessLines.private_dining },
              ]
                .filter((a) => a.show)
                .map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.path}
                      type="button"
                      onClick={() => navigate(action.path)}
                      className="py-6 px-4 md:px-6 text-left hover:bg-[#F1E7D3] transition-colors flex items-start gap-3.5 cursor-pointer"
                    >
                      <Icon className="w-5 h-5 text-[#23483B] mt-0.5 shrink-0" strokeWidth={1.6} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#252522]">{action.label}</div>
                        <div className="text-xs text-[#5C5951] mt-1">{action.sub}</div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </section>
        );

      case 'brand_story':
        return (
          <section key="brand_story" className="max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center">
                <p className="text-xs tracking-[0.12em] text-[#78482F] font-medium">
                  01. {t.nav.story}
                </p>
                <h2 className="mt-3 font-serif-display text-4xl md:text-5xl text-[#23483B] leading-[1.1] text-balance">
                  {t.home.storyTitle}
                </h2>
                <p className="mt-6 text-base text-[#252522]/80 leading-relaxed">
                  {t.home.storyLead}
                </p>
                <p className="mt-4 text-sm text-[#5C5951] leading-relaxed">
                  Không gian kết hợp tường xanh lục trầm (#23483B), gỗ teak tự nhiên, chi tiết mây tre đan và ánh sáng ấm dịu. Chúng tôi giữ nguyên tôn chỉ hiếu khách và chỉ công bố những thông tin, công thức cùng chứng nhận đã được phê duyệt.
                </p>
                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => navigate('/story')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#23483B] border-b border-[#B99A5B] pb-1 hover:text-[#78482F] cursor-pointer"
                  >
                    {t.common.learnMore}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[420px] overflow-hidden bg-[#F1E7D3]">
                <HeritageImage
                  src="/src/assets/images/dish_satay_teh_tarik_1798194352768.jpg"
                  alt="Satay và Teh Tarik truyền thống Malaysia"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>
        );

      case 'signature_dishes':
        return (
          <section key="signature_dishes" className="bg-[#F1E7D3]/45 py-20 md:py-24">
            <div className="max-w-7xl mx-auto px-5 md:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
                <div>
                  <p className="text-xs tracking-[0.12em] text-[#78482F] font-medium">
                    02. {t.menu.signatureOnly}
                  </p>
                  <h2 className="mt-2 font-serif-display text-4xl md:text-5xl text-[#23483B]">
                    {t.home.signatureTitle}
                  </h2>
                  <p className="mt-2 text-sm text-[#5C5951] max-w-xl">{t.home.signatureSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#23483B] hover:text-[#78482F] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.common.viewAll} <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                {signatures.map((dish) => (
                  <article key={dish.id} className="group flex flex-col">
                    <div
                      onClick={() => navigate('/menu')}
                      className="aspect-[4/3] overflow-hidden bg-[#23483B]/10 cursor-pointer"
                    >
                      <HeritageImage
                        src={dish.imageUrl}
                        alt={dish.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="pt-4 flex-1 flex flex-col">
                      <div className="text-xs text-[#78482F] flex items-center gap-2">
                        <span>{dish.originRegion || 'Malaysia'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{dish.servingSize}</span>
                      </div>
                      <h3 className="mt-1.5 font-serif-display text-2xl font-semibold text-[#252522]">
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
          </section>
        );

      case 'menu_categories':
        return (
          <section key="menu_categories" className="max-w-7xl mx-auto px-5 md:px-8 py-20">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs tracking-[0.12em] text-[#78482F] font-medium">03. {t.nav.menu}</p>
              <h2 className="mt-2 font-serif-display text-4xl text-[#23483B]">{t.home.categoriesTitle}</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
              {categories.slice(0, 10).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/menu?cat=${cat.id}`)}
                  className="text-left pb-4 border-b border-[#252522]/15 hover:border-[#B99A5B] transition-colors group cursor-pointer"
                >
                  <div className="text-xs text-[#78482F] tabular-nums">0{cat.sortOrder > 9 ? '' : ''}{cat.sortOrder}</div>
                  <div className="mt-1 font-serif-display text-xl font-semibold text-[#252522] group-hover:text-[#23483B]">
                    {pickText(cat.name, lang)}
                  </div>
                  <p className="mt-1 text-xs text-[#5C5951] line-clamp-2">{pickText(cat.description, lang)}</p>
                </button>
              ))}
            </div>
          </section>
        );

      case 'atmosphere_vip':
        return (
          <section key="atmosphere_vip" className="bg-[#23483B] text-[#F1E7D3] py-20 md:py-24">
            <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <div className="lg:col-span-7 aspect-[16/10] overflow-hidden">
                <HeritageImage
                  src="/src/assets/images/private_dining_vip_1798194351371.jpg"
                  alt="Phòng VIP riêng tư Malay House"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-5 flex flex-col justify-center">
                <p className="text-xs tracking-[0.12em] text-[#D4BD89]">
                  04. {t.common.conceptImagery}
                </p>
                <h2 className="mt-3 font-serif-display text-4xl md:text-5xl text-white leading-[1.1]">
                  {t.home.vipTitle}
                </h2>
                <p className="mt-5 text-sm md:text-base text-[#F1E7D3]/82 leading-relaxed">
                  {t.home.vipDesc}
                </p>
                <div className="mt-6 grid grid-cols-2 gap-6 pt-6 border-t border-[#F1E7D3]/15">
                  <div>
                    <div className="font-serif-display text-3xl text-[#D4BD89] tabular-nums">8 – 16</div>
                    <div className="text-xs text-[#F1E7D3]/70 mt-1">Sức chứa phòng VIP riêng</div>
                  </div>
                  <div>
                    <div className="font-serif-display text-3xl text-[#D4BD89] tabular-nums">3</div>
                    <div className="text-xs text-[#F1E7D3]/70 mt-1">Chi nhánh mẫu hoạt động</div>
                  </div>
                </div>
                <div className="mt-8 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/events')}
                    className="px-6 py-3 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] cursor-pointer"
                  >
                    Đặt phòng VIP & Sự kiện
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/reservations')}
                    className="px-6 py-3 border border-[#F1E7D3]/45 text-[#F1E7D3] text-sm hover:bg-[#F1E7D3]/10 cursor-pointer"
                  >
                    {t.nav.bookTable}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );

      case 'cultural_discovery':
        return (
          <section key="cultural_discovery" className="max-w-7xl mx-auto px-5 md:px-8 py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs tracking-[0.12em] text-[#78482F] font-medium">05. {t.nav.heritage}</p>
                <h2 className="mt-2 font-serif-display text-4xl text-[#23483B]">{t.home.heritageTitle}</h2>
                <p className="mt-2 text-sm text-[#5C5951]">{t.home.heritageDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/heritage')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#23483B] cursor-pointer"
              >
                {t.common.viewAll} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {culturalRegions.slice(0, 4).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => navigate('/heritage')}
                  className="text-left group cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F1E7D3]">
                    <HeritageImage src={r.imageUrl} alt={r.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                  </div>
                  <div className="mt-3 text-xs text-[#78482F]">{r.signatureTradition}</div>
                  <div className="font-serif-display text-2xl font-semibold text-[#252522] mt-0.5">{r.name}</div>
                  <p className="text-xs text-[#5C5951] mt-1 line-clamp-2">{r.description}</p>
                </button>
              ))}
            </div>
          </section>
        );

      case 'services_events':
        return (
          <section key="services_events" className="bg-[#F1E7D3]/35 py-16">
            <div className="max-w-7xl mx-auto px-5 md:px-8">
              <HeritageDivider className="mb-12" />
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <h2 className="font-serif-display text-4xl text-[#23483B]">{t.home.eventsTitle}</h2>
                <button type="button" onClick={() => navigate('/events')} className="text-sm font-semibold text-[#23483B] cursor-pointer">
                  Lập kế hoạch sự kiện →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {eventPackages.slice(0, 3).map((pkg) => (
                  <div key={pkg.id} className="pb-6 border-b border-[#252522]/15 flex flex-col">
                    <div className="text-xs text-[#78482F]">{pkg.minGuests}–{pkg.maxGuests} {t.common.guests}</div>
                    <h3 className="font-serif-display text-2xl font-semibold text-[#252522] mt-1">{pkg.name}</h3>
                    <p className="text-sm text-[#5C5951] mt-2 flex-1">{pkg.description}</p>
                    <div className="mt-4 flex items-baseline justify-between">
                      <div>
                        <PriceText amountVnd={pkg.pricePerGuest} className="text-base font-semibold text-[#23483B]" />
                        <span className="text-xs text-[#5C5951] ml-1">{t.common.perGuest}</span>
                      </div>
                      <button type="button" onClick={() => navigate('/events')} className="text-xs font-semibold text-[#23483B] underline cursor-pointer">
                        Gửi yêu cầu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'promotions':
        return (
          <section key="promotions" className="max-w-7xl mx-auto px-5 md:px-8 py-16">
            <h2 className="font-serif-display text-3xl text-[#23483B] mb-8">{t.home.promoTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {promotions.slice(0, 3).map((p) => (
                <div key={p.id} className="p-6 bg-[#F1E7D3]/50 border border-[#252522]/10 flex flex-col">
                  <div className="font-mono text-xs font-semibold text-[#78482F]">{p.code}</div>
                  <h3 className="font-serif-display text-2xl text-[#23483B] mt-1">{p.title}</h3>
                  <p className="text-sm text-[#5C5951] mt-2 flex-1">{p.description}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/order')}
                    className="mt-4 self-start text-xs font-semibold text-[#23483B] border-b border-[#B99A5B] pb-0.5 cursor-pointer"
                  >
                    Áp dụng khi đặt món
                  </button>
                </div>
              ))}
            </div>
          </section>
        );

      case 'membership':
        return (
          <section key="membership" className="max-w-7xl mx-auto px-5 md:px-8 py-14">
            <div className="bg-[#252522] text-[#F1E7D3] p-8 md:p-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-8">
                <p className="text-xs tracking-[0.14em] text-[#D4BD89]">Malay House Rewards</p>
                <h2 className="mt-2 font-serif-display text-4xl text-white">{t.home.rewardsTitle}</h2>
                <p className="mt-3 text-sm md:text-base text-[#F1E7D3]/80 max-w-xl">{t.home.rewardsDesc}</p>
                <p className="mt-4 text-xs text-[#D4BD89]">
                  Hạng thẻ: Member · Silver · Gold · Platinum · Royal (Sổ cái điểm minh bạch)
                </p>
              </div>
              <div className="md:col-span-4 md:text-right">
                <button
                  type="button"
                  onClick={() => navigate('/rewards')}
                  className="px-7 py-3.5 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] cursor-pointer"
                >
                  Xem thẻ thành viên
                </button>
              </div>
            </div>
          </section>
        );

      case 'gallery':
        return (
          <section key="gallery" className="max-w-7xl mx-auto px-5 md:px-8 py-16">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="font-serif-display text-4xl text-[#23483B]">{t.home.galleryTitle}</h2>
                <p className="text-xs text-[#5C5951] mt-1">{t.common.conceptImagery}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { src: '/src/assets/images/dish_nasi_lemak_royal_1798194350344.jpg', alt: 'Nasi Lemak Royal' },
                { src: '/src/assets/images/dish_char_kway_teow_1798194350562.jpg', alt: 'Penang Char Kway Teow' },
                { src: '/src/assets/images/dish_laksa_sarawak_1798194352499.jpg', alt: 'Sarawak Laksa' },
                { src: '/src/assets/images/dish_satay_teh_tarik_1798194352768.jpg', alt: 'Satay & Teh Tarik' },
              ].map((g) => (
                <div key={g.alt} className="aspect-[4/3] overflow-hidden bg-[#F1E7D3]">
                  <HeritageImage src={g.src} alt={g.alt} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </section>
        );

      case 'locations_cta':
        return (
          <section key="locations_cta" className="max-w-7xl mx-auto px-5 md:px-8 py-16">
            <div className="bg-[#F1E7D3]/50 border border-[#252522]/10 p-6 mb-14 text-sm text-[#252522]/80">
              <strong className="text-[#23483B]">{t.home.demoNoticeTitle}: </strong>
              {t.home.demoNoticeBody}
            </div>

            <h2 className="font-serif-display text-4xl text-[#23483B] mb-8">{t.home.locationsTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-16 border-b border-[#252522]/12">
              {branches.map((b) => (
                <div key={b.id} className="space-y-2">
                  <div className="text-xs text-[#78482F] font-mono">{b.code}</div>
                  <h3 className="font-serif-display text-2xl text-[#252522]">{b.name}</h3>
                  <p className="text-sm text-[#5C5951] flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#23483B]" /> {b.address}</p>
                  <p className="text-sm text-[#5C5951] flex items-center gap-2"><Clock className="w-4 h-4 shrink-0 text-[#23483B]" /> {b.openingHours}</p>
                  <p className="text-sm text-[#5C5951] flex items-center gap-2"><Phone className="w-4 h-4 shrink-0 text-[#23483B]" /> {b.phone}</p>
                </div>
              ))}
            </div>

            <div className="pt-16 text-center max-w-2xl mx-auto">
              <h2 className="font-serif-display text-4xl md:text-5xl text-[#23483B] text-balance">
                {t.home.finalCtaTitle}
              </h2>
              <p className="mt-4 text-base text-[#5C5951]">{t.home.finalCtaDesc}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/reservations')}
                  className="px-8 py-3.5 bg-[#23483B] text-[#F1E7D3] text-sm font-semibold hover:bg-[#1A372D] cursor-pointer"
                >
                  {t.nav.bookTable}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/order')}
                  className="px-8 py-3.5 border border-[#23483B] text-[#23483B] text-sm font-semibold hover:bg-[#F1E7D3] cursor-pointer"
                >
                  {t.nav.orderNow}
                </button>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div>{enabledSections.map((s) => renderSection(s.id))}</div>;
};
