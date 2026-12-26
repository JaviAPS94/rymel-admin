## Why

El administrador ya define los campos y los accesorios sugeridos de cada subtipo (changes `element-fields-admin` y `subtype-suggested-accessories`). En el cliente, los campos ya salen del subtipo, pero los accesorios empiezan vacíos y la validación `pattern` no funciona porque el patrón llega de la base como texto.

## What Changes

- Al agregar un elemento nuevo a una norma (`project-front`), el formulario pide `GET /sub-type/:id/accessories` y precarga los sugeridos en el campo `accesories`, con su cantidad y semielaborado, y muestra un aviso. Al editar un elemento existente no se toca nada.
- Quitar un accesorio o cambiar su cantidad afecta solo esa fila (ítem del ERP y semielaborado), no todas las del mismo ítem.
- `validateStringField` acepta `pattern` como texto o como expresión regular. Si el patrón es inválido, no se valida con él, en vez de romper.
- Fuera de alcance: refrescar los costos de los accesorios desde el ERP. Hoy nada lee esos costos.

## Impact

- `project-front`: `store/apis/subTypeApi.tsx`, `components/norms/ElementForm.tsx`, `AccesoriesTable.tsx`, `accessoryAssignment.ts`, `commons/functions.ts`, `commons/types.ts`.
- No hay cambios en `project-back`; usa la ruta del change `subtype-suggested-accessories`.
