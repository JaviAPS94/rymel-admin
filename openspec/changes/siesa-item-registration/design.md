# Design

## Context

Motivación: ver proposal.md. Requisitos: specs `siesa-type-codes` y `siesa-item-registration`.

Lo que ya existe y se reutiliza:

- **Elemento**: `element.sap_refence` (referencia SAP, calculada al guardar la norma por `sap-reference-format`) y `element.description` (por `element-description-format`, ≤ 40). Medido el 2026-12-14: 36 elementos, todos con descripción; la referencia más larga mide 39.
- **Diseño**: `design.code` (código de diseño, ≤ 20 en los 21 diseños). Los diseños viejos tienen códigos provisionales `DESIGN_<timestamp>`.
- **Diseño ↔ elemento**: relación muchos a muchos (`design_element`). 10 de 21 diseños tienen varios elementos (hasta 3) y un elemento puede estar en varios diseños (el 3051 está en los diseños 28 y 29).
- **Tipo**: `type` con `name` y `code` (TRAFO); su CRUD admin existe (`type-subtype-admin`).
- **Llamadas externas**: el back ya usa `@nestjs/axios` (`AccesoryService`, `SecureFunctionEngineClient`), con la URL en variables de entorno.
- **Cliente**: `ElementsDesignPage` arma las pestañas DISEÑO, COSTOS y LISTA DE MATERIALES con `Tabs`; las llamadas al back van por RTK Query (`src/store/apis`).
- **API de planos Siesa** (guía v1.0): sin autenticación; `POST /api/producto-terminado/general`, `GET …/general/{id}`, `GET /api/items/consecutivo?referencia=`. Errores en formato ProblemDetails. Validada el 2026-12-13 (`Rymel/pruebas-api-siesa`): responde según la guía, salvo que el paso a Generado no ocurre en ~1 minuto.

## Goals / Non-Goals

**Goals:**
- Que el estado en Siesa sea siempre el real, aunque el ítem se haya creado por fuera de Rymel.
- Que una matrícula no se pueda duplicar por un reintento, un doble clic o dos usuarios a la vez.
- Que cada respuesta de la API tenga un significado claro para el diseñador, en sus propios términos (Referencia SAP, Código de diseño).

**Non-Goals:**
- Planos Parámetros, Criterios y Descripciones técnicas, semielaborados y fantasmas (siguientes subpestañas; el módulo se diseña para crecer hacia ellos).
- Modificar ítems existentes en Siesa (`reemplaza = true`).
- Matricular en lote todos los elementos de un diseño con un solo botón.
- Sincronizar en segundo plano: el estado se consulta al abrir la pestaña y a pedido.

## Decisions

### D1. Los códigos de Siesa viven en el tipo
Tres columnas `nvarchar` nulas en `type`: `siesa_inventory_type` (14), `siesa_inventory_unit` (4), `siesa_serial_config` (10). Validación en el DTO con un patrón `^[A-Za-z0-9]+$` y esos largos, igual que la guía (sección 4). Se exponen en los endpoints admin existentes (`GET /type/admin`, `PATCH /type/:id`).
- *Descartado: una tabla genérica de parámetros de Siesa por tipo.* Son tres valores fijos de un solo plano; una tabla clave-valor complica la validación. Si los planos siguientes piden más códigos por tipo (por ejemplo, bodega), se agregan columnas o se generaliza con datos en la mano.
- *Descartado: elegirlos en el cliente al matricular.* Son siempre los mismos por tipo y el diseñador no debería decidirlos.

### D2. El servidor llama a la API, nunca el navegador
El cliente habla solo con el back. El back arma el General con los datos de la base, no con lo que mande el cliente, y llama a la API. Así no se pueden matricular datos alterados, queda registro de quién matriculó y la URL de la API no se expone.

### D3. Siesa es la fuente de verdad; la tabla local es una bitácora
Tabla `siesa_item_registration`: `id`, `element_id`, `design_id`, `plan` (`GENERAL`), `category` (`PRODUCTO_TERMINADO`), `reference` (la enviada), `api_record_id` (id en la API, nulo si no se registró), `outcome` (`REGISTERED`, `LINKED`, `REJECTED`, `UNKNOWN`), `status` (`Pendiente`/`Generado`, último visto), `flat_file`, `processed_at`, `item` (consecutivo cuando se conozca), `warnings` (JSON), `request` (JSON), `response` (JSON), `created_by`, `created_at`, `updated_at`.
- Sin índice único por elemento: si lo hubiera, un ítem creado por fuera de Rymel y luego borrado en Siesa quedaría bloqueado para siempre en Rymel. Lo que decide si se puede matricular es la consulta en vivo (D4).
- Los intentos rechazados también se guardan (`REJECTED`), para soporte.

### D4. El estado se calcula consultando el consecutivo
`GET /api/items/consecutivo?referencia=` responde por Siesa **y** por la API: 200 si el ítem existe en Siesa, 404 con un `detail` que dice si el General está sin registrar, pendiente o generado. Es la única consulta que cubre los ítems creados por fuera de Rymel, así que el estado sale de ella:

| Respuesta | Estado |
|---|---|
| 200 | `EXISTS` (con `item` y la descripción de Siesa) |
| 404 + «no tiene un plano General registrado» | `AVAILABLE` |
| 404 + «pendiente de generarse» | `PENDING` (+ id entre paréntesis) |
| 404 + «ya se generó en el archivo …» | `GENERATED` (+ id y archivo) |
| 400 | `INVALID` (referencia vacía o > 40) |
| 503, red, tiempo agotado, 5xx | `UNREACHABLE` |

El `detail` del 404 es texto libre. Se interpreta con un único módulo de expresiones (id entre paréntesis, nombre de archivo `\S+\.txt`, frases «pendiente», «se generó», «no tiene un plano General») cubierto por pruebas con los textos reales de la guía y de la prueba del 2026-12-13. Si el texto no coincide con ningún patrón, el estado es `UNREACHABLE` («respuesta de Siesa no reconocida»): ante la duda, no se matricula. Se pide a Harry un campo estructurado (Open Questions).

La bitácora (D3) solo agrega contexto: «enviado desde el diseño 28 por X el …».

- *Descartado: confiar en la bitácora para saber si un elemento está matriculado.* No ve los ítems creados por fuera de Rymel, que es justamente el caso que el usuario señaló.

### D5. Matricular: validar, consultar, enviar, interpretar
`POST /design/:id/elements/:elementId/siesa/general`:
1. Verifica que el elemento pertenezca al diseño y arma el General desde la base (D2).
2. Valida los datos (spec «Lo que falta»). Si falta algo → 400, sin llamar a la API.
3. Consulta el estado (D4). Si no es `AVAILABLE` → 409 con el estado (no envía).
4. Envía el General y traduce la respuesta:

| Respuesta API | Bitácora | Estado devuelto |
|---|---|---|
| 201 | `REGISTERED`, `api_record_id`, `warnings` | `PENDING` + advertencias |
| 400 `errors` | `REJECTED` | errores por campo, con las claves traducidas (`descripcionCorta` → «Descripción corta (código de diseño)»); una clave `$.…` se reporta como error interno |
| 409 «registrada como X» | `REJECTED` | `OTHER_CATEGORY` (X) |
| 409 «plano General pendiente (id N)» | `LINKED`, `api_record_id = N` | `PENDING` |
| red / tiempo agotado / 5xx | `UNKNOWN` | `UNVERIFIED` |

- Entre el paso 3 y el 4 otra persona puede matricular el mismo elemento; la API lo resuelve con su 409 de pendiente, que se trata como `LINKED`. No se agrega un candado propio.
- `UNVERIFIED` se resuelve en el siguiente refresco (D6): si el consecutivo dice pendiente o generado, se enlaza; si dice sin registrar, se puede volver a matricular. Nunca se reenvía automáticamente.
- Tiempo límite de la llamada: 15 s para el POST y 8 s para las consultas.

### D6. Vista previa y refresco
- `GET /design/:id/siesa/general`: por elemento, los 6 campos con su origen, la lista de problemas, el estado (D4), la última entrada de la bitácora y las advertencias. Las consultas al consecutivo van en paralelo (como mucho 3 elementos por diseño hoy).
- `POST /design/:id/elements/:elementId/siesa/general/refresh`: si hay `api_record_id`, consulta `GET /api/producto-terminado/general/{id}` (estado, archivo, fecha) y luego el consecutivo; actualiza la bitácora. El cliente lo llama al pulsar «Actualizar estado»; la vista previa ya consulta el consecutivo al abrirse.

### D7. Código de diseño provisional
Un código con la forma `DESIGN_<dígitos>` se trata como faltante («El diseño tiene un código provisional: genera su código de diseño»). Es un valor interno de diseños creados antes de las reglas de código y no es el indicativo de plano que espera Siesa.

### D8. Cliente: pestaña ÍTEMS
- Entrada en `tabsElements` de `ElementsDesignPage` (`id: "items"`, «ÍTEMS»), entre COSTOS y LISTA DE MATERIALES (pedido de Alex, 2026-12-15), con subpestañas internas: General habilitada; Parámetros, Criterios y Descripciones técnicas visibles pero deshabilitadas («Próximamente»), para mostrar el recorrido completo.
- Una tarjeta por elemento con los 6 campos en modo lectura, cada uno con su origen (Norma, Diseño, Tipo) y el problema marcado en el campo; una insignia con el estado; botón Matricular con confirmación («Se creará un registro real para Siesa»).
- Diseño sin guardar: mensaje «Guarda el diseño para ver los ítems», sin llamadas.
- RTK Query: `siesaApi` con `getGeneralPreview(designId)`, `registerGeneral({designId, elementId})` y `refreshGeneral(...)`, invalidando la vista previa tras matricular o refrescar.

## Risks / Trade-offs

- [El texto del 404 del consecutivo cambia y se interpreta mal] → Un solo módulo de interpretación, pruebas con los textos reales, y estado `UNREACHABLE` si no se reconoce; pedido a Harry de un campo estructurado.
- [La API tarda horas en generar los archivos (observado el 2026-12-13)] → El estado `PENDING` puede durar mucho; la pantalla lo explica («pendiente de generarse; Rymel carga los archivos en Siesa») y no ofrece reenviar.
- [Cambian la referencia o la descripción de un elemento ya enviado] → Fuera de alcance: la vista previa muestra lo que tiene Siesa (si existe) junto a lo de Rymel; la corrección con `reemplaza = true` será otro cambio.
- [Cada prueba contra la API real crea un archivo plano real] → Las pruebas automáticas simulan la API; la prueba de punta a punta usa referencias PRUEBA y se avisa a Rymel.
- [La API no tiene autenticación] → Solo el back la llama (D2) y el endpoint de matrícula exige ADMIN o DESIGN. Si Harry agrega autenticación, se suma una variable de entorno.

## Migration Plan

1. Respaldo con `respaldo-bdd`.
2. Migraciones: columnas de Siesa en `type` (Transformador `INV1430`/`UND`/`1`) y tabla `siesa_item_registration`, ambas con `down`.
3. Configurar `SIESA_API_URL` en el servidor (y en `.env.example`).
4. Desplegar back, después admin y front.
5. Reversa: `migration:revert` de ambas y redeploy anterior. Los registros ya enviados a la API no se deshacen: quedan en la API y en Siesa.

## Open Questions

- Pedir a Harry un campo estructurado en el 404 del consecutivo (`estadoGeneral`, `idGeneral`, `archivoPlano`). No cambia el diseño: reemplaza la interpretación del texto en un solo lugar.
- Horario real del proceso que genera los archivos planos (observado: no corre cada minuto). Solo cambia el texto de ayuda de la pantalla.
