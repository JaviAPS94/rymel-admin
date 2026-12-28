## Why

Rymel publicó la versión 1.1 de la guía de la API de planos Siesa (`Guia-Integracion-API-Planos-SiesaV2.docx`, 14/12/2026). El código seguía la v1.0. La v1.1 cambia lo siguiente:
- la API pone sola las unidades (UND) y el código de la descripción técnica (CV), así que ya no hace falta enviarlos;
- los semielaborados y los fantasmas no llevan descripciones técnicas;
- aclara que los criterios y los campos de la descripción técnica son listas dinámicas.

## What Changes

| Plano | Campo | Antes (v1.0) | Ahora (v1.1) | Motivo |
|---|---|---|---|---|
| General | `unidadInventario` | Obligatorio. Salía del tipo y, si el tipo no lo tenía, bloqueaba la matrícula | Se envía solo si el tipo lo tiene configurado. Si no, no se envía y la vista previa muestra «UND · Lo pone la API» | Guía 4, 6.1 y 7: opcional, y la API pone UND. Si se envía, la API respeta lo enviado |
| Parámetros | `unidadVenta` | Se enviaba fijo, `UND` | No se envía. La vista previa muestra «UND · Lo pone la API» | Guía 4, 6.2 y 7 |
| Descripciones técnicas | `codigoDescripcion` | Se enviaba fijo, `CV` | No se envía. La vista previa muestra «CV · Lo pone la API» | Guía 4 y 6.4 |
| Todos | Referencias en el código | Guía v1.0 | Guía v1.1 | — |

El cliente agrega el origen «Lo pone la API» en la tarjeta del General. En Parámetros y Descripciones técnicas el origen ya viene como texto desde el servidor.

## Revisado sin cambios

- **409 por un plano pendiente:** el texto real del 2026-12-28 («Ya existe un plano General pendiente (id 12)…») se interpreta y se enlaza a ese id.
- **Advertencias del 201 (8.1):** ya se guardan y se reconocen las de archivo duplicado y plano sin General.
- **Consecutivo 404 (6.6):** se distinguen «sin registrar», «pendiente de generarse» y «generado en un archivo».
- **400 de tipo, con claves `$.…` o `request`:** se trata como error interno de Rymel. La API devuelve además `request: ["The request field is required."]`, y eso se informó en la prueba del 2026-12-28.
- **Largos máximos 40/40/20 y caracteres Windows-1252 (4 y 12):** ya se validan antes de enviar.
- **Semielaborados y fantasmas sin descripciones técnicas:** Rymel solo matricula producto terminado, así que no aplica.
- **Criterios y campos como listas dinámicas, en una sola solicitud y sin repetir:** ya es así.
- **`grupoImpositivo`, `notas`, `fechaCreacion` y `unidadOrden`:** siguen sin enviarse y la API pone sus valores. Hacerlos administrables queda en la tarea «Valores fijos de los planos de Siesa administrables».

## Impact

- **project-back:**
  - `general-finished-good.ts`: origen `API` y `API_DEFAULT_UNIT`.
  - `parameters.plan.ts`, `technical-descriptions.plan.ts`, `siesa-constants.ts`, `siesa-responses.ts` y `siesa-plans.client.ts`.
  - Pruebas: textos reales de la v1.1.
- **project-front:** `siesaApi.tsx` (`FieldOrigin`), `siesaItemState.ts` y `ItemsTab.spec.tsx`.
- **Sin migraciones.** Los registros ya enviados a la API no cambian.
