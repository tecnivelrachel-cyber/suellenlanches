export default function EmptyCart({ onBrowse }: { onBrowse: () => void }) {
  return (
    <div className="empty">
      <span className="empty__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M6 8h12l-1 12H7L6 8z" strokeLinejoin="round" />
          <path d="M9 8a3 3 0 0 1 6 0" strokeLinecap="round" />
        </svg>
      </span>
      <h3 className="empty__title">Sua sacola está vazia</h3>
      <p className="empty__text">Escolha alguma coisa gostosa no nosso cardápio.</p>
      <button type="button" className="btn btn--primary" onClick={onBrowse}>Ver cardápio</button>
    </div>
  );
}
