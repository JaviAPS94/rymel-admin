## Context

Rymel tiene **dos jerarquías de producto paralelas**, y conviene no confundirlas:

| Jerarquía | Tablas | La usa | Código |
|---|---|---|---|
| Normas / elementos | `type` → `sub_type` → `element` | `project-front` (normas, `ElementForm`) | `sub_type.code`; `type` no tiene |
| Diseños | `design_type` → `design_subtype` | diseñador y admin de diseños | `design_subtype.code` |

`sub_type.design_type_id` une las dos (los 28 subtipos apuntan a uno de los 5 `design_type`). Este change administra **solo la primera**. La segunda ya tiene sus propias rutas en `design.controller.ts` (`/design/types`, `/design/subtypes…`).

Estado medido el 2026-12-07 en la base `project`:

- `type`: 1 fila (`1002 Transformador`), columnas `id, name, created_at, updated_at, deleted_at`. **Sin código.**
- `sub_type`: 28 filas, todas con `code` (2 a 5 caracteres), `field_id = 2`, `type_id = 1002`, `deleted_at = NULL`. `code` es `nvarchar(255) NULL` sin índice. No hay duplicados ni nulos.
- `element`: 36 filas en 7 subtipos. **Las 36** contienen `-{sub_type.code}-` dentro de `sap_refence`. Lo arma `project-front` (`ElementForm.tsx:651`): `fases-potencia-tensiónP-tensiónS-{subtipo}-conexión-norma-país-espec`. Es una copia en texto. No hay llave que la mantenga sincronizada.
- Llaves: `sub_type.type_id → type`, `element.subtype_id → sub_type`.
- Backend: `TypeService` y `SubTypeService` solo leen, con `find()` sin filtro de `deletedAt`. `deletedAt` está declarado como `@Column` simple, no como `@DeleteDateColumn`.
- `SubTypeController` lee `field.base` sin comprobar nulos. Un subtipo sin campo rompería `GET /sub-type/:typeId/type`.
- Precedente en el repo: `semi-finished` ya resuelve este mismo problema. Tiene un `GET /admin` con conteo de uso, `POST`/`PATCH`/`DELETE` solo para `ADMIN`, borrado lógico con `IsNull()` explícito y `ConflictException`.

Decisiones que tomó el responsable el 2026-12-07: (1) agregar `type.code`; (2) el código de un subtipo en uso es de solo lectura; (3) el borrado es lógico.

## Goals / Non-Goals

**Goals:**
- Que tipos y subtipos se administren desde el admin, sin SQL a mano.
- Que cada tipo y subtipo tenga un código único y con formato. La base lo garantiza; no depende de la pantalla.
- Que ningún cambio desalinee las referencias SAP ya emitidas.
- Que el código se sugiera bien en el caso común y el usuario lo pueda corregir.
- Que `project-front` no necesite cambios.

**Non-Goals:**
- Administrar `design_type` / `design_subtype`.
- Reescribir `sap_refence` de elementos existentes.
- Definir dónde se usará `type.code`. El change que lo consuma decidirá su regla de bloqueo (ver Open Questions).
- Mover un subtipo a otro tipo.
- Hacer `NOT NULL` las llaves `sub_type.type_id` / `field_id` en la base. Se exigen en la API; endurecer el esquema queda para otro momento.
- Corregir `PRFV` en la migración. Es un dato de negocio y se corrige desde la pantalla nueva, con la confirmación del responsable.

## Decisions

### D1. `type.code` como columna propia

Se agrega `type.code nvarchar(20) NOT NULL`, que se rellena con `TRAFO` para `Transformador`, valor que fijó el responsable el 2026-12-07. No es lo que daría la sugerencia automática (`TR`): el código inicial es un dato de negocio y se escribe tal cual en la migración, no se calcula. La sugerencia solo aplica a los tipos que se creen desde el admin.

- *Descartado: derivar el código del nombre en cada lectura.* Si alguien renombra el tipo, el código cambia en silencio. Es justo el defecto que se quiere evitar.
- *Descartado: reutilizar el código de `design_type`.* Es otra jerarquía, sin relación 1:1 con `type`.

### D2. Unicidad global, también entre filas borradas, con índice en la base

- Índice único **no filtrado** sobre `type.code` y sobre `sub_type.code`. Los códigos de subtipo son únicos entre todos los tipos, porque `sap_refence` lleva el código del subtipo pero no el del tipo. Si dos tipos compartieran `CV`, la referencia sería ambigua.
- Se incluyen las filas borradas: un subtipo borrado sigue escrito en las referencias de sus elementos. Reutilizar su código haría que dos subtipos distintos aparecieran con la misma referencia SAP.
- `sub_type.code` pasa a `nvarchar(20) NOT NULL`. Hoy el más largo tiene 5 caracteres. La regla de 10 vive en la API y la columna deja margen para cambiarla sin otra migración.
- El servicio valida antes para dar un mensaje claro («`CV` es de Convencional»). El índice cubre la carrera entre dos administradores: los errores 2601/2627 de SQL Server se traducen a 409.
- *Descartado: índice filtrado `WHERE deleted_at IS NULL`*, como el de `sheet` o el del fantasma activo. Ahí sirve porque la fila borrada no deja huella fuera de su tabla. Aquí sí la deja, en `sap_refence`.
- *Descartado: unicidad por tipo `(type_id, code)`.* Por lo mismo: la referencia no lleva el tipo.
- Consecuencia aceptada: borrar no libera el código. Por eso entra **restaurar** (D6).

### D3. Bloqueo del código, y del campo, por uso

`codeLocked = EXISTS(element WHERE subtype_id = s.id)`, **sin filtrar** `element.deleted_at`: la referencia de un elemento borrado también puede estar ya en SAP. Se calcula con un `GROUP BY` en la consulta de la lista admin, no se guarda en una columna, para que no pueda desincronizarse.

La misma regla bloquea `field_id`. Los `values` de cada elemento son un JSON con las claves del `field` del subtipo, y cambiarle el campo dejaría esos valores sin esquema.

El back hace cumplir la regla en `PATCH`. El admin solo la refleja.

- *Descartado (por el responsable): permitir con aviso.* Deja 36 referencias desalineadas, y crecerán.
- *Descartado (por el responsable): reescribir `sap_refence`.* La referencia puede estar ya en SAP o en documentos impresos. Cambiarla aquí no cambia allá.
- *Descartado: un flag `code_locked` guardado.* Habría que mantenerlo cada vez que se crea o borra un elemento, desde `project-back` y desde scripts.

### D4. Borrado lógico con filtros explícitos, **no** con `@DeleteDateColumn`

Las tres lecturas del cliente (`/type`, `/sub-type/:typeId/type`, `/sub-type/all`) agregan `deletedAt: IsNull()`, como ya hace `semi-finished`. `deletedAt` se queda como `@Column`.

- *Descartado: cambiar a `@DeleteDateColumn` y usar `softDelete()`.* TypeORM filtraría el subtipo borrado **también en las relaciones**. `element-paginated.mapper.ts:23` y `norm-paginated.mapper.ts:47` leen `entity.subType.code` y se caerían con `subType` `undefined` en cuanto se borre un subtipo con elementos. El filtro explícito afecta solo a donde se pide.
- *Descartado: borrado físico de lo que no se usa.* Lo pidió el responsable: lógico.
- `GET /sub-type/:id` no filtra. El cliente lo usa para abrir un elemento existente.

### D5. Un tipo no se borra con subtipos activos

Se responde 409 con el conteo; no se borra en cascada.

- *Descartado: cascada lógica.* Un clic borraría 28 subtipos. Restaurar el tipo no sabría cuáles se borraron con él y cuáles ya estaban borrados, salvo que agreguemos un registro de lotes, y no lo vale con un solo tipo.

### D6. Restaurar es parte del alcance

Como D2 reserva los códigos para siempre, borrar por error sin poder restaurar dejaría el código inutilizable. `POST /:id/restore` revalida lo mismo que crear: el nombre no choca con un hermano activo y el tipo está activo.

### D7. La sugerencia de código se calcula en el admin

Es una función pura (`suggestCode(name, siblings, takenCodes)`) en `project-admin/src/utils/`. Se calcula en cada tecla, sin llamadas. El admin ya carga todos los subtipos con `includeDeleted=true` (son 28), así que tiene los hermanos y los códigos tomados. El back no sugiere nada: valida.

El algoritmo (`spec type-subtype-admin`) se probó *leave-one-out* sobre los 28 códigos reales, prediciendo cada uno a partir de los otros 27:

- Con hermanos: **22/28**. De los 6 fallos, 5 son subtipos raíz o casi raíz con convenciones propias (`Convencional→CV`, `Sumergible Radial→SUR`, `Seco Clase H→SEH`). El sexto es `PRFV`, donde sugiere `PRFM`: probablemente es el dato el que está mal.
- Sin hermanos, solo iniciales: **5/28**. Aprender de los hermanos es lo que hace útil la sugerencia.

Ese 22/28 es un test del admin con los datos reales fijados en un fixture, para que nadie lo empeore sin darse cuenta.

- *Descartado: un endpoint `POST /sub-type/suggest-code`.* Un viaje de red por tecla, a cambio de nada. La regla no es un secreto y la unicidad igual la decide el back.
- *Descartado: un diccionario fijo de abreviaturas.* Hay que mantenerlo a mano. Aprender de los hermanos se adapta solo a las convenciones que el negocio ya usa.

### D8. Endpoints en los controladores existentes, al estilo `semi-finished`

`GET /type/admin`, `POST /type`, `PATCH /type/:id`, `DELETE /type/:id`, `POST /type/:id/restore`, y lo mismo bajo `/sub-type`, todos con `@Roles(Role.ADMIN)`. Las rutas literales (`admin`, `all`) se declaran antes de `:id`. Se agrega `ParseIntPipe` en las rutas nuevas.

- *Descartado: un `TypeAdminController` aparte bajo `/admin/...`.* Rompe con el patrón ya establecido por `semi-finished` y `design-code-rules`, sin aportar aislamiento real, porque los roles ya separan.

### D8b. `GET /field/admin` para el selector de campo

Al implementar apareció que `GET /field` devuelve las claves de todos los campos **fusionadas y sin id**, que es lo que necesitan las plantillas. Además, la tabla `field` no tiene nombre (hoy hay dos filas, 2 y 3). Para elegir el campo de un subtipo se agrega `GET /field/admin` (solo `ADMIN`): cada campo con su id, sus claves y cuántos subtipos activos lo usan.

- *Descartado: cambiar `GET /field`.* Lo usa el editor de plantillas con su forma actual.
- *Descartado: ofrecer solo los ids que ya usan los subtipos.* El campo 3 no aparecería nunca.

### D9. Jerarquía en dos pantallas: lista de tipos → detalle del tipo con sus subtipos

`/types` lista los tipos con búsqueda y paginación. Al pulsar uno se abre `/types/:id`, con los datos del tipo (editar, borrar) y la tabla de sus subtipos, también con búsqueda y paginación. Es el mismo patrón que «Listados de materiales» → su árbol (`/bom` → `/bom/:id`), y la URL del detalle se puede compartir. El subtipo nuevo se crea en el tipo del detalle, sin elegirlo.

La paginación es **en el navegador**, como en Semielaborados. Las listas llegan completas porque la sugerencia y la validación del código necesitan todos los códigos tomados, y con decenas o cientos de filas paginar en el servidor solo agrega viajes de red.

Llegamos aquí después de dos revisiones del responsable el 2026-12-07:

- *Descartado: maestro-detalle en una pantalla, con la tabla de tipos arriba y los subtipos del elegido debajo.* No escala: con muchos tipos, la tabla empuja los subtipos fuera de la pantalla, y la lista de subtipos no paginaba.
- *Descartado: pestañas «Subtipos» (todos los tipos, con filtro por tipo) y «Tipos».* Escalaba, pero rompía la jerarquía: los subtipos son parte de su tipo y se administran desde él.
- *Descartado: dos paneles en una pantalla (tipos a la izquierda, subtipos a la derecha).* Es una alternativa válida, pero el responsable eligió el detalle por pantalla.
- *Descartado por ahora: paginar en el servidor.* Habría que agregar un endpoint de disponibilidad de código y otro de sugerencia, porque el admin ya no tendría todos los códigos. **Puerta de corte:** si los subtipos superan unos 2 000, o la carga de `/sub-type/admin` pasa de unos 300 ms, se pagina en el back con `?page&search&typeId` y se agrega `GET /sub-type/code-availability`.

## Risks / Trade-offs

- **[Editar en el cliente un elemento de un subtipo borrado]** El selector del cliente ya no ofrece ese subtipo. Al abrir el elemento, el valor del selector queda vacío; `currentSubTypeCode` viene del elemento, así que la referencia se sigue armando bien. → Mitigación: el modal de borrado avisa cuántos elementos usan el subtipo. Se acepta como semántica de «retirado»: lo existente se conserva, lo nuevo no lo usa. Si molesta en la práctica, el arreglo va en `project-front`: agregar al selector el subtipo actual aunque esté borrado.
- **[Rollback del back con filas ya borradas]** Si se revierte `project-back` después de borrar algo, las lecturas sin filtro vuelven a mostrar lo borrado. → Mitigación: el `down` de la migración no toca `deleted_at`. Antes de revertir, consultar `SELECT … WHERE deleted_at IS NOT NULL` y decidir.
- **[Carrera entre dos administradores]** Dos crean el mismo código a la vez. → Mitigación: el índice único de D2, con los errores 2601/2627 traducidos a 409.
- **[Crecer la regla de formato]** Si un día se necesitan guiones o minúsculas, chocan con el separador de `sap_refence`. → Mitigación: la regla vive en un solo lugar del back (constante de DTO) y en uno del admin. La columna ya tiene 20 de ancho.
- **[Se agregan elementos al subtipo mientras alguien edita]** El admin cargó `codeLocked: false`, pero al guardar ya tiene elementos. → Mitigación: el back revalida en el `PATCH` (409). El admin muestra el mensaje y recarga la fila.
- **Trade-off aceptado**: `type.code` queda editable sin bloqueo, porque hoy no lo consume nadie. El change que lo consuma debe agregar su regla de bloqueo. Va como tarea y como Open Question para que no se pierda.

## Migration Plan

1. Sacar un respaldo `.bak` con la skill `respaldo-bdd`.
2. Verificar con la consulta de precondición que no hay `sub_type.code` nulo, vacío ni duplicado (hoy: 0). La migración aborta con mensaje si lo hubiera; no corrige datos sola.
3. Migración `type-subtype-codes`:
   - `ALTER TABLE type ADD code nvarchar(20) NULL`, `UPDATE type SET code = 'TRAFO' WHERE id = 1002`, y abortar si queda algún tipo sin código.
   - `ALTER COLUMN code nvarchar(20) NOT NULL` en ambas tablas.
   - `CREATE UNIQUE INDEX UQ_type_code` y `UQ_sub_type_code`.
   - `down`: soltar los índices, volver `sub_type.code` a `nvarchar(255) NULL` y soltar `type.code`.
4. Desplegar `project-back` y comprobar que `GET /type` trae `code` y que `GET /sub-type/1002/type` sigue devolviendo 28.
5. Desplegar `project-admin`.
6. `project-front` no se despliega. Probar que un elemento existente abre y genera su referencia igual que antes.
7. Con el responsable: decidir si se corrige `PRFV → PRFM` desde la pantalla.

## Open Questions

- **¿Dónde se usará `type.code` y cuándo debe bloquearse?** Bloquearlo «si tiene subtipos» lo dejaría bloqueado desde el día uno (28). Se espera al consumidor real.
- **¿`PRFV` es un error?** Todo indica que sí (`CVFM`, `AUFM` y la sugerencia `PRFM`), y hoy no tiene elementos. Lo confirma el negocio.
