import type { ComponentType } from "react";
import {
  IconBarcode,
  IconBoxSeam,
  IconClipboardList,
  IconFileDescription,
  IconFileSpreadsheet,
  IconForms,
  IconGhost2,
  IconHome,
  IconHierarchy2,
  IconMathFunction,
  IconPuzzle,
  IconRuler2,
  IconSitemap,
  IconUserCog,
  IconUsers,
} from "@tabler/icons-react";
import type { NavItem, NavSection } from "@rymel/ui";

/**
 * Secciones de la barra del admin: qué destinos hay, cuáles son solo para
 * ADMIN y cuándo se encienden. Todo destino debe tener ruta en `App.tsx`
 * (lo comprueba `navSections.spec.tsx`).
 */

interface ItemConfig {
  href: string;
  label: string;
  /** Línea de ayuda en el menú y en la tarjeta del Dashboard. */
  description: string;
  icon: ComponentType<{ className?: string }>;
  /** Solo para administradores. */
  adminOnly?: boolean;
}

interface SectionConfig {
  label: string;
  icon: ComponentType<{ className?: string }>;
  href?: string;
  items?: ItemConfig[];
}

/**
 * Agrupado como las tres secciones del cliente, en el orden en que se trabaja
 * allí: la norma (especificaciones técnicas), el diseño y la lista de
 * materiales. Usuarios queda aparte en Administración.
 */
export const SECTIONS: SectionConfig[] = [
  { label: "Dashboard", icon: IconHome, href: "/dashboard" },
  {
    label: "Especificaciones técnicas",
    icon: IconClipboardList,
    items: [
      { href: "/types", label: "Tipos y subtipos", description: "Tipos de producto, sus subtipos, sus códigos y sus accesorios sugeridos", icon: IconHierarchy2, adminOnly: true },
      { href: "/fields", label: "Campos del elemento", description: "Los datos que pide el cliente por subtipo y sus validaciones", icon: IconForms, adminOnly: true },
    ],
  },
  {
    label: "Diseño",
    icon: IconRuler2,
    items: [
      { href: "/templates", label: "Plantillas", description: "La base sobre la que calculan los diseñadores", icon: IconFileSpreadsheet, adminOnly: true },
      { href: "/formulas", label: "Fórmulas", description: "Fórmulas de diseño y de costo de las hojas", icon: IconMathFunction, adminOnly: true },
      { href: "/design-code-rules", label: "Reglas de código", description: "Tablas que generan el código de diseño", icon: IconBarcode, adminOnly: true },
      { href: "/designs", label: "Diseños", description: "Los diseños del cliente, sus hojas y costos", icon: IconFileDescription, adminOnly: true },
    ],
  },
  {
    label: "Listas de materiales",
    icon: IconBoxSeam,
    items: [
      { href: "/bom", label: "Listados de materiales", description: "Cada uno con su árbol de semielaborados", icon: IconSitemap },
      { href: "/semi-finished", label: "Semielaborados", description: "Catálogo de nodos de los listados de materiales", icon: IconPuzzle, adminOnly: true },
      { href: "/phantom-items", label: "Fantasmas", description: "Ítems fantasma por proceso y sus componentes", icon: IconGhost2 },
    ],
  },
  {
    label: "Administración",
    icon: IconUserCog,
    items: [
      { href: "/users", label: "Usuarios", description: "Quién entra al sistema y con qué roles", icon: IconUsers },
    ],
  },
];

/** Una ruta pertenece a un destino si es él o una pantalla bajo él (`/bom/12`). */
export const isUnder = (location: string, href: string) =>
  location === href || location.startsWith(`${href}/`);

const iconOf = (Icon: ComponentType<{ className?: string }>) => (
  <Icon className="h-[18px] w-[18px]" />
);

/** Secciones visibles para el usuario, con la activa marcada según la ruta. */
export const buildSections = (location: string, isAdmin: boolean): NavSection[] =>
  SECTIONS.map(({ icon, items, ...section }) => {
    const visible: NavItem[] | undefined = items
      ?.filter((item) => isAdmin || !item.adminOnly)
      .map((item) => ({
        href: item.href,
        label: item.label,
        description: item.description,
        icon: iconOf(item.icon),
        active: isUnder(location, item.href),
      }));
    return {
      ...section,
      icon: iconOf(icon),
      items: visible,
      active: section.href
        ? isUnder(location, section.href)
        : Boolean(visible?.some((item) => item.active)),
    };
  }).filter((section) => !section.items || section.items.length > 0);

