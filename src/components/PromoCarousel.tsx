'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { storeSettings } from '@/lib/catalog';

export default function PromoCarousel() {
  const banners = storeSettings.banners.slice(0, 3);
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return;
    const track = trackRef.current;
    if (!track) return;
    const id = window.setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % banners.length;
        track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
        return next;
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <section className="promo" aria-label="Promoções">
      <div
        className="promo__track"
        ref={trackRef}
        onScroll={(event) => {
          const el = event.currentTarget;
          setActive(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
        }}
      >
        {banners.map((banner) => (
          <div className="promo__slide" key={banner.id}>
            <Image src={banner.image} alt={banner.alt} fill sizes="(max-width: 768px) 100vw, 1200px" />
          </div>
        ))}
      </div>
      {banners.length > 1 && (
        <div className="promo__dots">
          {banners.map((banner, index) => (
            <span key={banner.id} className={index === active ? 'is-active' : ''} aria-hidden="true" />
          ))}
        </div>
      )}
    </section>
  );
}
