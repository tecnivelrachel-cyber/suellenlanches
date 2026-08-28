'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { ImageFit } from '@/lib/types';

interface Props {
  src: string | null;
  alt: string;
  fit: ImageFit;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/** Placeholder neutro para produto sem foto original — nunca uma foto inventada. */
function Placeholder() {
  return (
    <div className="product-image__placeholder" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 7h16v12H4z" strokeLinejoin="round" />
        <circle cx="9" cy="11" r="1.6" />
        <path d="m5 18 5-5 4 4 2-2 3 3" strokeLinejoin="round" />
      </svg>
      <span>Foto em breve</span>
    </div>
  );
}

export default function ProductImage({ src, alt, fit, sizes, priority = false, className }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`product-image ${className ?? ''}`}>
        <Placeholder />
      </div>
    );
  }

  return (
    <div className={`product-image ${className ?? ''}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        onError={() => setFailed(true)}
        style={{ objectFit: fit, objectPosition: 'center' }}
      />
    </div>
  );
}
