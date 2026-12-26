## 1. Base de datos (project-back)

- [x] 1.1 Sacar respaldo `.bak` con la skill `respaldo-bdd`
- [x] 1.2 Migración `sub-type-accessory`: tabla, FK a `sub_type` y `semi_finished`, índice único `(sub_type_id, item_id, semi_finished_id)`; `down` la borra
- [x] 1.3 Correr la migración y verificar la tabla

## 2. Back

- [x] 2.1 Entidad `SubTypeAccessory` y reglas puras de validación de la lista (ruta de cada problema)
- [x] 2.2 `GET /sub-type/:id/accessories` (ADMIN, NORM, DESIGN) con la forma de la norma; también para subtipos borrados
- [x] 2.3 `PUT /sub-type/:id/accessories` (ADMIN): semielaborados activos, 404 si el subtipo está borrado, reemplazo en transacción
- [x] 2.4 `accessoryCount` en `GET /sub-type/admin`
- [x] 2.5 Tests de reglas, servicio y roles

## 3. Admin

- [x] 3.1 Tipos, servicio y hooks (accesorios del subtipo, búsqueda en el ERP, semielaborados)
- [x] 3.2 Acción «Accesorios sugeridos» y conteo en la fila del subtipo; ruta nueva
- [x] 3.3 Pantalla: buscador del ERP con «Agregar», tabla editable (cantidad, semielaborado, ordenar, quitar), copiar de otro subtipo, guardar con errores por fila y aviso de cambios sin guardar
- [x] 3.4 Tests de la pantalla
- [x] 3.6 Ajuste (2026-12-26): «Agregar y guardar» y «Copiar» guardan en el momento; barra fija al pie con «Guardar cambios» y «Descartar» para los demás cambios pendientes; tests
- [x] 3.5 Ajuste (2026-12-26): resultados del ERP paginados de 10 en 10 y selección múltiple (casillas, seleccionar página, seleccionar todos, «Agregar seleccionados», «Limpiar»); tests de paginación y selección

## 4. Cierre

- [x] 4.1 Prueba real con `src/db/scripts/check-subtype-accessories-flow.ts`: búsqueda en el ERP, guardar en `CV`, forma de la norma, conteo, 400 por semielaborado inexistente, reemplazo; deja la base como estaba
- [x] 4.2 `project-back`: lint, 576 tests y build. `project-admin`: `tsc -b`, 355 tests, build y lint limpio en lo nuevo
- [x] 4.3 Actualizar la tarea de Notion
