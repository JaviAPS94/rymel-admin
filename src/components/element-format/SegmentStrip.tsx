import { Fragment } from 'react';
import { cx } from '@rymel/ui';
import { ROLE_OPTIONS } from '@/utils/elementFormat';
import type { SapReferenceRole } from '@/types/elementFormat.types';

export interface StripItem {
  /** Lo que va en la caja; sin valor se muestra «—». */
  value?: string;
  label: string;
  role?: SapReferenceRole | null;
  missing?: boolean;
  /** Unión con el anterior si no es el separador (descripción: `/`, pegado). */
  joiner?: string | null;
}

/**
 * El texto por bloques: el valor en la caja, debajo qué es y, si el código de
 * diseño lo usa, su rol (◆). Entre bloques va su unión; el espacio y el
 * «pegado» no se dibujan.
 */
export const SegmentStrip = ({
  items,
  separator,
  'aria-label': ariaLabel,
}: {
  items: StripItem[];
  separator: string;
  'aria-label'?: string;
}) => (
  <div className="overflow-x-auto">
    <ol aria-label={ariaLabel} className="flex min-w-max items-start gap-1 py-1">
      {items.map((item, index) => {
        const role = ROLE_OPTIONS.find((option) => option.value === item.role);
        return (
          <Fragment key={index}>
            {index > 0 && (item.joiner ?? separator).trim() !== '' && (
              <li aria-hidden className="pt-2 font-mono text-gray-400">
                {item.joiner ?? separator}
              </li>
            )}
            <li className="flex min-w-[56px] flex-col items-center text-center">
              <span
                className={cx(
                  'rounded-lg border px-2.5 py-1.5 font-mono text-sm',
                  item.missing
                    ? 'border-dashed border-amber-400 bg-amber-50 text-amber-700'
                    : 'border-gray-200 bg-white text-gray-900',
                )}
              >
                {item.value || '—'}
              </span>
              <span className="mt-1 text-xs text-gray-600">{item.label}</span>
              {role && (
                <span className="text-[11px] font-semibold text-rymel-indigo" title={role.label}>
                  ◆ {role.short}
                </span>
              )}
            </li>
          </Fragment>
        );
      })}
    </ol>
  </div>
);
