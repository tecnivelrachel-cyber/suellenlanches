export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`skeleton ${className ?? ''}`} aria-hidden="true" />;
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton" aria-hidden="true">
      <div className="product-card__body">
        <SkeletonBlock className="skeleton--title" />
        <SkeletonBlock className="skeleton--line" />
        <SkeletonBlock className="skeleton--line skeleton--short" />
        <SkeletonBlock className="skeleton--price" />
      </div>
      <SkeletonBlock className="skeleton--thumb" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="container" style={{ paddingTop: 16 }}>
      <SkeletonBlock className="skeleton--banner" />
      <SkeletonBlock className="skeleton--search" />
      <div className="skeleton-row">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonBlock key={index} className="skeleton--chip" />
        ))}
      </div>
      <div className="product-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
