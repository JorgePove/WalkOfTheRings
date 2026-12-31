import { useEffect, useId, useState } from 'react';
import { formatInt } from '../domain/format';

interface Props {
  label: string;
  unit: string;
  value: number;
  range: readonly [number, number];
  hint?: string;
  onChange: (value: number) => void;
}

/** Número con unidad. Avisa si se sale del rango y solo entrega valores válidos. */
export function NumberField({ label, unit, value, range: [min, max], hint, onChange }: Props) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const number = Number(text);
  const valid = text !== '' && number >= min && number <= max;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="with-unit">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={text === '' ? '' : formatInt(number)}
          aria-invalid={!valid}
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, '').slice(0, 6);
            setText(next);
            const n = Number(next);
            if (next !== '' && n >= min && n <= max) onChange(n);
          }}
          onBlur={() => !valid && setText(String(value))}
        />
        <span>{unit}</span>
      </div>
      <p id={`${id}-hint`} className={valid ? 'hint' : 'hint error'}>
        {valid ? hint : `Entre ${formatInt(min)} y ${formatInt(max)} ${unit}.`}
      </p>
    </div>
  );
}
