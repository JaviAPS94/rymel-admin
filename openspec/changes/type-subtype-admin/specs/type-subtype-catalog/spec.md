## ADDED Requirements

### Requirement: Código obligatorio, con formato y único
Todo tipo y todo subtipo SHALL tener un código de 1 a 10 caracteres, solo letras mayúsculas A–Z y dígitos (`^[A-Z0-9]{1,10}$`). El back SHALL guardarlo en mayúsculas y sin espacios alrededor. Los códigos de tipo SHALL ser únicos entre todos los tipos. Los códigos de subtipo SHALL ser únicos entre **todos** los subtipos de todos los tipos, porque la referencia SAP del elemento no lleva el tipo. La unicidad MUST contar también las filas borradas, porque su código sigue escrito en las referencias SAP ya emitidas. La base SHALL hacer cumplir la unicidad con un índice único y no solo con validación en el servicio.

#### Scenario: Código con guion
- **WHEN** se crea un subtipo con código `CV-X`
- **THEN** el back responde 400 y no guarda nada, porque el guion es el separador de `sap_refence`

#### Scenario: Código en minúsculas
- **WHEN** se crea un subtipo con código ` cvel2 `
- **THEN** se guarda como `CVEL2`

#### Scenario: Código ya usado por un subtipo de otro tipo
- **WHEN** se crea un subtipo con un código que ya tiene otro subtipo, sea del mismo tipo o de otro
- **THEN** el back responde 409 con un mensaje que nombra el subtipo dueño del código

#### Scenario: Código de un subtipo borrado
- **WHEN** se crea un subtipo con el código de un subtipo borrado lógicamente
- **THEN** el back responde 409 e indica que el código pertenece a un subtipo borrado que se puede restaurar

#### Scenario: Migración de los datos existentes
- **WHEN** corre la migración sobre la base con 1 tipo y 28 subtipos
- **THEN** `type.code` queda `TRAFO` para `Transformador`, ambas columnas quedan NOT NULL con índice único, y ningún código de subtipo cambia

### Requirement: Nombre obligatorio y único entre hermanos activos
El nombre SHALL ser obligatorio y SHALL guardarse sin espacios alrededor. Dos tipos activos MUST NOT compartir nombre, y dos subtipos activos del mismo tipo MUST NOT compartir nombre. La comparación no distingue mayúsculas ni tildes.

#### Scenario: Nombre repetido en el mismo tipo
- **WHEN** se crea en `Transformador` un subtipo llamado `convencional`
- **THEN** el back responde 409 porque ya existe `Convencional` activo en ese tipo

### Requirement: Código del subtipo bloqueado cuando está en uso
El código de un subtipo con al menos un elemento asociado, contando los elementos borrados, SHALL ser de solo lectura. El campo (`field`) del subtipo SHALL bloquearse con la misma regla, porque los `values` de sus elementos están escritos con las claves de ese campo. El back MUST rechazar con 409 un cambio de código o de campo en un subtipo bloqueado, aunque el pedido no venga del admin. Si el pedido repite el valor actual, no es un cambio y no se rechaza. El nombre y el tipo de diseño del subtipo SHALL seguir editables.

#### Scenario: Cambiar el código de un subtipo con elementos
- **WHEN** se pide cambiar el código de `Convencional` (`CV`, 14 elementos) a `CVN`
- **THEN** el back responde 409 indicando que 14 elementos ya llevan `CV` en su referencia SAP, y el código no cambia

#### Scenario: Cambiar el código de un subtipo sin elementos
- **WHEN** se pide cambiar el código de `Pedestal Radial Frente Muerto` (0 elementos) de `PRFV` a `PRFM`
- **THEN** el cambio se guarda

#### Scenario: Renombrar un subtipo con elementos
- **WHEN** se cambia solo el nombre de un subtipo con elementos
- **THEN** el cambio se guarda y el código se conserva

### Requirement: Listas de administración con uso
El back SHALL exponer, solo para `ADMIN`, `GET /type/admin`, `GET /sub-type/admin` y `GET /field/admin`. La primera lista los tipos con su código y su número de subtipos activos. La segunda lista los subtipos de todos los tipos, cada uno con `id`, `name`, `code`, `typeId`, `fieldId`, `designTypeId`, `elementCount` y `codeLocked`. Ambas SHALL aceptar `includeDeleted=true` para incluir las filas borradas con su `deletedAt`. Sin ese parámetro, solo devuelven activas.

#### Scenario: Campos para el selector
- **WHEN** un `ADMIN` pide `GET /field/admin`
- **THEN** recibe cada campo activo con su `id`, las claves de su `base` y cuántos subtipos activos lo usan. `GET /field` sigue devolviendo las claves fusionadas, sin ids, porque así lo usan las plantillas

#### Scenario: Lista de subtipos con uso
- **WHEN** un `ADMIN` pide `GET /sub-type/admin`
- **THEN** recibe los 28 subtipos, `CV` con `elementCount: 14` y `codeLocked: true`, y `PRFV` con `elementCount: 0` y `codeLocked: false`

#### Scenario: Usuario sin rol ADMIN
- **WHEN** un usuario con rol `DESIGN` o `NORM` pide cualquier endpoint de administración de tipos o subtipos
- **THEN** recibe 403

### Requirement: Crear y editar tipos y subtipos
El back SHALL exponer, solo para `ADMIN`, `POST /type`, `PATCH /type/:id`, `POST /sub-type` y `PATCH /sub-type/:id`. Un subtipo SHALL crearse con `name`, `code`, `typeId`, `fieldId` y `designTypeId`, todos obligatorios. El tipo, el campo y el tipo de diseño MUST existir, y el tipo MUST estar activo. El tipo de un subtipo MUST NOT cambiar después de creado. Editar una fila borrada SHALL responder 404.

#### Scenario: Subtipo sin campo
- **WHEN** se crea un subtipo sin `fieldId`
- **THEN** el back responde 400, porque `GET /sub-type/:typeId/type` lee `field.base` de cada subtipo

#### Scenario: Subtipo en un tipo borrado
- **WHEN** se crea un subtipo cuyo `typeId` es un tipo borrado
- **THEN** el back responde 409

### Requirement: Borrado lógico y restauración
`DELETE /type/:id` y `DELETE /sub-type/:id` (solo `ADMIN`) SHALL marcar `deleted_at` sin borrar la fila. Un subtipo con elementos SHALL poder borrarse: sus elementos lo conservan. Un tipo con subtipos activos MUST NOT poder borrarse (409); primero se borran sus subtipos. `POST /type/:id/restore` y `POST /sub-type/:id/restore` SHALL limpiar `deleted_at`. Restaurar un subtipo cuyo tipo está borrado, o cuyo nombre ya usa un hermano activo, SHALL responder 409.

#### Scenario: Borrar un subtipo con elementos
- **WHEN** se borra `Convencional con TC` (8 elementos)
- **THEN** la fila queda con `deleted_at`, y los 8 elementos siguen mostrando su subtipo y su código

#### Scenario: Borrar un tipo con subtipos activos
- **WHEN** se borra `Transformador` teniendo 28 subtipos activos
- **THEN** el back responde 409 con el número de subtipos activos

#### Scenario: Restaurar un subtipo borrado
- **WHEN** se restaura un subtipo borrado cuyo tipo está activo y cuyo nombre no lo usa ningún hermano activo
- **THEN** vuelve a aparecer en `GET /sub-type/:typeId/type` con su mismo código

### Requirement: Las lecturas del cliente omiten lo borrado
`GET /type`, `GET /sub-type/:typeId/type` y `GET /sub-type/all` MUST NOT devolver filas con `deleted_at`. `GET /sub-type/:id` y las relaciones que cargan el subtipo desde `element` y `norm` SHALL seguir resolviendo subtipos borrados, para que normas y elementos existentes se sigan viendo y editando. `GET /type` SHALL incluir `code` en cada tipo. El resto de su forma de respuesta y la de los endpoints de subtipos MUST NOT cambiar.

#### Scenario: Selector del cliente
- **WHEN** hay un subtipo borrado en `Transformador` y el cliente pide `GET /sub-type/1002/type`
- **THEN** la lista no lo incluye

#### Scenario: Elemento de un subtipo borrado
- **WHEN** se abre en el cliente una norma cuyo elemento usa un subtipo borrado
- **THEN** el elemento muestra su subtipo y su código como antes

#### Scenario: Tipo con código
- **WHEN** el cliente pide `GET /type`
- **THEN** cada tipo trae `id`, `name`, `code`, `createdAt`, `updatedAt` y `deletedAt` (siempre `null`)
