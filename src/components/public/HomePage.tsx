import React from 'react';
import { ArrowRight, MapPin, Clock, Phone, UtensilsCrossed, ShoppingBag, Users, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { pickText } from '../../shared/i18n.ts';
import type { Language } from '../../shared/types.ts';
import { HeritageDivider, HeritageImage, PriceText, RevealOnScroll } from '../ui/Shared.tsx';
import { CinematicHero } from './CinematicHero.tsx';
import { DynamicSignatureShowcase } from './DynamicSignatureShowcase.tsx';
import { HeritageGallery } from './HeritageGallery.tsx';

const HOME_COPY: Record<
  Language,
  {
    dineInSub: string;
    deliverySub: string;
    mealBuilderSub: string;
    eventsSub: string;
    storyExtra: string;
    vipCapacity: string;
    vipBranches: string;
    vipBookBtn: string;
    planEvent: string;
    sendInquiry: string;
    applyAtCheckout: string;
    rewardsTiers: string;
    viewMembership: string;
  }
> = {
  vi: {
    dineInSub: 'Xác nhận bàn trống tức thì',
    deliverySub: 'Giao nóng & Tự đến lấy',
    mealBuilderSub: 'Gợi ý mâm theo ngân sách',
    eventsSub: 'VIP, Gia đình & Doanh nghiệp',
    storyExtra:
      'Không gian kết hợp tường xanh lục trầm, gỗ teak tự nhiên, chi tiết mây tre đan và ánh sáng ấm dịu. Chúng tôi giữ nguyên tôn chỉ hiếu khách và chỉ công bố những thông tin, công thức đã được phê duyệt.',
    vipCapacity: 'Sức chứa phòng VIP riêng',
    vipBranches: 'Chi nhánh mẫu hoạt động',
    vipBookBtn: 'Đặt phòng VIP & Sự kiện',
    planEvent: 'Lập kế hoạch sự kiện →',
    sendInquiry: 'Gửi yêu cầu',
    applyAtCheckout: 'Áp dụng khi đặt món',
    rewardsTiers: 'Hạng thẻ: Member · Silver · Gold · Platinum · Royal (Sổ cái điểm minh bạch)',
    viewMembership: 'Xem thẻ thành viên',
  },
  en: {
    dineInSub: 'Real-time table availability',
    deliverySub: 'Hot delivery & pickup',
    mealBuilderSub: 'Smart menu by budget',
    eventsSub: 'VIP, family & corporate',
    storyExtra:
      'Our dining rooms pair deep heritage green walls, natural teak, woven rattan, and warm lighting. Every published recipe and detail reflects approved brand hospitality.',
    vipCapacity: 'Private VIP room capacity',
    vipBranches: 'Sample branches open',
    vipBookBtn: 'Book VIP & Events',
    planEvent: 'Plan an event →',
    sendInquiry: 'Send inquiry',
    applyAtCheckout: 'Apply at checkout',
    rewardsTiers: 'Tiers: Member · Silver · Gold · Platinum · Royal (Auditable points ledger)',
    viewMembership: 'Explore membership',
  },
  ms: {
    dineInSub: 'Semak meja kosong segera',
    deliverySub: 'Penghantaran & ambil sendiri',
    mealBuilderSub: 'Cadangan set ikut bajet',
    eventsSub: 'VIP, keluarga & korporat',
    storyExtra:
      'Ruang makan menggabungkan dinding hijau warisan, kayu jati semula jadi, anyaman rotan dan cahaya hangat dengan layanan mesra.',
    vipCapacity: 'Kapasiti bilik VIP peribadi',
    vipBranches: 'Cawangan contoh aktif',
    vipBookBtn: 'Tempah VIP & Acara',
    planEvent: 'Rancang acara →',
    sendInquiry: 'Hantar pertanyaan',
    applyAtCheckout: 'Guna semasa pembayaran',
    rewardsTiers: 'Tahap: Member · Silver · Gold · Platinum · Royal',
    viewMembership: 'Lihat keahlian',
  },
  zh: {
    dineInSub: '实时查询空位预订',
    deliverySub: '热食配送与到店自提',
    mealBuilderSub: '按预算智能配餐',
    eventsSub: '贵宾厅、家庭与商务',
    storyExtra:
      '空间融合深邃传承绿墙、天然柚木、藤编细节与柔和暖光，以真诚待客之道呈现经过审核的经典风味。',
    vipCapacity: '私享贵宾厅容纳人数',
    vipBranches: '示例门店开放中',
    vipBookBtn: '预订贵宾厅与活动',
    planEvent: '策划专属活动 →',
    sendInquiry: '提交咨询',
    applyAtCheckout: '下单时使用优惠',
    rewardsTiers: '会员等级：Member · Silver · Gold · Platinum · Royal',
    viewMembership: '查看会员卡',
  },
  ja: {
    dineInSub: '空席状況を即時確認',
    deliverySub: 'デリバリー＆テイクアウト',
    mealBuilderSub: '予算に合わせたコース提案',
    eventsSub: 'VIP・ご家族・法人向け',
    storyExtra:
      '深いヘリテージグリーン、天然チーク材、ラタン細工、柔らかな照明が調和した空間で心を込めたおもてなしをお届けします。',
    vipCapacity: 'VIP個室の収容人数',
    vipBranches: 'サンプル店舗営業中',
    vipBookBtn: 'VIP・イベント予約',
    planEvent: 'イベントを相談する →',
    sendInquiry: 'お問い合わせ',
    applyAtCheckout: '注文時に適用',
    rewardsTiers: 'ランク：Member · Silver · Gold · Platinum · Royal',
    viewMembership: '会員特典を見る',
  },
  ko: {
    dineInSub: '실시간 좌석 확인 및 예약',
    deliverySub: '배달 및 포장 주문',
    mealBuilderSub: '예산별 맞춤 세트 추천',
    eventsSub: 'VIP·가족·기업 행사',
    storyExtra:
      '깊은 헤리티지 그린 벽면, 천연 티크 우드, 라탄 디테일과 따뜻한 조명이 어우러진 공간에서 정성스러운 환대를 전합니다.',
    vipCapacity: '프라이빗 VIP 룸 수용 인원',
    vipBranches: '샘플 지점 운영 중',
    vipBookBtn: 'VIP 및 행사 예약',
    planEvent: '행사 기획하기 →',
    sendInquiry: '문의하기',
    applyAtCheckout: '주문 시 적용',
    rewardsTiers: '등급: Member · Silver · Gold · Platinum · Royal',
    viewMembership: '멤버십 보기',
  },
};

export const HomePage: React.FC = () => {
  const { bootstrap, lang, t, navigate } = useApp();
  const copy = HOME_COPY[lang] || HOME_COPY.vi;

  const { cms, menuItems, categories, culturalRegions, eventPackages, promotions, branches } = bootstrap;
  const enabledSections = [...cms.homepageSections]
    .filter((s) => s.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'hero':
        return <CinematicHero key="hero" cms={cms} />;

      case 'quick_actions':
        return (
          <section key="quick_actions" className="bg-[#F1E7D3]/55 border-b border-[#252522]/10">
            <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#252522]/10">
              {[
                { label: t.home.quickDineIn, sub: copy.dineInSub, path: '/reservations', icon: UtensilsCrossed, show: cms.businessLines.dine_in },
                { label: t.home.quickDelivery, sub: copy.deliverySub, path: '/order', icon: ShoppingBag, show: cms.businessLines.delivery || cms.businessLines.takeaway },
                { label: t.home.quickMealBuilder, sub: copy.mealBuilderSub, path: '/meal-builder', icon: Sparkles, show: true },
                { label: t.home.quickEvents, sub: copy.eventsSub, path: '/events', icon: Users, show: cms.businessLines.events || cms.businessLines.private_dining },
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
                  {copy.storyExtra}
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
                  alt="Satay & Teh Tarik"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>
        );

      case 'signature_dishes':
        return (
          <RevealOnScroll key="signature_dishes">
            <DynamicSignatureShowcase menuItems={menuItems} categories={categories} />
          </RevealOnScroll>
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
                  <div className="text-xs text-[#78482F] tabular-nums">{String(cat.sortOrder).padStart(2, '0')}</div>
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
                  alt="Malay House Private Dining VIP"
                  sizes="(max-width: 1024px) 100vw, 58vw"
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
                    <div className="text-xs text-[#F1E7D3]/70 mt-1">{copy.vipCapacity}</div>
                  </div>
                  <div>
                    <div className="font-serif-display text-3xl text-[#D4BD89] tabular-nums">{branches.length}</div>
                    <div className="text-xs text-[#F1E7D3]/70 mt-1">{copy.vipBranches}</div>
                  </div>
                </div>
                <div className="mt-8 flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('/events')}
                    className="px-6 py-3 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] cursor-pointer"
                  >
                    {copy.vipBookBtn}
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
                    <HeritageImage
                      src={r.imageUrl}
                      alt={r.name}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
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
                  {copy.planEvent}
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
                        {copy.sendInquiry}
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
                    {copy.applyAtCheckout}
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
                <p className="mt-4 text-xs text-[#D4BD89]">{copy.rewardsTiers}</p>
              </div>
              <div className="md:col-span-4 md:text-right">
                <button
                  type="button"
                  onClick={() => navigate('/rewards')}
                  className="px-7 py-3.5 bg-[#B99A5B] text-[#1A221E] text-sm font-semibold hover:bg-[#D4BD89] cursor-pointer"
                >
                  {copy.viewMembership}
                </button>
              </div>
            </div>
          </section>
        );

      case 'gallery':
        return <HeritageGallery key="gallery" />;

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

  return (
    <div>
      {enabledSections.map((s) => {
        const node = renderSection(s.id);
        if (!node) return null;
        if (s.id === 'hero' || s.id === 'quick_actions' || s.id === 'signature_dishes') {
          return node;
        }
        return <RevealOnScroll key={`reveal-${s.id}`}>{node}</RevealOnScroll>;
      })}
    </div>
  );
};
