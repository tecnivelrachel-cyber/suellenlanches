'use client';

import type { OptionGroup as OptionGroupType } from '@/lib/types';
import { formatPrice } from '@/lib/format';

interface Props {
  group: OptionGroupType;
  selected: string[];
  onToggle: (groupId: string, optionId: string) => void;
}

export default function OptionGroup({ group, selected, onToggle }: Props) {
  const single = group.max === 1;
  const isFull = selected.length >= group.max;

  return (
    <fieldset className="optgroup">
      <legend className="optgroup__legend">
        <span className="optgroup__name">{group.name}</span>
        <span className="optgroup__meta">
          {group.required && <span className="badge badge--required">Obrigatório</span>}
          <span className="optgroup__rule">
            {single ? 'Escolha 1' : `Escolha até ${group.max}`}
          </span>
        </span>
      </legend>
      {group.max > 1 && (
        <p className="optgroup__progress" aria-live="polite">
          {selected.length} de {group.max} selecionado{selected.length === 1 ? '' : 's'}
        </p>
      )}
      <div className="optgroup__list">
        {group.options.map((option) => {
          const checked = selected.includes(option.id);
          const blocked = !checked && (isFull || !option.available);
          return (
            <label
              key={option.id}
              className={`option ${checked ? 'is-checked' : ''} ${blocked ? 'is-blocked' : ''}`}
            >
              <input
                type={single ? 'radio' : 'checkbox'}
                name={group.id}
                checked={checked}
                disabled={blocked}
                onChange={() => onToggle(group.id, option.id)}
              />
              <span className="option__name">{option.name}</span>
              {option.price > 0 && <span className="option__price">+ {formatPrice(option.price)}</span>}
              {!option.available && <span className="badge badge--muted">Indisponível</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
