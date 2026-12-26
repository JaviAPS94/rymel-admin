import { useState, type KeyboardEvent } from 'react';
import { IconX } from '@tabler/icons-react';
import { Input } from '@rymel/ui';

interface AllowedValuesInputProps {
  values: string[];
  onChange: (values: string[]) => void;
  numeric: boolean;
  invalid?: boolean;
  'aria-label': string;
}

/** Valores permitidos como etiquetas: Intro o coma agrega, ✕ quita. */
export const AllowedValuesInput = ({
  values,
  onChange,
  numeric,
  invalid,
  'aria-label': ariaLabel,
}: AllowedValuesInputProps) => {
  const [text, setText] = useState('');

  const add = () => {
    const value = text.trim();
    if (!value) return;
    if (!values.includes(value)) onChange([...values, value]);
    setText('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || (event.key === ',' && !numeric)) {
      event.preventDefault();
      add();
    } else if (event.key === 'Backspace' && !text && values.length) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="space-y-2">
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={`${ariaLabel}: valores`}>
          {values.map((value) => (
            <li
              key={value}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2 py-1 font-mono text-sm text-gray-800"
            >
              {value}
              <button
                type="button"
                aria-label={`Quitar ${value}`}
                className="text-gray-500 hover:text-red-600"
                onClick={() => onChange(values.filter((other) => other !== value))}
              >
                <IconX className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        value={text}
        invalid={invalid}
        inputMode={numeric ? 'decimal' : undefined}
        placeholder={numeric ? 'Escribe un número y pulsa Intro' : 'Escribe un valor y pulsa Intro'}
        aria-label={ariaLabel}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
      />
    </div>
  );
};
