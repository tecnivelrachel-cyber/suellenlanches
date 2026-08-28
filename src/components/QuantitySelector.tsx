'use client';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  label: string;
}

export default function QuantitySelector({ value, onChange, min = 1, label }: Props) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button
        type="button"
        className="qty__btn tap"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Diminuir quantidade de ${label}`}
      >
        −
      </button>
      <span className="qty__value" aria-live="polite">{value}</span>
      <button
        type="button"
        className="qty__btn tap"
        onClick={() => onChange(value + 1)}
        aria-label={`Aumentar quantidade de ${label}`}
      >
        +
      </button>
    </div>
  );
}
