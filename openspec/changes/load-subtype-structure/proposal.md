## Why

Al agregar un elemento a una norma, el cliente carga los campos y los accesorios sugeridos del subtipo elegido. A veces conviene partir de la estructura de otro subtipo, por ejemplo de uno que ya tiene sus accesorios sugeridos.

## What Changes

- Cliente: botón «Cargar de otro subtipo» en el formulario del elemento, al crear y al editar.
- Modal con Tipo y Subtipo (Select de `@rymel/ui`), que resume lo que se va a cargar («5 campos · 2 accesorios sugeridos»).
- Carga los campos del conjunto de ese subtipo, conservando lo escrito en las claves comunes, y cambia los accesorios por sus sugeridos. La especificación no cambia.
- Si hay datos escritos o accesorios distintos de los precargados, pide confirmación.
- El elemento sigue siendo de su subtipo: su referencia SAP y su descripción usan la estructura de su subtipo.

## Capabilities

### New Capabilities
- `load-subtype-structure`: cargar en un elemento la estructura de otro subtipo.

### Modified Capabilities

## Impact

- project-front: `subTypeStructure.ts`, `LoadSubTypeStructureModal.tsx`, `ElementForm`, `NormForm` (pasa el tipo), `accessoryAssignment.ts` (exporta `accessoriesField`).
- Sin cambios en el servidor ni en el admin: usa `GET /type`, `GET /sub-type/:id/type` y `GET /sub-type/:id/accessories`.
