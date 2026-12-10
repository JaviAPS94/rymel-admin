import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { cx } from '@rymel/ui';

interface HorizontalScrollProps {
  children: ReactNode;
  className?: string;
}

/**
 * Contenedor que solo se vuelve desplazable cuando el contenido no cabe.
 *
 * - Si cabe, no hay `overflow` y los desplegables se abren sin recorte.
 * - Si no cabe, aparecen sombras y flechas en el borde que tiene más
 *   contenido, y un aviso «Desliza para ver más».
 * - Con un desplegable abierto, el contenedor gana alto para que el menú
 *   no quede recortado (`overflow-x` obliga a recortar también en vertical).
 */
export const HorizontalScroll = ({ children, className }: HorizontalScrollProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const content = el.firstElementChild as HTMLElement | null;
    const contentWidth = content?.scrollWidth ?? el.scrollWidth;
    const fits = contentWidth <= el.clientWidth + 1;
    setOverflows(!fits);
    setEdges({
      left: !fits && el.scrollLeft > 1,
      right: !fits && el.scrollLeft + el.clientWidth < contentWidth - 1,
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [measure]);

  const scrollBy = (direction: 1 | -1) =>
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.6, behavior: 'smooth' });

  return (
    <div className={cx('relative', className)}>
      <div
        ref={ref}
        onScroll={measure}
        data-overflows={overflows || undefined}
        className={cx(
          overflows && 'overflow-x-auto [&:has([aria-expanded=true])]:pb-64',
        )}
      >
        {children}
      </div>
      {edges.left && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-10 rounded-l-xl bg-gradient-to-r from-gray-900/10 to-transparent"
          />
          <button
            type="button"
            aria-label="Ver columnas anteriores"
            onClick={() => scrollBy(-1)}
            className="absolute left-2 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md hover:bg-gray-50"
          >
            <IconChevronLeft className="h-4 w-4" />
          </button>
        </>
      )}
      {edges.right && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-xl bg-gradient-to-l from-gray-900/10 to-transparent"
          />
          <button
            type="button"
            aria-label="Ver más columnas"
            onClick={() => scrollBy(1)}
            className="absolute right-2 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md hover:bg-gray-50"
          >
            <IconChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
      {overflows && (
        <p className="mt-1 text-right text-xs text-gray-500">
          Desliza o usa las flechas para ver todas las columnas
        </p>
      )}
    </div>
  );
};
