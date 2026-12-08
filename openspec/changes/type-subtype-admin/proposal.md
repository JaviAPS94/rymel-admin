## Why

Los tipos y subtipos de producto (`type` / `sub_type`) que el cliente usa para normas y elementos (`GET /type`, `GET /sub-type/:typeId/type`) hoy solo se pueden leer: no hay forma de crear, corregir ni retirar uno sin tocar la base a mano. Además, el código del subtipo no es un dato decorativo. `project-front` lo copia dentro de la referencia SAP de cada elemento (`ElementForm.tsx:651`), y más adelante se va a usar también un código por **tipo**, que hoy no existe. Antes de que esos códigos tengan más consumidores, deben tener un dueño, reglas de unicidad y protección contra cambios que rompan datos ya emitidos.

Medido en la base `project` el 2026-12-07:

- **1** tipo (`1002 Transformador`). La tabla `type` **no tiene columna de código**.
- **28** subtipos, todos con `code` lleno, pero la columna es `nvarchar(255) NULL` **sin índice único**: nada impide duplicados ni vacíos.
- **36** elementos, repartidos en 7 subtipos (`CV` 14, `CVTC` 8, `CVTR` 7, `CVFM` 4, `AUFM`, `PM` y `SEF` 1 cada uno). **Los 36** contienen el código de su subtipo en `element.sap_refence` (p. ej. `1-25-220-120-CVFM-CG-NTCA-CO-ST`). Es una copia en texto, sin llave: si cambia el código, los elementos viejos quedan desalineados sin que nadie se entere.
- `Pedestal Radial Frente Muerto` tiene código `PRFV`. Por el patrón de sus hermanos (`CVFM`, `AUFM`) lo esperado es `PRFM`, y la heurística de sugerencia de este change también propone `PRFM`. Parece un error de captura. Como no tiene elementos, todavía se puede corregir sin costo.
- `deleted_at` existe en ambas tablas, pero es una columna simple: ni `TypeService` ni `SubTypeService` la filtran. Hoy no hay filas marcadas, así que el defecto está latente.

## What Changes

**project-back**

- Migración: `type.code` (`nvarchar(20)`, NOT NULL, único), que se rellena con `TRAFO` para `Transformador` (valor definido por el responsable). `sub_type.code` pasa a NOT NULL y único. La unicidad **incluye las filas borradas**, porque su código sigue escrito en las referencias SAP de sus elementos.
- CRUD de administración (solo `ADMIN`) para tipos y subtipos. Las listas `/admin` llevan el conteo de uso (subtipos por tipo, elementos por subtipo) y si el código está bloqueado.
- **Regla de bloqueo**: el código de un subtipo con al menos un elemento (contando también los borrados) es de solo lectura. El back lo rechaza con 409, sin depender de que el admin lo oculte.
- **Borrado lógico**: `DELETE` marca `deleted_at`. `GET /type`, `GET /sub-type/:typeId/type` y `GET /sub-type/all` dejan de devolver lo borrado. `GET /sub-type/:id` y las relaciones desde `element` lo siguen resolviendo, para que normas y elementos existentes no se rompan. Un tipo con subtipos activos no se puede borrar (409).
- `GET /type` agrega `code` a su respuesta. Es un campo nuevo y no rompe a nadie.

**project-admin**

- Pantalla nueva «Tipos y subtipos» (`/types`, solo `ADMIN`) en «Catálogos»: lista de tipos y, al elegir uno, sus subtipos, con crear, editar y borrar en modales.
- El código **se sugiere automáticamente** a partir del nombre mientras el usuario escribe, aprendiendo de los subtipos hermanos (prefijo y abreviaturas ya usadas). El usuario puede sobrescribirlo, y se valida el formato y la unicidad antes de guardar.
- Los subtipos con código bloqueado muestran el código de solo lectura y explican por qué (cuántos elementos lo usan).
- Un subtipo nuevo pide también su **campo** (`field`) y su **tipo de diseño** (`design_type`), porque el cliente los necesita (`subtype.controller.ts` lee `field.base` sin comprobar nulos).

**project-front**: no cambia. Sigue consumiendo los mismos endpoints. Solo deja de ver los subtipos borrados en los selectores.

## Capabilities

### New Capabilities
- `type-subtype-catalog`: contrato del back para tipos y subtipos: códigos obligatorios y únicos, bloqueo del código en uso, borrado lógico y su efecto en las lecturas existentes, CRUD de administración.
- `type-subtype-admin`: pantalla del admin para administrar tipos y subtipos, con sugerencia automática del código editable y presentación del bloqueo.

### Modified Capabilities
- `admin-navigation`: «Catálogos» suma «Tipos y subtipos», visible solo para `ADMIN`.

## Impact

- **Repos**: `project-back` (migración, entidades, servicios, controladores, DTOs) y `project-admin` (página, servicio, modales, navegación, ruta). `project-front` no cambia de código, pero sí de comportamiento visible: desaparecen de sus selectores los subtipos que se borren.
- **Base**: una migración sobre `type` y `sub_type`. Antes de correrla se saca respaldo con `respaldo-bdd`.
- **Orden de despliegue**: primero `project-back` (migración y endpoints), después `project-admin`.
- **Fuera de alcance**: la jerarquía paralela de diseño (`design_type` / `design_subtype`, con su propio código), la reescritura de `sap_refence` de elementos existentes y el consumidor futuro de `type.code`.
