## Context

`sap-reference-format` (sin mergear, en la rama `sap-reference-format` de los tres repos) dejó:

- Tablas `sap_reference_format` (versión por tipo: `DRAFT`/`ACTIVE`/`RETIRED`, separador) y `sap_reference_format_segment` (posición, fuente, `field_key`, `literal`, `role`).
- Reglas puras en `sap-reference.rules.ts` (`buildReference`, `activationProblems`), el servicio de formatos (borrador, activar, impacto, vista previa) y `SapReferenceService.resolveForSave`, que `NormService` llama por elemento.
- En el admin, `SapReferenceFormatPage` con `SegmentEditor`, `SegmentStrip`, `ActivateFormatDialog` y `SapReferenceCard`.

La descripción es otro texto armado con los datos del mismo elemento, con la misma vida (versiones, congelado, vista previa) y tres diferencias de forma: texto pegado al valor, unión distinta entre segmentos y un dato derivado (estándar/especial).

Respuestas de Alex (2026-12-09):
- Texto de especial: **configurable en el admin**. *Reemplazado el 2026-12-13 por D11: el especial termina con la letra de su ítem especial.*
- Descripciones existentes al activar una versión nueva: **se congelan**.
- Largo máximo: **40 caracteres**, que se exige al activar y al guardar.

## Goals / Non-Goals

**Goals**
- Guardar en cada elemento una descripción calculada por el back con la estructura activa de su tipo.
- Que el ADMIN la administre con la misma pantalla, el mismo ciclo de versiones y las mismas garantías que la referencia SAP.
- No duplicar el motor: un modelo, un servicio de formatos, una pantalla.
- Cero cambios de comportamiento en la referencia SAP y en el código de diseño.

**Non-Goals**
- `descripcionCorta`.
- Enviar la descripción al ERP o exponerla en la API del cliente.
- Editar la descripción a mano.
- Recalcular descripciones existentes al activar una versión.

## Decisions

### D1. Un modelo genérico con `kind`, no tablas paralelas

`sap_reference_format` → `element_format`, `sap_reference_format_segment` → `element_format_segment`, más `element_format.kind nvarchar(20) NOT NULL` (`SAP_REFERENCE` | `DESCRIPTION`; las filas que ya existen quedan `SAP_REFERENCE`).

Los índices únicos se rehacen incluyendo `kind`:
```
UQ (type_id, kind, version)
UQ filtrado (type_id, kind) WHERE status = 'ACTIVE'
UQ filtrado (type_id, kind) WHERE status = 'DRAFT' AND deleted_at IS NULL
```

En el back, el módulo `sap-reference` pasa a ser `element-format`: entidades `ElementFormat` y `ElementFormatSegment`, y el servicio de formatos recibe `kind` en `list`, `active`, `createDraft` y `fieldKeys`. El resto opera por id. `SapReferenceService` (vista previa del cliente y `resolveForSave`) se queda donde está y pide el activo con `kind = SAP_REFERENCE`.

- *Descartado: tablas `description_format*` copiadas.* Duplican el ciclo de versiones, los índices filtrados, la caché, la activación y el impacto, y en el admin obligan a una segunda página casi igual. Cada arreglo futuro habría que hacerlo dos veces.
- *Descartado: agregar `kind` sin renombrar.* Es más barato hoy, pero deja para siempre una tabla `sap_reference_format` con filas que no son referencias SAP. Renombrar ahora cuesta un `sp_rename` y un cambio de nombres en código que **todavía no está mergeado**; después costaría una migración en producción.
- *Descartado: reescribir la migración `1789000000000` en vez de agregar otra.* Ya corrió en local y ya fue revisada como parte de `sap-reference-format`. Una migración aparte deja revisar cada change por su lado y no obliga a revertir la base local.
- Trade-off: el diff de este change toca archivos recién escritos por `sap-reference-format`. Se acepta porque las pruebas de ese change (340 del back, 302 del admin, 19 HTTP y 16 del ciclo de vida) se vuelven a correr como red de seguridad.

### D2. Segmentos: prefijo, sufijo, unión y `SPECIFICATION_KIND`, solo para la descripción

Columnas nuevas en `element_format_segment`, todas `NULL`:

| columna | uso | ejemplo |
|---|---|---|
| `prefix nvarchar(10)` | texto antes del valor | — |
| `suffix nvarchar(10)` | texto después del valor | `F`, `KVA` |
| `separator_before nvarchar(3)` | unión con el segmento anterior; `NULL` = separador del formato, `''` = pegado | `/` en la tensión secundaria |
| `standard_text nvarchar(10)` | texto si el elemento es estándar (solo `SPECIFICATION_KIND`) | `ST` |
| `special_text nvarchar(10)` | texto si es especial (solo `SPECIFICATION_KIND`). *Eliminada por D11.* | `SP` |

Fuente nueva `SPECIFICATION_KIND`. Para decidir si un elemento es especial **se mira el valor `specification`** (cualquier valor distinto de `ST`) y, solo si falta, la marca de ítem especial.

*Cambiado durante la implementación.* La primera versión usaba `special_item_id`, pero el cliente no lo limpia: al pasar un elemento de especial a estándar, `ElementForm` sigue mandando el `specialItem` anterior, y `NormService` nunca lo pone en `NULL`. Ese elemento habría salido «SP» siendo estándar. `specification` es lo que el usuario ve y lo que ya usa la referencia SAP, y la base confirma que coincide con `special_item_id` en los 36 elementos.

Validación por clase, al guardar el borrador (400) y al activar (409):
- `SAP_REFERENCE`: `prefix`, `suffix`, `separator_before` y `SPECIFICATION_KIND` están **prohibidos**. La foto de segmentos guarda el valor crudo que el código de diseño lee por rol, y un sufijo lo rompería. Abrirlo en el futuro es un change aparte.
- `DESCRIPTION`: los **roles** están prohibidos, porque nadie lee la descripción por rol. `SPECIFICATION_KIND` exige `standard_text` no vacío (y, hasta D11, también `special_text`), y como mucho hay uno por formato. `separator_before` no aplica al primer segmento.

El valor de un segmento se arma como `prefix + valor + suffix`. Si el valor está vacío, falta: no se escriben ni el prefijo ni el sufijo, y se registra el error «Falta el valor de «X»», igual que en la referencia SAP.

- *Descartado: armar `1F` con un segmento `LITERAL` pegado.* Duplica la cantidad de filas (11 en vez de 7) y, si falta el valor, deja un `F` suelto en la descripción.
- *Descartado: un mapa genérico valor → texto por segmento.* Cubre este caso y otros que nadie pidió. A cambio, la pantalla necesita un editor de mapas y la validación se vuelve abierta. Dos textos fijos resuelven lo pedido; si aparece otro caso, se generaliza con datos en la mano.
- *Descartado: un segmento compuesto «tensiones» que arme `13200/240`.* Sería un caso especial en el código; `separator_before` resuelve esta unión y cualquier otra.

### D3. Separadores y caracteres

- `SAP_REFERENCE`: sin cambios (`- _ . /`, y ningún valor puede contener el separador, porque el texto se parte).
- `DESCRIPTION`: separador ` ` (por defecto), `-`, `_`, `.` o `/`. `separator_before`: `''` o uno de esos. Un valor **sí** puede contener el separador, porque nadie parte la descripción. Los valores se recortan (`trim`), igual que en la referencia.

### D4. Largo máximo de 40

`DESCRIPTION_MAX_LENGTH = 40`, una constante del back que el admin recibe dentro del formato (`maxLength`), así que el admin no la duplica.

- **Al activar**: se calcula la descripción de **todos** los elementos del tipo con el borrador (33 hoy, unos milisegundos). Si alguno pasa de 40, la activación da 409 con el problema «N elementos pasarían de 40 caracteres (el más largo: 3045, 43)». Se calculan todos, no solo los de la muestra, porque un elemento editado más adelante recibiría esa descripción.
- **Al guardar la norma**: si la descripción calculada pasa de 40, da 400 «Elemento N: la descripción tiene 43 caracteres; el máximo es 40».
- *Descartado: que el límite sea una columna editable.* Es un límite del ERP, no del tipo; si cambia, se cambia la constante.

### D5. Reglas al guardar la norma

`ElementFormatService.resolveDescription(input, previous)` corre en la misma transacción y en el mismo bucle de elementos que `resolveForSave` de la referencia SAP. Se **calcula** si:
- el elemento es nuevo;
- cambiaron sus valores (con la misma comparación canónica `valuesToMap` que usa la referencia);
- cambió su subtipo;
- cambió su ítem especial;
- o todavía no tiene descripción y su tipo tiene un formato activo (elementos creados antes de que el tipo tuviera formato).

El ítem especial se compara con el que tenía **antes** de modificar la entidad, porque `previous` y el elemento que se guarda son el mismo objeto. Una petición sin ítem especial no cuenta como cambio, porque el back nunca lo borra (ver D2).

En cualquier otro caso **se conserva** la descripción guardada, y cambiar el nombre o el país de la norma no la recalcula (congelado).

Si el tipo no tiene un formato `DESCRIPTION` activo, `description` queda `NULL` y **no es error**: la descripción es opcional por tipo, a diferencia de la referencia SAP. Si falta un valor, da 400 con el elemento y el dato, igual que la referencia.

La descripción del cliente no existe en el multipart: el back ignora cualquier `description` que llegue. Por eso un cliente viejo funciona sin cambios.

### D6. Guardado

`element.description nvarchar(255) NULL` y `element.description_format_id int NULL FK → element_format`. No hay foto de segmentos, porque nadie lee la descripción por partes. El texto final y la versión que lo produjo bastan para rastrearla.

No se agrega a `ElementOutputDto` del cliente (Non-Goal). El admin la ve en la vista previa (D7).

### D7. Vista previa e impacto por clase

- `GET /element-format/:id/preview?elementId` responde lo mismo en las dos clases. Para la descripción, `active.reference` es la **descripción guardada** del elemento, `format.length` es su largo y `format.maxLength` vale 40.
- `GET /element-format/:id/impact` para `DESCRIPTION` devuelve la muestra de 5 elementos (guardada → con el borrador), `elementCount`, `tooLong: { count, longest: { elementId, length } }` y `problems`. No devuelve `boms` ni `roleChanges`, que solo tienen sentido para la referencia SAP.

### D8. Admin: la misma pantalla, parametrizada por `kind`

- `SapReferenceFormatPage` → `ElementFormatPage kind`, con dos rutas ADMIN: `/types/:id/sap-reference` y `/types/:id/description`. Así los enlaces de la referencia no cambian.
- `SapReferenceCard` → `ElementFormatCard kind`. `TypeDetailPage` muestra las dos tarjetas.
- Un objeto `KIND_UI[kind]` concentra lo que cambia: título, columnas del editor, separadores permitidos, secciones del diálogo de impacto y si muestra el contador de largo.
- `SegmentEditor` muestra `Rol` para `SAP_REFERENCE` y `Prefijo · Sufijo · Unión` para `DESCRIPTION`. Si la fuente es «Estándar / especial», en lugar de `Campo` muestra el input «Estándar» y, desde D11, el texto fijo «Letra del especial» en lugar del input «Especial».

Boceto de `/types/1002/description`. Hay que validarlo antes de programar la pantalla.

```
← Transformador
Descripción · Transformador                                 [ Nuevo borrador ]

┌ Versión activa · v1 ──────────────────────────────────────────────────────┐
│ [TRAFO] [1F] [25KVA] [220]/[120] [CG] [ST]       separador: espacio       │
│ Ejemplo con el elemento 3050:  TRAFO 1F 25KVA 220/120 CG ST     28/40     │
└───────────────────────────────────────────────────────────────────────────┘

┌ Borrador · v2                                       ✓ Guardado            ┐
│ Separador [ espacio ▾ ]                                                    │
│    Fuente              Valor            Prefijo Sufijo  Unión             │
│ ⋮⋮ Código del tipo     —                [    ] [    ]   —            ↑↓ ✕ │
│ ⋮⋮ Campo del elemento  [ Fases       ▾] [    ] [ F  ]   [separador▾] ↑↓ ✕ │
│ ⋮⋮ Campo del elemento  [ Potencia    ▾] [    ] [KVA ]   [separador▾] ↑↓ ✕ │
│ ⋮⋮ Campo del elemento  [ V. primario ▾] [    ] [    ]   [separador▾] ↑↓ ✕ │
│ ⋮⋮ Campo del elemento  [ V. secund.  ▾] [    ] [    ]   [ /       ▾] ↑↓ ✕ │
│ ⋮⋮ Campo del elemento  [ Conexión    ▾] [    ] [    ]   [separador▾] ↑↓ ✕ │
│ ⋮⋮ Estándar / especial Estándar [ST ] Especial [SP ]    [separador▾] ↑↓ ✕ │
│ [ + Agregar segmento ]                                                     │
│                                                                            │
│ Vista previa  elemento [ 3050 · NTCA · CVFM          🔍 ]                  │
│   Guardada   TRAFO 1F 25KVA 220/120 CG ST                       28/40      │
│   Borrador   TRAFO 1F 25KVA 220/120 CG ST                       28/40      │
│                                                                            │
│ Las descripciones que ya existen no cambian.   [ Descartar ] [Activar v2…] │
└───────────────────────────────────────────────────────────────────────────┘

Historial  v1 · Activa · 2026-12-09 · migración · 33 elementos      [ Ver ]
```

Diálogo de activación (`DESCRIPTION`): la muestra de 5 elementos (guardada → con el borrador), el aviso «Las descripciones que ya existen no cambian; se usará en los elementos nuevos o editados» y, si aplica, el problema de largo como error que impide activar. No tiene las secciones de BOM ni de roles.

### D9. Migración `1789100000000-element-description-format`

En una transacción:
1. `sp_rename` de las 2 tablas y de sus índices y restricciones con nombre (`UQ_sap_reference_format_*` → `UQ_element_format_*`, etc.).
2. Agrega `kind` con `DEFAULT 'SAP_REFERENCE'`. Se borran los 3 índices únicos de `format` y se crean con `kind`.
3. Agrega las 5 columnas a los segmentos y las 2 a `element`, más la FK.
4. Crea `TRAFO DESCRIPTION v1 ACTIVE` (separador ` `, `activated_by = 'migración'`) con estos segmentos: `TYPE_CODE`, `phases`+`F`, `power`+`KVA`, `primaryVoltage`, `secondaryVoltage` con unión `/`, `connection`, `SPECIFICATION_KIND` (`ST` / `SP`).
5. Calcula la descripción de cada elemento de `TRAFO` con una función **propia de la migración**. No importa `rules.ts`, para que el código que cambie después no altere una migración ya corrida. **Aborta** si algún elemento tiene un dato vacío o pasa de 40.

`down`: borra las columnas y la v1 de descripción, borra los índices con `kind` y recrea los anteriores, quita `kind` y deshace los renombres. Antes de borrar `kind`, el `down` aborta si quedan formatos `DESCRIPTION` distintos de la v1.

Un script `check-element-description-format.ts` corre antes de la migración: comprueba que todos los elementos tengan los 5 valores, que la marca de especial coincida con la especificación y que el largo máximo sea ≤ 40. Otro script `check-element-descriptions.ts` corre después: 33 descripciones, todas ≤ 40, `description_format_id` en la v1 y ninguna `sap_refence` cambiada.

### D10. Despliegue

back (migración) → admin. El front no cambia. Si `sap-reference-format` y este change se despliegan juntos, las migraciones corren en orden (`1789000…` y después `1789100…`). Si se despliegan por separado, también funciona. Lo que no se puede es desplegar el admin de este change con el back anterior, porque las rutas `/element-format` no existirían. Por eso el back va primero.

### D11. El especial termina con la letra de su ítem especial (2026-12-13)

Decidido por Alex al revisar las descripciones: un elemento especial no termina en un texto fijo (`SP`) sino en **la letra de su ítem especial**, la misma con la que termina su referencia SAP. El elemento 1014 tenía `3-100-100-100-CV-CVY-NTCA-CO-B` y `TRAFO 3F 100KVA 100/100 CVY SP`; ahora su descripción es `… CVY B`.

- **De dónde sale la letra: del valor `specification`.** Es la letra que el cliente guarda al elegir el ítem especial (`SpecialSpecification`) y hoy es exactamente el último segmento de la referencia SAP de `TRAFO`. Si el elemento es especial y no trae `specification`, se usa la letra de su ítem especial (`BuildContext.specialLetter`, que llenan `contextFromElement` y `NormService`). Si no hay letra, el armado da «Falta el valor de «Estándar / especial»» y la norma no se guarda.
  - *Descartado: cortar el último tramo de la referencia SAP.* Ata la descripción al orden de la estructura SAP: si el ADMIN la reordena o alguien escribe la referencia a mano, la descripción tomaría otro valor.
- **`special_text` se elimina** de la base, el DTO, la entidad, el servicio y el admin. El texto de especial deja de ser configurable; el de estándar sigue siéndolo.
- La regla para decidir si un elemento es especial no cambia (`specification` distinta de `ST`; si falta, el ítem especial). Un estándar con ítem especial sigue siendo estándar.
- Migración `1789200000000-description-special-letter`: cambia el texto de especial por la letra al final de la descripción de los especiales (hoy 1014, 2026 y 2038, todos `B`) y elimina la columna. Aborta sin cambiar nada si la `specification` de un especial no coincide con la letra de su ítem especial, si falta la letra, si la descripción no termina con el texto de especial o si alguna pasaría de 40. El `down` vuelve a crear la columna con `SP` y devuelve `SP` a los especiales.
- El largo no es un riesgo: la letra ocupa 1 carácter y `SP`, 2.

## Risks / Trade-offs

- **Descripciones reales más largas que las de prueba.** Los datos de hoy son de prueba (tensiones `100/100`). Un transformador real como `TRAFO 3F 1500KVA 34500/13200 CBU ST` mide 35, todavía bajo 40, pero con poco margen. La regla de activación lo detecta antes de que entre una estructura que no cabe, y el 400 al guardar evita un elemento que no se pueda mandar al ERP. Si pasa a menudo, se acorta la estructura (por ejemplo, sin el código de tipo) desde el admin.
- ~~**`SP` es una suposición.**~~ Resuelto por D11: el especial termina con la letra de su ítem especial.
- **Renombrar tablas en caliente.** Si el back viejo corre mientras la migración renombra, fallaría. El despliegue ya es migración + back nuevo en el mismo paso, así que no cambia nada del procedimiento actual.
- **Dos textos con reglas de congelado iguales pero independientes.** Un elemento con la referencia SAP manual tiene igual la descripción calculada, a partir de sus valores. Es lo deseado, porque la descripción describe el producto y no la referencia.

## Migration Plan

1. Respaldo con `respaldo-bdd`.
2. Script de precondición.
3. Migración en local y script de verificación.
4. Volver a correr las pruebas de `sap-reference-format`, el chequeo HTTP y el del ciclo de vida, ya con las rutas nuevas.
5. Despliegue: back y después admin.

Para revertir: `migration:revert` (el `down` de D9) y redeploy del back y del admin anteriores. Las descripciones se pierden, pero se pueden volver a calcular.

## Incidente durante la implementación (2026-12-09)

El chequeo HTTP (`scratchpad/http-check.js`) creaba la norma de prueba **sin** el campo `id`. Con `where: { id: undefined }`, TypeORM ignora el filtro, y `NormService.createNorm` tomó la primera norma de la tabla, la renombró y borró sus elementos. Después, la limpieza del chequeo borró esa norma. Pasó en 4 corridas: se perdieron las normas 1009, 1010, 1011, 1012 y 2012, con los elementos 1014, 1015, 2027, 2028 y 2029.

- Se reinsertaron desde el respaldo de las 21:05 con sus mismos ids, y se les calcularon la foto, la versión y la descripción con el código de la app. Después, la comparación con el respaldo da 0 diferencias en `norm` y `element`.
- El cliente real **no** tiene este problema: manda `id=""`, y `id = ''` no coincide con ninguna norma. El chequeo ahora manda `id` igual que el cliente.
- **Corregido en este change** (`NormService.createNorm`):
  - La norma existente solo se busca si `id` es un entero positivo (`toPositiveId`). Sin `id`, con `""` o con texto no numérico, la norma es nueva.
  - Un `id` válido que no existe da 404, en vez de crear otra norma en silencio.
  - Un `elements[i].id` que no pertenece a la norma da 400. Antes se «adoptaba» el elemento de otra norma.
  - Lo cubren 8 pruebas unitarias y `scratchpad/norm-id-check.js` contra el servidor.
- Segundo incidente, durante la verificación de esa corrección: `npm run start:dev` no cierra el proceso anterior al recompilar (`EADDRINUSE`), así que el 3000 seguía sirviendo el código viejo. El chequeo borró de nuevo la norma 1009 y el elemento 3050, que se repusieron igual que antes; la comparación da 0 diferencias. Desde entonces el back local corre con `node dist/main` sobre un build recién hecho, y el chequeo verifica primero el caso inofensivo (404) y aborta si el servidor no lo tiene.

## Open Questions

- ~~¿El texto de especial es `SP`, `ES` u otro?~~ Resuelto por D11: la letra del ítem especial.
- `descripcionCorta` (`1BOG17XM0ALAU`) parece codificar fase, BIL, grupo, etc. Necesita su propio análisis: ¿se arma con este mismo modelo o con otra lógica?
- ¿Cuándo y cómo se envía la descripción al ERP? Hoy la integración solo **lee** accesorios (`accesory.service.ts`).
