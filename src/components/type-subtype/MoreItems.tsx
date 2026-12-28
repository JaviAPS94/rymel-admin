/** Cuántas filas muestra el resumen de una tarjeta antes de «y N más». */
export const SUMMARY_LIMIT = 6;

/** Última línea del resumen: cuántos quedan sin mostrar, con enlace a la configuración. */
export const MoreItems = ({
  total,
  singular,
  plural,
  onClick,
}: {
  total: number;
  singular: string;
  plural: string;
  onClick: () => void;
}) => {
  const rest = total - SUMMARY_LIMIT;
  if (rest <= 0) return null;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-rymel-blue hover:underline"
      >
        y {rest} {rest === 1 ? singular : plural} más
      </button>
    </li>
  );
};
