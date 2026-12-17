# Design

## Context

Motivación: ver proposal.md. Requisitos: specs `siesa-plan-registration`, `siesa-plan-data` y `siesa-criteria-catalog`.

Lo que ya existe (change `siesa-item-registration`, rama del mismo nombre):

- Módulo `siesa` en el back: `SiesaPlansClient` (cliente HTTP, tiempos 8 s / 15 s, sin `SIESA_API_URL` no llama), `siesa-responses.ts` (intérprete de respuestas), `general-finished-good.ts` (armado y validación del General, `firstInvalidChar` para Windows-1252), `SiesaGeneralService` y `SiesaController` (`/design/:id/siesa/general`).
- Bitácora `siesa_item_registration` con columna `plan` (hoy solo `GENERAL`) y sin índice único.
- Cliente: pestaña ÍTEMS con subpestañas; `GeneralItemCard`, `siesaItemState.ts` y `siesaApi`.
- El elemento guarda los segmentos de su referencia SAP en `element.sap_reference_segments` (JSON con `source`, `fieldKey`, `role` y `value`), además de `values` (campos del elemento) y su norma, país y subtipo.

Lo que dice la guía y condiciona el diseño:

- Orden General → Parámetros → Criterios → Descripciones técnicas, con la misma referencia (sección 3).
- **No hay consulta por referencia** para Parámetros, Criterios ni Descripciones técnicas: solo `GET {ruta}/{id}`. El consecutivo solo informa del General.
- 409 si ya hay un registro **pendiente del mismo plano** para la referencia (8); reenviar uno ya generado lo registra otra vez con advertencia (8.2).
- Plano sin General registrado: se acepta con advertencia (8.1).

## Goals / Non-Goals

**Goals:**
- Un solo flujo por plano: los tres planos nuevos y el General comparten cliente, intérprete, bitácora y la tarjeta del cliente.
- No enviar dos veces un plano ni enviarlo sobre un ítem que Rymel no creó.
- Criterios configurables por tipo sin tocar código.

**Non-Goals:**
- `reemplaza = true` (modificar planos ya cargados).
- Semielaborados y fantasmas.
- Configurar desde el admin la unidad de venta, la bodega o los valores provisionales de la descripción técnica.
- Matricular los cuatro planos de un elemento con un solo botón.

## Decisions

### D1. Un descriptor por plano
Cada plano se describe una vez: clave (`GENERAL`, `PARAMETROS`, `CRITERIOS`, `DESCRIPCIONES_TECNICAS`), ruta de la API, segmento de URL en Rymel (`general`, `parametros`, `criterios`, `descripciones-tecnicas`), función que arma las filas de la vista previa y el cuerpo a enviar, y si exige el General. Un servicio genérico (`SiesaPlanService`) hace la vista previa, la matrícula y el refresco usando el descriptor. El General conserva sus rutas y su comportamiento; internamente pasa a usar el mismo cliente e intérprete.
- *Descartado: un servicio por plano copiado del General.* Cuatro copias del mismo flujo divergen con el primer arreglo.

### D2. Vista previa común: filas
La vista previa de cualquier plano es una lista de **filas** `{clave, etiqueta, valor, origen, problema, provisional}`: Parámetros tiene 3, Criterios una por plan («09 · Número de fases del TD» → `1F`, origen «Fases: 1»), Descripciones técnicas una por campo. El cliente pinta las tres subpestañas con la misma tarjeta. El General mantiene su forma actual (`fields`) para no romper el cliente existente.

### D3. Requisito previo: General enviado desde Rymel
Se puede matricular un plano si el último envío del General del elemento en la bitácora es `REGISTERED` o `LINKED`. No se usa «el ítem existe en Siesa» como alternativa: si el ítem se creó por fuera de Rymel, sus planos probablemente ya están en Siesa, y enviarlos sin `reemplaza` duplicaría archivos (8.2). Ese caso se muestra bloqueado con el motivo (fuera de alcance).
- El General `UNKNOWN` (por verificar) también bloquea hasta resolverlo desde la subpestaña General.

### D4. Estado de un plano desde la bitácora
Sin consulta por referencia (Context), el estado sale del último envío del plano en la bitácora:

| Último envío | Estado | ¿Matricular? |
|---|---|---|
| ninguno o `REJECTED` | Se puede matricular / Rechazado (con el motivo) | Sí |
| `REGISTERED`/`LINKED`, API Pendiente | Enviado, pendiente | No |
| `REGISTERED`/`LINKED`, API Generado | Generado, esperando carga (archivo) | No |
| `UNKNOWN` | Por verificar | Reenviar con confirmación (D5) |

El refresco consulta `GET {ruta}/{id}` del registro y guarda estado, archivo y fecha en la bitácora.

### D5. Por verificar: reenviar es la única forma de saber
Para el General, «por verificar» se resuelve con el consecutivo. Para estos planos no hay consulta posible, así que el botón pasa a «Reenviar para verificar», con confirmación: si el registro anterior seguía pendiente, la API responde 409 y se enlaza (sin duplicar); si ya se había generado, se registra otro con advertencia de duplicado y la pantalla pide avisar a Rymel. Es el riesgo que la guía describe en 8.2 y es poco frecuente (solo tras un tiempo agotado).

### D6. 409 de plano pendiente, genérico
El intérprete hoy reconoce «Ya existe un plano General pendiente (id N)». Pasa a reconocer «plano … pendiente (id N)» para cualquier plano. El texto exacto de los otros planos no está en la guía: las pruebas usan el del General adaptado y la prueba real (tarea 8.1) confirma el texto; si difiere, se ajusta la expresión en un solo lugar.

### D7. Parámetros: constantes
`UND` y `RCAL` son constantes en un único archivo del módulo (`siesa-constants.ts`), marcadas como fijas en la vista previa (origen «Fijo»). Pasarlas a configuración es otro cambio.

### D8. Catálogo de criterios
Dos tablas nuevas:

- `siesa_criterion_plan`: `id`, `type_id` (FK), `plan` nvarchar(3), `description` nvarchar(100), `position` int, `source` (`FIXED`, `ELEMENT_FIELD`, `SUBTYPE_CODE`), `fixed_major` nvarchar(4) nulo, `field_key` nvarchar(50) nulo, fechas. Único `(type_id, plan)`. CHECK: `FIXED` exige `fixed_major`; `ELEMENT_FIELD` exige `field_key`.
- `siesa_criterion_equivalence`: `id`, `plan_id` (FK, borrado en cascada), `source_value` nvarchar(60), `major` nvarchar(4), fechas. Único `(plan_id, source_value)`.

Borrado físico (no lógico): lo enviado queda en la bitácora con los criterios tal cual. `plan` es palabra reservada de SQL Server: en SQL escrito a mano va como `[plan]` (TypeORM y las migraciones ya lo escapan).

Endpoints solo ADMIN bajo `/type/:typeId/siesa-criteria`: listar (planes con sus equivalencias), crear, editar, borrar, reordenar planes; crear, editar y borrar equivalencias; y `GET …/:planId/values-in-use`, los valores distintos que tienen los elementos vigentes del tipo para el origen del plan, marcando cuáles no tienen equivalencia. `field_key` se valida contra las claves de los campos de los subtipos del tipo.

**Valor directo** (pedido de Alex, 2026-12-16): columna `direct_value` (bit) en `siesa_criterion_plan`, migración `1789700000000`. Un plan de campo o de código del subtipo puede enviar el valor tal cual, sin equivalencias, para valores dinámicos (el voltaje secundario del plan 12, que la migración pasa a directo). Aplica las reglas del mayor; un valor que no cabe en 4 caracteres bloquea el plan para ese elemento. CHECK: un plan fijo no es directo. Pasar a directo borra las equivalencias.

**Sin equivalencia implícita:** un valor sin fila en la tabla no se envía tal cual aunque quepa en 4 caracteres (240 necesita su fila 240 → 240). Así un valor nuevo nunca llega a Siesa sin que alguien lo revise; la pantalla de equivalencias permite cargar los valores en uso rápido.

**Datos iniciales:** la migración `1789600000000-siesa-criteria-seed` carga en el Transformador los planes y mayores del ejemplo 10.5 de la guía, con las descripciones del catálogo 9.4: 01 fijo PM, 02 fijo TD, 08 código del subtipo (AU → AU), 09 fases (1 → 1F) y 12 voltaje secundario (240 → 240). Solo inserta si el tipo no tiene planes, para no pisar lo cargado desde el admin. Es una migración y no un *seeder* porque el *seeder* del proyecto borra y vuelve a insertar: correrlo de nuevo perdería lo editado en el admin. Las demás equivalencias y los planes 10, 11, 40 y 41 (sin valores en la guía) se completan desde el admin con lo que confirme Rymel (pedido de Alex, 2026-12-16).

### D9. Descripciones técnicas: mapeo en un solo lugar
Una lista declarativa en `technical-descriptions.ts`: por cada campo de Siesa, su nombre exacto (con la ortografía de Siesa, incluido «Transforamdor tipo»), si es obligatorio y su origen:

| Campo Siesa | Origen |
|---|---|
| Potencia | segmento `power` de la referencia SAP |
| TensionPrimariaNominal | segmento `primaryVoltage` |
| TensionSecundariaNominal | segmento `secondaryVoltage` |
| Fases | segmento `phases` |
| NormaReferencia | nombre de la norma |
| Transforamdor tipo | código del subtipo |
| GrupoConexion | campo `connection` del elemento |
| Pais | nombre del país de la norma, en mayúsculas |
| Liquido aislante, Familia, Descripción Familia, Unid/Equivalente, Derivaciones | provisional (valor de la guía 10.6) |

Los segmentos se buscan por `fieldKey`/`source` en `sap_reference_segments`, no por posición: el formato de la referencia puede cambiar de orden. Si el segmento no está, se toma el campo del elemento con la misma clave; si tampoco, el campo queda vacío y, si es obligatorio, bloquea. Los valores van tal como los guarda Rymel (kVA y V); las unidades que espera Siesa están por confirmar (Open Questions) y cambiarlas toca solo esta lista.

No se envían los campos opcionales del ejemplo de Postman: serían datos falsos.

### D10. Cliente
- `PlanItemCard`: tarjeta genérica de filas (D2) con estado, avisos, errores por fila, confirmación y botones; las subpestañas Parámetros, Criterios y Descripciones técnicas la usan con un `plan`. `GeneralItemCard` queda igual.
- `siesaApi`: `getPlanPreview({designId, plan})`, `registerPlan`, `refreshPlan`, con etiquetas por diseño y plano. Matricular el General invalida también los otros planos (cambia el requisito).
- Los valores provisionales se ven con una etiqueta «Provisional (guía)» y la confirmación lo advierte.
- Las subpestañas se cargan al abrirse (`keepMounted={false}`) y la pestaña ÍTEMS se monta la primera vez que se abre: cada vista previa consulta Siesa, y antes se consultaba al abrir cualquier diseño. Matricular y actualizar reemplazan el ítem en la vista previa en el acto.

## Risks / Trade-offs

- [Un plano enviado por fuera de Rymel no se ve] → D3 bloquea los ítems que Rymel no creó; se pide a Harry una consulta por referencia y plano.
- [Valores provisionales en un ítem real] → Marcados en pantalla y en la confirmación; la prueba real avisa a Rymel. Corregirlos después requiere `reemplaza` (otro cambio).
- [El texto del 409 de los otros planos difiere del General] → D6: expresión única y verificación en la prueba real.
- [Mayores que no existen en Siesa] → La API no los valida; la carga en Siesa fallaría. Los planes y mayores los confirma Rymel antes de la prueba real.
- [Reenviar un plano por verificar ya generado lo duplica] → D5: confirmación explícita y aviso de duplicado.

## Migration Plan

1. Respaldo con `respaldo-bdd`.
2. Migración de `siesa_criterion_plan` y `siesa_criterion_equivalence`, con `down`.
3. Desplegar después de `siesa-item-registration` (back#7): back, luego admin y front.
4. Cargar en el admin los planes y equivalencias del Transformador que confirme Rymel.
5. Reversa: revert de la migración y redeploy anterior. Los planos ya enviados quedan en la API.

## Open Questions

- Planes de criterios que aplican al Transformador y valores de mayor de cada uno (Rymel). Se cargan desde el admin; no cambia el código.
- Qué va en «Transforamdor tipo», «GrupoConexion» y «Pais», y las unidades de Potencia y tensiones (Rymel o Harry). Cambia solo la lista de D9.
- Valores reales de Liquido aislante, Familia, Descripción Familia, Unid/Equivalente y Derivaciones por elemento (Rymel). Mientras tanto, provisionales.
- ~~Texto exacto del 409 de los otros planos~~: confirmado el 2026-12-16 con Parámetros («Ya existe un plano de Parámetros pendiente (id 8)…»); D6 lo reconoce.
- Pedido a Harry: consulta por referencia y plano; corregir el ejemplo 10.6 (valores cruzados).
