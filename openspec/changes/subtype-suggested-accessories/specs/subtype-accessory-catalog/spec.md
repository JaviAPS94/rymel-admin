## ADDED Requirements

### Requirement: Accesorios sugeridos de un subtipo
Cada subtipo SHALL poder tener una lista ordenada de accesorios sugeridos. Cada fila SHALL guardar el ítem del ERP (`itemId`, referencia, descripción, unidad, costo promedio y último costo, como vinieron al agregarlo), una cantidad mayor que 0 con hasta 4 decimales y un semielaborado activo. El mismo ítem MUST NOT repetirse en el mismo semielaborado del subtipo.

#### Scenario: Mismo ítem en dos semielaborados
- **WHEN** el subtipo `CV` sugiere el aceite 2634 en TanquePintado y en EnsambleFinal
- **THEN** se guardan las dos filas

#### Scenario: Repetido en el mismo semielaborado
- **WHEN** se envía el aceite 2634 dos veces en TanquePintado
- **THEN** responde 400 en `accessories[1]` y no cambia nada

### Requirement: Leer con la forma de la norma
`GET /sub-type/:id/accessories` SHALL devolver los accesorios en orden, cada uno con `id` (el del ERP), `reference`, `description`, `unitOfMeasurement`, `averageCost`, `lastCost`, `value` (la cantidad) y `semiFinished { id, name, code }`, la forma que guarda la norma en `accesories`. SHALL estar abierto a `ADMIN`, `NORM` y `DESIGN`, y SHALL responder también para un subtipo borrado.

#### Scenario: Leer
- **WHEN** el cliente pide los accesorios de `CV`
- **THEN** recibe la lista en el orden guardado, y cada fila se puede agregar tal cual a un elemento

#### Scenario: Subtipo sin sugerencias
- **WHEN** se piden los de un subtipo sin filas
- **THEN** responde una lista vacía

### Requirement: Reemplazar la lista
`PUT /sub-type/:id/accessories` (solo `ADMIN`) SHALL reemplazar la lista completa en una transacción. El orden del arreglo SHALL ser el orden guardado. Un error SHALL responder 400 con la ruta (`accessories[2].quantity`) y MUST NOT cambiar nada. Un subtipo borrado o inexistente SHALL dar 404. Una lista vacía SHALL borrar todas las sugerencias.

#### Scenario: Cantidad inválida
- **WHEN** una fila trae `quantity: 0` o `1.23456`
- **THEN** responde 400 en `accessories[n].quantity`

#### Scenario: Semielaborado borrado
- **WHEN** una fila apunta a un semielaborado borrado
- **THEN** responde 400 en `accessories[n].semiFinishedId`

#### Scenario: Otros roles
- **WHEN** un usuario `NORM` llama a `PUT`
- **THEN** responde 403

### Requirement: Conteo en la lista de subtipos
`GET /sub-type/admin` SHALL incluir `accessoryCount` en cada subtipo.

#### Scenario: Conteo
- **WHEN** `CV` tiene 3 accesorios sugeridos
- **THEN** su fila trae `accessoryCount: 3`
