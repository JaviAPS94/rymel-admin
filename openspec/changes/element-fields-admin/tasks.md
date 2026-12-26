## 1. Base de datos (project-back)

- [x] 1.1 Sacar respaldo `.bak` con la skill `respaldo-bdd` antes de tocar el esquema
- [x] 1.2 Script de precondición en `src/db/scripts/`: cada conjunto activo parsea y cumple las reglas de D3; lista los subtipos por conjunto. Hoy debe dar 0 problemas
- [x] 1.3 Migración `field-name`: `field.name nvarchar(100)`, rellenar `Transformador` (2) y `Transformador (copia)` (3), abortar si queda alguno sin nombre, NOT NULL, índice único `UQ_field_name_active` filtrado por `deleted_at IS NULL`; `down` simétrico
- [x] 1.4 Correr la migración en la base local y verificar: nombres puestos, `base` sin cambios, 28 subtipos en el 2

## 2. Back: reglas de los campos

- [x] 2.1 `Field.name` en la entidad
- [x] 2.2 `element-field.rules.ts`: tipos `ElementFieldDefinition`, `NumberValidations`, `StringValidations`; función pura que valida un arreglo de campos y devuelve los problemas con su ruta (`fields[n].…`); conversión arreglo ↔ objeto `base` conservando el orden y omitiendo validaciones vacías
- [x] 2.3 Tests de las reglas: el conjunto 2 real no da problemas; clave inválida, repetida y `specification`; tipo no admitido; atributos ajenos al tipo; `positives`+`negatives`; `integer` con decimales; `min > max`; `minLength > maxLength`; `group` fuera de rango o con repetidos; `pattern` que no compila; `value` que no cumple; ida y vuelta arreglo ↔ objeto idéntica

## 3. Back: administración de conjuntos

- [x] 3.1 DTOs de crear y editar (`name`, `fields`) con la forma; las reglas cruzadas las aplica el servicio y responde 400 con la lista de problemas
- [x] 3.2 `GET /field/admin` con `name`; `GET /field/:id` (ADMIN) con campos en orden y subtipos activos que lo usan, declarado después de `admin` y `by-design-subtype`
- [x] 3.3 `POST /field` y `PATCH /field/:id`: nombre único entre activos (sin mayúsculas ni tildes), 404 si está borrado, traducir 2601/2627 a 409
- [x] 3.4 Claves que desaparecen: 409 con `assertFieldCompatible` por cada tipo de los subtipos activos del conjunto; `warnings` si las usa una celda `elementKey` de una plantilla activa (`sheet.cells`) o de un borrador (`template_draft.document`)
- [x] 3.5 `POST /field/:id/duplicate` con nombre `«<nombre> (copia)»` numerado; `DELETE /field/:id` lógico con 409 si lo usa algún subtipo activo
- [x] 3.6 `SubTypeService.assertFieldExists`: rechazar un conjunto borrado (ya filtraba `deletedAt: IsNull()`; solo se verificó)
- [x] 3.7 Tests del servicio y del controlador: los escenarios de `element-field-catalog`, incluido 403 para `DESIGN` y `NORM` y que `GET /sub-type/:typeId/type` devuelve el mismo `field.base` tras guardar sin cambios

## 4. Admin: servicio y lista

- [x] 4.1 Tipos y servicio en `services/` para los endpoints nuevos y el `name` en `FieldAdminItem`
- [x] 4.2 Página `/fields` (ADMIN): tabla con nombre, claves y subtipos; crear (modal con nombre), duplicar, borrar con confirmación y deshabilitado si está en uso
- [x] 4.3 Ruta en `App.tsx`, entrada «Campos del elemento» en «Catálogos» (`adminOnly`) y `navSections.spec.tsx` al día

## 5. Admin: editor

- [x] 5.1 Página `/fields/:id`: nombre, subtipos que lo usan, lista de campos con agregar, quitar, subir y bajar; aviso de cambios sin guardar
- [x] 5.2 Panel del campo: clave, etiqueta, tipo, valor por defecto, referencia SAP, ayuda; validaciones según el tipo (casillas, números, lista de valores permitidos, patrón con prueba); limpiar con aviso al cambiar de tipo
- [x] 5.3 Validación en la pantalla con las mismas reglas que el back para avisar antes de guardar; errores 400 del servidor llevados al campo y atributo que señalan
- [x] 5.4 Al guardar: resumen de claves quitadas; 409 de formato con el campo señalado; `warnings` mostradas
- [x] 5.5 Vista previa con los inputs como en el cliente y los mismos mensajes de `validateNumberField` / `validateStringField`
- [x] 5.6 `SubTypeFormModal`: selector con nombre del conjunto y enlace «Editar campos»
- [x] 5.7 Tests de las pantallas: lista, borrar en uso, editar y guardar, error 400 en un campo, 409 por clave en uso, cambiar de tipo, vista previa

## 6. Cierre

- [x] 6.1 Prueba real en la base local con `src/db/scripts/check-field-admin-flow.ts` (servicios de Nest): leer, guardar sin cambios, corregir la ayuda de `primaryVoltage`, rechazo al quitar `connection` del 2, quitarla del 3, 400 por valor fuera del grupo, duplicar y borrar la copia; lo que recibe el cliente por `findAllWithFieldsByType` refleja el cambio. Deja la base como estaba. Falta recorrer las pantallas en el navegador
- [x] 6.2 `project-back`: lint, 559 tests y build. `project-admin`: `tsc -b`, 346 tests y build; lint limpio en lo nuevo (los 22 errores de `eslint .` ya estaban en otros archivos)
- [x] 6.3 Actualizar las tareas de Notion «Campos del elemento administrables por subtipo (servidor)» y «Pantalla de campos del elemento y sus validaciones (admin)»
