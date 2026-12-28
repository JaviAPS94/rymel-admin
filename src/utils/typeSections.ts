/** Secciones del tipo. La elegida va en la URL (`?tab=`) para volver a ella desde «Configurar». */
export const TYPE_SECTIONS = ['subtipos', 'formato', 'siesa'] as const;
export type TypeSection = (typeof TYPE_SECTIONS)[number];

/** Ruta del detalle del tipo abierto en una sección. */
export const typeSectionHref = (typeId: number, section: TypeSection = 'subtipos') =>
  section === 'subtipos' ? `/types/${typeId}` : `/types/${typeId}?tab=${section}`;
