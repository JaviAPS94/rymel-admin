## Why

Rymel entregó la versión 1.2 de la guía de la API de planos Siesa (`Guia-Integracion-API-Planos-Siesa.docx`, 29/12/2026) y una colección de Postman nueva. Responde tres preguntas del informe de pruebas del 28/12/2026:
- **Cancelar (6.7, pregunta 4):** un registro que sigue Pendiente se puede cancelar con `DELETE {ruta del POST}/{id}`. El General se cancela de último.
- **Clave `request` (pregunta 5):** los errores de tipo ya no la traen.
- **Ejemplo 10.6 (pregunta 6):** se corrigió el ejemplo de descripciones técnicas. La guía aclara además que Familia, Descripción Familia y Unid/Equivalente deben ser las del transformador que se crea.

Esto último deja ver un problema nuestro. El Transformador envía esos tres datos como valores fijos copiados del ejemplo (9.24, 3-(150-400]-15-PS y 3), y desde que las descripciones técnicas son administrables (`siesa-technical-fields`) ya no se marcan como provisionales. Así, cada transformador llegaría a Siesa con la familia de otro equipo, y nadie lo vería antes de matricular.

Sergio (Rymel) avisó el 29/12 que la carga automática todavía no funciona. Por eso, si se manda una prueba, hay que poder cancelarla.

## What Changes

- **Cancelar un envío pendiente**, en Parámetros, Criterios, Descripciones técnicas y General:
  - endpoints `DELETE /design/:id/elements/:elementId/siesa/general` y `.../siesa/:plan`;
  - en la pestaña Ítems, un botón «Cancelar envío» con confirmación.
  - El General va de último. Si quedan otros planos pendientes, el back responde 409 sin llamar a la API y dice cuáles cancelar.
  - Si ya se generó, se explica que hay que avisar a Rymel.
  - La bitácora agrega una fila `CANCELLED` y el envío original queda `Cancelado`; después se puede volver a matricular.
- **Valores fijos provisionales:**
  - cada campo de la descripción técnica con valor fijo puede marcarse como *provisional* en el admin;
  - la vista previa lo marca y la confirmación de Matricular lo advierte, como antes de `siesa-technical-fields`;
  - una migración marca Familia, Descripción Familia y Unid/Equivalente del Transformador, solo si siguen con los valores de la guía.
- **Referencias del código** a la guía v1.2. Las migraciones conservan la versión con la que se escribieron.

## Revisado sin cambios

- **400 de tipo sin la clave `request`:** las demás claves se siguen tratando como errores internos de Rymel.
- **409 «…Espere a que se genere el archivo, o cancélelo…»:** se sigue reconociendo y enlazando al id pendiente.
- **Semielaborados sin descripciones técnicas y UND/CV que pone la API:** ya era así desde la v1.1.

## Impact

- **project-back:**
  - `siesa-responses.ts` (`interpretCancel`), `siesa-plans.client.ts` (`cancelRecord`), `siesa-plan.service.ts`, `siesa-general.service.ts` y `siesa.controller.ts`;
  - entidad de la bitácora (`CANCELLED`) y entidad, reglas y servicio de `siesa_technical_field` (`provisional`);
  - `technical-descriptions.plan.ts`.
- **Migraciones:**
  - `1790300000000-siesa-technical-field-provisional`: agrega la columna y marca los tres datos de familia;
  - `1790400000000-siesa-registration-cancelled`: amplía la restricción de `outcome`.
- **project-admin:** `SiesaTechnicalFieldsPage.tsx` (casillero «Provisional») y sus tipos.
- **project-front:** `siesaApi.tsx`, `CancelSubmission.tsx`, `GeneralItemCard.tsx`, `PlanItemCard.tsx` y `siesaItemState.ts`.
