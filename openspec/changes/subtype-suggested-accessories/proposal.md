## Why

Al agregar un elemento a una norma, el cliente busca y elige a mano cada accesorio en el ERP (`POST /accesory/by-name`, que consulta `getItems` por palabra clave) y le asigna el semielaborado al que va. Elementos del mismo subtipo suelen llevar los mismos accesorios, así que el cliente repite esa búsqueda cada vez. La idea es dar una ayuda inicial: el administrador define qué accesorios usa normalmente cada subtipo y el cliente los recibe precargados.

Medido el 2026-12-26 en la base `project` y en el ERP:

- Los accesorios de un elemento viven en `element.values`, bajo la clave `accesories`, como una lista de `{ id, reference, description, unitOfMeasurement, averageCost, lastCost, value, semiFinished }`. Hay 10 elementos con accesorios (7 de `CV`, 2 de `CVTR` y 1 de `PM`). La lista de materiales usa todos esos datos (change `bom-accessory-fields`).
- No hay ninguna relación guardada entre tipo o subtipo y accesorio.
- El ERP solo busca por descripción: `getItems` con la referencia `10010005` no devuelve nada, y con «ACEITE DIELECTRICO» devuelve 3 ítems. Los costos que devuelve cambian con el tiempo.
- Hay 5 semielaborados activos: Bobina, Núcleo, TanqueDeMetalmecánica, TanquePintado y EnsambleFinal.

## What Changes

**project-back**

- Tabla nueva `sub_type_accessory`: subtipo, ítem del ERP (`item_id`, referencia, descripción, unidad y costos tal como vinieron al agregarlo), cantidad por defecto, semielaborado y orden.
- `GET /sub-type/:id/accessories` (ADMIN, NORM, DESIGN): los accesorios sugeridos del subtipo, en orden, con la forma que guarda la norma.
- `PUT /sub-type/:id/accessories` (solo ADMIN): reemplaza la lista completa. Valida la cantidad, que el semielaborado esté activo y que no se repita el mismo ítem en el mismo semielaborado.

**project-admin**

- Pantalla nueva `/types/:typeId/subtypes/:id/accessories`, a la que se entra desde la fila del subtipo. Permite:
  - buscar el accesorio en el ERP con el mismo buscador que usa el cliente;
  - agregarlo con cantidad y semielaborado, y editar, ordenar y quitar los que ya están;
  - copiar los accesorios de otro subtipo del mismo tipo.
- La fila del subtipo muestra cuántos accesorios sugeridos tiene.

**project-front**: no cambia en este change. Precargar los accesorios al elegir el subtipo es la tarea «Cargar campos y accesorios sugeridos al elegir tipo y subtipo en la norma».

## Capabilities

### New Capabilities
- `subtype-accessory-catalog`: contrato del back para los accesorios sugeridos de un subtipo.
- `subtype-accessory-admin`: pantalla del admin para definirlos.

## Impact

- **Repos**: `project-back` (migración, entidad, servicio, endpoints) y `project-admin` (pantalla, servicio, acción en la fila del subtipo).
- **Base**: una tabla nueva. Antes de correrla se saca respaldo con `respaldo-bdd`.
- **Orden de despliegue**: primero `project-back`, después `project-admin`.
- **Fuera de alcance**: precargar los accesorios en el cliente, refrescar los costos desde el ERP y cambiar los accesorios de normas que ya existen.
