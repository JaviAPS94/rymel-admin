import type { ReactNode } from 'react';

/** Cuántas filas muestra el resumen de una tarjeta antes de «y N más». */
export const SUMMARY_LIMIT = 5;

export interface SummaryRow {
  key: string | number;
  /** Código o nombre en Siesa, en monoespaciada. */
  code: string;
  name?: string;
  /** Texto al pasar el mouse, si difiere de lo que se ve. */
  hint?: string;
  /** De dónde sale el dato. */
  origin: string;
  testId?: string;
}

/**
 * Resumen de una configuración en una tarjeta: una línea por fila, sin partirse
 * (lo largo se corta con «…» y se ve completo al pasar el mouse), para que las
 * tarjetas vecinas queden parejas. Debajo, cuántas filas faltan.
 */
export const SummaryList = ({
  rows,
  singular,
  plural,
  onMore,
}: {
  rows: SummaryRow[];
  singular: string;
  plural: string;
  onMore: () => void;
}) => {
  const rest = rows.length - SUMMARY_LIMIT;
  return (
    <ul className="divide-y divide-gray-100 text-sm">
      {rows.slice(0, SUMMARY_LIMIT).map((row) => (
        <li
          key={row.key}
          data-testid={row.testId}
          className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-baseline gap-4 py-2 first:pt-0"
        >
          <Line title={row.hint ?? (row.name ? `${row.code} · ${row.name}` : row.code)}>
            <span className="font-mono text-gray-900">{row.code}</span>
            {row.name && <span className="text-gray-700"> · {row.name}</span>}
          </Line>
          <Line title={row.origin} className="text-gray-500">
            {row.origin}
          </Line>
        </li>
      ))}
      {rest > 0 && (
        <li className="pt-3">
          <button
            type="button"
            onClick={onMore}
            className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-rymel-blue hover:underline"
          >
            y {rest} {rest === 1 ? singular : plural} más
          </button>
        </li>
      )}
    </ul>
  );
};

const Line = ({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) => (
  <span title={title} className={`block truncate ${className ?? ''}`}>
    {children}
  </span>
);
