## 1. Base de datos (project-back)

- [x] 1.1 Sacar respaldo `.bak` con la skill `respaldo-bdd` antes de tocar el esquema
- [x] 1.2 Script de precondición en `src/db/scripts/`: cuenta `sub_type.code` nulos, vacíos y duplicados (sin distinguir mayúsculas) y tipos sin fila; hoy debe dar 0 en todo
- [x] 1.3 Migración `type-subtype-codes`: `type.code nvarchar(20)`, rellenar `TRAFO` en `1002`, abortar si queda algún tipo sin código, ambas columnas `NOT NULL`, índices únicos `UQ_type_code` y `UQ_sub_type_code` sin filtro; `down` simétrico sin tocar `deleted_at`
- [x] 1.4 Correr la migración en la base local y verificar: 1 tipo con `TRAFO`, 28 subtipos sin cambios de código, los dos índices creados

## 2. Back: entidades, validación y lecturas

- [x] 2.1 `Type.code` en la entidad; `SubType.code` sin `nullable` y con `length: 20`; `deletedAt` se queda como `@Column` (no `@DeleteDateColumn`, ver D4)
- [x] 2.2 Constante compartida de formato `^[A-Z0-9]{1,10}$` y normalización (trim, mayúsculas) usada por los DTOs de crear y editar tipo y subtipo
- [x] 2.3 Filtrar `deletedAt: IsNull()` en `GET /type`, `GET /sub-type/:typeId/type` y `GET /sub-type/all`; dejar sin filtro `GET /sub-type/:id`
- [x] 2.4 Test: con un subtipo borrado, las tres lecturas lo omiten, `GET /sub-type/:id` lo devuelve, y los mappers de `element` y `norm` siguen resolviendo `subType.code`

## 3. Back: administración de tipos

- [x] 3.1 `GET /type/admin?includeDeleted` (ADMIN) con `subTypeCount` de subtipos activos
- [x] 3.2 `POST /type` y `PATCH /type/:id`: nombre único entre activos (sin distinguir mayúsculas ni tildes), código con formato y único incluidos los borrados, mensaje 409 que nombra al dueño; editar uno borrado da 404
- [x] 3.3 `DELETE /type/:id` lógico, 409 si tiene subtipos activos (con el conteo); `POST /type/:id/restore` con revalidación de nombre
- [x] 3.4 Traducir errores 2601/2627 de SQL Server a 409 en crear, editar y restaurar
- [x] 3.5 Tests del servicio y del controlador, incluido 403 para `DESIGN` y `NORM`

## 4. Back: administración de subtipos

- [x] 4.1 `GET /sub-type/admin?includeDeleted` (ADMIN), declarado antes de `:id`: todos los tipos, con `elementCount` y `codeLocked` desde un `GROUP BY` sobre `element` sin filtrar `element.deleted_at`
- [x] 4.2 `POST /sub-type`: `name`, `code`, `typeId`, `fieldId`, `designTypeId` obligatorios; tipo activo y campo y tipo de diseño existentes; nombre único entre activos del tipo; código único global incluidos los borrados
- [x] 4.3 `PATCH /sub-type/:id`: `typeId` no editable; 409 si cambia `code` o `fieldId` con elementos (repetir el valor actual no cuenta como cambio); nombre y `designTypeId` editables siempre
- [x] 4.4 `DELETE /sub-type/:id` lógico, permitido con elementos; `POST /sub-type/:id/restore` con 409 si el tipo está borrado o el nombre choca
- [x] 4.5 Tests: `CV` (14 elementos) rechaza cambiar código y campo pero acepta renombrar; `PRFV` (0 elementos) acepta pasar a `PRFM`; código de un subtipo borrado da 409 con pista de restaurar
- [x] 4.6 `GET /field/admin` (ADMIN): cada campo activo con su id, las claves de `base` y los subtipos activos que lo usan. `GET /field` devuelve las claves fusionadas sin ids y no sirve para elegir; la tabla no tiene nombre

## 5. Admin: servicio y sugerencia de código

- [x] 5.1 Tipos en `src/types/` y `typeSubtypeService` en `src/services/` (listas admin, crear, editar, borrar, restaurar), más lectura de `field/admin` y `design/types` para los selectores
- [x] 5.2 `suggestCode(name, siblings, takenCodes)` en `src/utils/`: prefijo del hermano más largo, abreviaturas aprendidas, iniciales con siglas enteras y sin palabras de enlace, dos letras para una sola palabra, sufijo numérico si está tomado
- [x] 5.3 Test con el fixture de los 28 subtipos reales, *leave-one-out*: al menos 22 aciertos, `Pedestal Radial Frente Muerto → PRFM`, `Pedestal Radial Antifraude → PRAF`, `Reactor → RE`, sufijo `PRAF2` cuando `PRAF` está tomado

## 6. Admin: pantalla

- [x] 6.1 Página `TypeSubtypePage` en `/types` (ruta en `App.tsx`, solo ADMIN): tipos arriba, con autoelección si hay uno solo; subtipos del elegido debajo, con filtro por nombre o código, número de elementos e indicador de código bloqueado
- [x] 6.2 Modal de tipo: nombre, código sugerido y editable (con «Volver a sugerir»), validación de formato y unicidad local, y error 409 del back junto al campo
- [x] 6.3 Modal de subtipo: nombre, código, campo y tipo de diseño; preselección de campo (el más usado del tipo) y de tipo de diseño (el del hermano prefijo); en edición, código y campo de solo lectura cuando `codeLocked`, con «N elementos ya llevan este código en su referencia SAP»
- [x] 6.4 Borrar con confirmación (con elementos: aviso de que los conservan y de que el código queda reservado); botón de borrar tipo deshabilitado con subtipos activos; interruptor «Mostrar borrados» con «Restaurar»
- [x] 6.5 Entrada «Tipos y subtipos» en «Catálogos» (`navSections.tsx`, `adminOnly`) y actualizar `navSections.spec.tsx`
- [x] 6.6 Tests de la página: sugerencia al escribir que no pisa una edición manual, código bloqueado en `CV`, 409 visible en el modal, borrar y restaurar

## 7. Verificación y despliegue

- [x] 7.1 `npm run lint`, `npm run build` y tests en verde en `project-back` y `project-admin`
- [x] 7.2 Prueba de punta a punta en local: crear un subtipo con código sugerido, editar uno en uso, borrar y restaurar, y confirmar en `project-front` que el selector y un elemento existente (p. ej. 3051, `CV`) siguen funcionando
  - Hecho 2026-12-07: 9 comprobaciones de borrado lógico contra la base en transacción revertida (`check-subtype-soft-delete.ts`) y 23 comprobaciones HTTP en una instancia aparte en el puerto 3100, con filas `ZZE2E` borradas al final. Pendiente: mirar la pantalla en el navegador; el back en marcha (`nest start`, sin watch) hay que reiniciarlo para que tenga las rutas nuevas.
- [ ] 7.3 Orden de despliegue: respaldo → `project-back` (migración y endpoints) → `project-admin`; `project-front` sin despliegue
- [ ] 7.4 Llevar al responsable las dos preguntas abiertas: corregir `PRFV → PRFM` desde la pantalla, y la regla de bloqueo de `type.code` cuando aparezca su consumidor

## 8. Revisión de la pantalla (2026-12-07)

- [x] 8.1 `/types`: lista de tipos con búsqueda, «Mostrar borrados», paginación de 10 en 10; la fila abre el detalle
- [x] 8.2 `/types/:id`: cabecera del tipo (código, subtipos activos, editar, borrar o restaurar), subtipos con búsqueda, «Mostrar borrados», paginación con total y vuelta a la página 1; error si el id no existe
- [x] 8.3 Modal de subtipo: se crea en el tipo del detalle; la sugerencia y el campo por defecto salen de sus hermanos
- [x] 8.4 Piezas compartidas: `utils/listing.ts` (búsqueda y paginación) y `CatalogChangeDialog` (borrar y restaurar)
- [x] 8.5 Tests: `TypeListPage.spec.tsx` y `TypeDetailPage.spec.tsx` (navegación, búsqueda, paginación con 23 filas, vuelta a la página 1, id inexistente, sugerencia, bloqueo, 409, borrar y restaurar)
