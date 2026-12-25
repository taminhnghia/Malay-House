import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import type { Language } from '../../shared/types.ts';
import { HeritageImage } from '../ui/Shared.tsx';

type GalleryCat = 'all' | 'space' | 'dishes' | 'drinks';

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  category: Exclude<GalleryCat, 'all'>;
}

const ITEMS: GalleryItem[] = [
  { id: 'g-1', src: '/src/assets/images/dish_nasi_lemak_royal_1798194350344.jpg', title: 'Nasi Lemak Royal', category: 'dishes' },
  { id: 'g-2', src: '/src/assets/images/dish_char_kway_teow_1798194350562.jpg', title: 'Penang Char Kway Teow', category: 'dishes' },
  { id: 'g-3', src: '/src/assets/images/dish_laksa_sarawak_1798194352499.jpg', title: 'Sarawak Laksa', category: 'dishes' },
  { id: 'g-4', src: '/src/assets/images/dish_satay_teh_tarik_1798194352768.jpg', title: 'Satay & Teh Tarik', category: 'drinks' },
  { id: 'g-5', src: '/src/assets/images/hero_malay_house_1798194347602.jpg', title: 'Main Dining Room', category: 'space' },
  { id: 'g-6', src: '/src/assets/images/private_dining_vip_1798194351371.jpg', title: 'Private Dining VIP Room', category: 'space' },
];

const LABELS: Record<Language, Record<GalleryCat, string>> = {
  vi: { all: 'Tất cả', space: 'Không gian', dishes: 'Món đặc trưng', drinks: 'Xiên & Đồ uống' },
  en: { all: 'All', space: 'Spaces', dishes: 'Signature Dishes', drinks: 'Grill & Drinks' },
  ms: { all: 'Semua', space: 'Ruang', dishes: 'Hidangan Utama', drinks: 'Sate & Minuman' },
  zh: { all: '全部', space: '餐厅空间', dishes: '招牌菜品', drinks: '沙嗲与饮品' },
  ja: { all: 'すべて', space: '空間', dishes: '名物料理', drinks: 'サテ・ドリンク' },
  ko: { all: '전체', space: '공간', dishes: '대표 메뉴', drinks: '사테 & 음료' },
};

export const HeritageGallery: React.FC = () => {
  const { lang, t } = useApp();
  const [cat, setCat] = useState<GalleryCat>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visible = cat === 'all' ? ITEMS : ITEMS.filter((i) => i.category === cat);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') setLightboxIdx((prev) => (prev === null ? null : (prev - 1 + visible.length) % visible.length));
      if (e.key === 'ArrowRight') setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % visible.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, visible.length]);

  const l = LABELS[lang] || LABELS.vi;

  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-serif-display text-4xl text-[#23483B]">{t.home.galleryTitle}</h2>
          <p className="text-xs text-[#5C5951] mt-1">{t.common.conceptImagery}</p>
        </div>
        <div className="flex flex-wrap gap-1.5 border border-[#252522]/12 bg-white/70 p-1 self-start md:self-auto">
          {(['all', 'space', 'dishes', 'drinks'] as GalleryCat[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setCat(key);
                setLightboxIdx(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                cat === key ? 'bg-[#23483B] text-[#F1E7D3]' : 'text-[#252522] hover:bg-[#F1E7D3]/60'
              }`}
            >
              {l[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((g, idx) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setLightboxIdx(idx)}
            className="group relative aspect-[4/3] overflow-hidden bg-[#F1E7D3] text-left cursor-pointer"
          >
            <HeritageImage
              src={g.src}
              alt={g.title}
              loading="lazy"
              sizes="(max-width: 640px) 50vw, 33vw"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-[#14251F]/0 group-hover:bg-[#14251F]/40 transition-colors flex items-end justify-between p-3.5">
              <span className="text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity">
                {g.title}
              </span>
              <Maximize2 className="w-4 h-4 text-[#F1E7D3] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxIdx !== null && visible[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={visible[lightboxIdx].title}
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 bg-[#111C18]/92 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
        >
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center border border-[#F1E7D3]/30 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {visible.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) => (prev === null ? null : (prev - 1 + visible.length) % visible.length));
                }}
                className="absolute left-3 md:left-6 w-10 h-10 flex items-center justify-center border border-[#F1E7D3]/30 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % visible.length));
                }}
                className="absolute right-3 md:right-6 w-10 h-10 flex items-center justify-center border border-[#F1E7D3]/30 text-[#F1E7D3] hover:bg-[#23483B] cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full flex flex-col items-center"
          >
            <div className="w-full max-h-[75vh] aspect-[16/10] overflow-hidden border border-[#B99A5B]/35 bg-[#162822]">
              <img
                src={visible[lightboxIdx].src}
                alt={visible[lightboxIdx].title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="mt-4 text-center text-[#F1E7D3]">
              <div className="font-serif-display text-2xl">{visible[lightboxIdx].title}</div>
              <div className="text-xs text-[#D4BD89] mt-1">
                {t.common.conceptImagery} · {lightboxIdx + 1} / {visible.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
