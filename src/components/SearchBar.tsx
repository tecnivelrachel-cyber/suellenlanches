'use client';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export default function SearchBar({ value, onChange }: Props) {
  return (
    <div className="search">
      <label className="sr-only" htmlFor="busca-cardapio">O que você está procurando?</label>
      <svg className="search__icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        id="busca-cardapio"
        className="search__input"
        type="search"
        inputMode="search"
        placeholder="Busque por lanche, pizza, bebida..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value.length > 0 && (
        <button type="button" className="search__clear tap" onClick={() => onChange('')} aria-label="Limpar busca">
          ×
        </button>
      )}
    </div>
  );
}
