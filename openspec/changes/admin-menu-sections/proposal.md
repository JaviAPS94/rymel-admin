## Why

El menú del admin tenía «Catálogos» y «Administración», que no siguen las secciones del cliente: diseño quedaba dentro de Administración. El administrador tiene que encontrar cada cosa donde se usa en el cliente: Especificaciones técnicas (normas), Diseño y Listas de materiales.

## What Changes

- Secciones del admin, en el orden del cliente:
  - Dashboard.
  - Especificaciones técnicas: Tipos y subtipos (con sus accesorios sugeridos) y Campos del elemento.
  - Diseño: Plantillas, Fórmulas, Reglas de código y Diseños.
  - Listas de materiales: Listados de materiales, Semielaborados y Fantasmas.
  - Administración: Usuarios.
- Rutas y permisos sin cambios. El Dashboard se agrupa igual, porque usa la misma configuración.
- El texto sobre el título de cada pantalla (`eyebrow`) y los textos del Dashboard y del login nombran las secciones nuevas.
- `rymel-ui` v0.3.0: `Navbar` acepta dos props opcionales, `collapseBelow` ("lg" por omisión, o "xl") y `compact`. Sin ellas, la barra se ve como siempre. El admin usa `collapseBelow="xl"` y `compact` para que quepan las cinco secciones con el menú de la cuenta.

## Impact

- `project-admin`: `components/navSections.tsx`, `components/Navbar.tsx`, `navSections.spec.tsx`, páginas de lista, Dashboard y Login. `package.json` tiene que pasar a `@rymel/ui#v0.3.0` cuando se publique la librería.
- `rymel-ui`: `src/components/Navbar.tsx` y `Navbar.spec.tsx`. `project-front` no cambia: sigue con v0.2.0 y, aunque suba a v0.3.0, se ve igual.
