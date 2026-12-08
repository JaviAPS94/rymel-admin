/** Búsqueda y paginación en el navegador para catálogos pequeños. */

export const PAGE_SIZE = 10;

/** Sin mayúsculas ni tildes: «pedestál» encuentra «Pedestal». */
export const fold = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** `term` ya pasado por `fold`; vacío coincide con todo. */
export const matchesTerm = (term: string, ...texts: string[]): boolean =>
  !term || texts.some((text) => fold(text).includes(term));

/** La página pedida, acotada a las que hay (al filtrar puede quedar fuera). */
export const paginate = <T>(items: T[], page: number, pageSize = PAGE_SIZE) => {
  const totalPages = Math.ceil(items.length / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  return {
    rows: items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    totalPages,
    currentPage,
  };
};

export const plural = (count: number, one: string, many: string): string =>
  count === 1 ? `1 ${one}` : `${count} ${many}`;
