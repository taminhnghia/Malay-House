import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { pickText } from '../../shared/i18n.ts';
import type { CMSConfig, LocalizedText } from '../../shared/types.ts';
import { HeritageImage } from '../ui/Shared.tsx';

interface HeroSlide {
  id: string;
  imageUrl: string;
  eyebrow: LocalizedText;
  headline: LocalizedText;
  subheadline: LocalizedText;
  primaryPath: string;
}

const SECONDARY_SLIDES: HeroSlide[] = [
  {
    id: 'sig-dish',
    imageUrl: '/src/assets/images/dish_nasi_lemak_royal_1798194350344.jpg',
    eyebrow: {
      vi: 'Món đặc trưng · Kuala Lumpur',
      en: 'Signature Dish · Kuala Lumpur',
      ms: 'Hidangan Istimewa · Kuala Lumpur',
      zh: '招牌精选 · 吉隆坡',
      ja: 'シグネチャー · クアラルンプール',
      ko: '시그니처 · 쿠알라룸푸르',
    },
    headline: {
      vi: 'Nasi Lemak Hoàng Gia',
      en: 'Royal Nasi Lemak Heritage',
      ms: 'Nasi Lemak Diraja Warisan',
      zh: '皇家椰浆饭 · 经典传香',
      ja: 'ロイヤル・ナシレマッ',
      ko: '로열 나시르막 헤리티지',
    },
    subheadline: {
      vi: 'Cơm dừa lá dứa gói lá chuối, gà rendang ninh chậm cùng sambal thủ công đậm vị.',
      en: 'Pandan coconut rice wrapped in banana leaf with slow-braised rendang and house sambal.',
      ms: 'Nasi santan pandan berbungkus daun pisang bersama rendang ayam dan sambal istimewa.',
      zh: '斑兰椰浆饭配慢炖仁当鸡与手工参巴酱，香气层层绽放。',
      ja: 'パンダン香るココナッツライスに、じっくり煮込んだルンダンを添えて。',
      ko: '판단 코코넛 라이스와 진하게 끓인 렌당, 수제 삼발의 조화.',
    },
    primaryPath: '/menu',
  },
  {
    id: 'private-vip',
    imageUrl: '/src/assets/images/private_dining_vip_1798194351371.jpg',
    eyebrow: {
      vi: 'Không gian riêng tư · Phòng VIP',
      en: 'Private Dining · Teak VIP Rooms',
      ms: 'Ruang Makan Peribadi · Bilik VIP',
      zh: '私享雅间 · 柚木贵宾厅',
      ja: 'プライベートダイニング · VIP個室',
      ko: '프라이빗 다이닝 · VIP 룸',
    },
    headline: {
      vi: 'Gặp gỡ tinh tế bên bàn tiệc di sản',
      en: 'Warm Hospitality for Every Gathering',
      ms: 'Layanan Mesra untuk Setiap Majlis',
      zh: '雅致私宴，款待每一位贵宾',
      ja: '特別な集いを彩る上質な空間',
      ko: '품격 있는 모임을 위한 프라이빗 공간',
    },
    subheadline: {
      vi: 'Phòng riêng từ 8–16 khách cho tiệc gia đình, tiếp đón đối tác và sự kiện doanh nghiệp.',
      en: 'Intimate rooms for 8–16 guests tailored to family celebrations and corporate dining.',
      ms: 'Bilik peribadi untuk 8–16 tetamu sesuai untuk majlis keluarga dan korporat.',
      zh: '适合8至16位宾客的私密空间，满足家庭聚会与商务宴请。',
      ja: '8〜16名様のご家族のお祝いやビジネス会食に最適な個室。',
      ko: '8~16인 가족 모임과 비즈니스 만찬을 위한 맞춤형 공간.',
    },
    primaryPath: '/events',
  },
  {
    id: 'wok-hei',
    imageUrl: '/src/assets/images/dish_char_kway_teow_1798194350562.jpg',
    eyebrow: {
      vi: 'Kỹ thuật chảo lửa · Penang',
      en: 'Wok Hei Craft · Penang',
      ms: 'Seni Wok Hei · Pulau Pinang',
      zh: '镬气炒功 · 槟城',
      ja: 'ウォックヘイの技 · ペナン',
      ko: '웍헤이 불맛 · 페낭',
    },
    headline: {
      vi: 'Ngọn lửa chảo gang đánh thức vị khói',
      en: 'Smoky Flames of Penang Street Heritage',
      ms: 'Aroma Asap Warisan Jalanan Penang',
      zh: '烈火铁锅，唤醒槟城街头镬气',
      ja: '強火の中華鍋が引き出す香ばしい一皿',
      ko: '강불 웍이 깨우는 페낭의 깊은 불향',
    },
    subheadline: {
      vi: 'Char Kway Teow và Sarawak Laksa được chế biến tươi mới theo từng đơn gọi món.',
      en: 'Freshly tossed Char Kway Teow and slow-simmered Sarawak Laksa crafted to order.',
      ms: 'Char Kway Teow dan Laksa Sarawak dimasak segar mengikut pesanan.',
      zh: '现点现炒的槟城粿条与慢火熬制的砂拉越叻沙。',
      ja: 'ご注文ごとに仕上げるチャークイティオとサラワク・ラクサ。',
      ko: '주문 즉시 볶아내는 차퀘이티오와 사라왁 락사.',
    },
    primaryPath: '/menu',
  },
];

export const CinematicHero: React.FC<{ cms: CMSConfig }> = ({ cms }) => {
  const { lang, t, navigate } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hydratedSlides, setHydratedSlides] = useState(false);

  const slides: HeroSlide[] = [
    {
      id: 'heritage-main',
      imageUrl: cms.heroImageUrl,
      eyebrow: cms.tagline,
      headline: cms.heroHeadline,
      subheadline: cms.heroSubheadline,
      primaryPath: '/reservations',
    },
    ...SECONDARY_SLIDES,
  ];

  // Defer secondary slide media loading until after initial paint
  useEffect(() => {
    const id = window.setTimeout(() => setHydratedSlides(true), 1200);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || prefersReduced || !hydratedSlides) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, hydratedSlides, slides.length]);

  const current = slides[activeIdx];

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
    if (e.key === 'ArrowRight') setActiveIdx((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      key="hero"
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Malay House Hero Showcase"
      className="relative min-h-[76vh] md:min-h-[84vh] flex items-end overflow-hidden bg-[#1A372D] focus:outline-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Background Slides (Slide 0 always immediate, Slides 1-3 mount lazily) */}
      {slides.map((slide, idx) => {
        if (idx > 0 && !hydratedSlides && idx !== activeIdx) return null;
        const isActive = idx === activeIdx;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
            }`}
          >
            <HeritageImage
              src={slide.imageUrl}
              alt={pickText(slide.headline, lang)}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              sizes="100vw"
              className={`w-full h-full object-cover object-center ${isActive ? 'mh-hero-zoom' : ''}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14251F]/92 via-[#14251F]/45 to-[#14251F]/20" />
          </div>
        );
      })}

      {/* Foreground Copy & Actions */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-5 md:px-8 py-14 md:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div key={current.id} className="max-w-2xl text-[#F1E7D3] mh-fade-up">
            <p className="text-xs md:text-sm tracking-[0.14em] text-[#D4BD89] mb-4">
              {pickText(current.eyebrow, lang)} · {t.common.conceptImagery}
            </p>
            <h1 className="font-serif-display text-[clamp(2.5rem,5.4vw,4.6rem)] leading-[1.06] font-semibold text-balance text-white">
              {pickText(current.headline, lang)}
            </h1>
            <p className="mt-5 text-base md:text-lg text-[#F1E7D3]/88 leading-relaxed max-w-xl">
              {pickText(current.subheadline, lang)}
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

          {/* Slide Navigation Controls */}
          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={paused ? 'Play hero slides' : 'Pause hero slides'}
                onClick={() => setPaused((p) => !p)}
                className="w-9 h-9 flex items-center justify-center border border-[#F1E7D3]/35 bg-[#14251F]/55 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                className="w-9 h-9 flex items-center justify-center border border-[#F1E7D3]/35 bg-[#14251F]/55 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setActiveIdx((prev) => (prev + 1) % slides.length)}
                className="w-9 h-9 flex items-center justify-center border border-[#F1E7D3]/35 bg-[#14251F]/55 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2 w-40">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setActiveIdx(idx)}
                  className={`h-[2px] flex-1 transition-all cursor-pointer ${
                    idx === activeIdx ? 'bg-[#B99A5B]' : 'bg-[#F1E7D3]/35 hover:bg-[#F1E7D3]/65'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
