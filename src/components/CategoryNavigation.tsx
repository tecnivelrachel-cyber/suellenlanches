'use client';

import { useEffect, useRef } from 'react';
import type { Category } from '@/lib/types';

interface Props {
  categories: Category[];
  activeId: string | null;
  onSelect: (category: Category) => void;
}

export default function CategoryNavigation({ categories, activeId, onSelect }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);

  // Mantém a categoria ativa visível no scroll horizontal.
  useEffect(() => {
    if (!activeId) return;
    const chip = trackRef.current?.querySelector<HTMLElement>(`[data-chip="${activeId}"]`);
    chip?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeId]);

  if (categories.length === 0) return null;

  return (
    <nav className="catnav" aria-label="Categorias do cardápio">
      <div className="catnav__track container" ref={trackRef}>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            data-chip={category.id}
            className={`catnav__chip ${activeId === category.id ? 'is-active' : ''}`}
            aria-current={activeId === category.id ? 'true' : undefined}
            onClick={() => onSelect(category)}
          >
            {category.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
