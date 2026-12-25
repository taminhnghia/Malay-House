import React, { useEffect, useRef, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { formatMoney } from '../../shared/i18n.ts';
import { useApp } from '../../context/AppContext.tsx';

function getWebpSrcSet(src: string): string | null {
  const match = src.match(/^\/src\/assets\/images\/([a-z0-9_]+)\.jpg$/i);
  if (!match) return null;
  const base = `/images/${match[1]}`;
  return `${base}-640.webp 640w, ${base}-960.webp 960w, ${base}-1280.webp 1280w`;
}

export const HeritageImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  sizes?: string;
}> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  fetchPriority = 'auto',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
}) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(loading === 'eager');

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#23483B] text-[#F1E7D3] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="w-7 h-7 text-[#B99A5B] mb-2 opacity-80" strokeWidth={1.5} />
        <span className="font-serif-display text-lg tracking-wide">{alt}</span>
      </div>
    );
  }

  const webpSrcSet = getWebpSrcSet(src);

  const imgEl = (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0 mh-skeleton'}`}
    />
  );

  if (!webpSrcSet) return imgEl;

  return (
    <picture className="block w-full h-full">
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      {imgEl}
    </picture>
  );
};

export const RevealOnScroll: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`mh-reveal ${visible ? 'mh-reveal-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

export const ScrollProgressBar: React.FC = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const scrollTop = window.scrollY || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, scrollTop / maxScroll)));
    };
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="h-[2px] w-full bg-transparent overflow-hidden pointer-events-none"
    >
      <div
        className="h-full bg-[#B99A5B] origin-left transition-transform duration-150 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
};

export const PriceText: React.FC<{ amountVnd: number; className?: string }> = ({ amountVnd, className = '' }) => {
  const { currency } = useApp();
  return <span className={`tabular-nums ${className}`}>{formatMoney(amountVnd, currency)}</span>;
};

export const HeritageDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-[#252522]/15" />
    <svg width="20" height="10" viewBox="0 0 20 10" className="text-[#B99A5B] shrink-0">
      <path d="M10 0L16 5L10 10L4 5Z" fill="currentColor" opacity="0.85" />
      <circle cx="1.5" cy="5" r="1" fill="currentColor" opacity="0.5" />
      <circle cx="18.5" cy="5" r="1" fill="currentColor" opacity="0.5" />
    </svg>
    <div className="h-px flex-1 bg-[#252522]/15" />
  </div>
);

export const ToastContainer: React.FC = () => {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
            t.type === 'error'
              ? 'bg-[#7A271A] text-white border-[#7A271A]'
              : t.type === 'info'
              ? 'bg-[#252522] text-[#F1E7D3] border-[#B99A5B]/40'
              : 'bg-[#23483B] text-[#F1E7D3] border-[#B99A5B]/40'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};
