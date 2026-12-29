## Context

La guía v1.2 (6.7 y 10.8) agrega `DELETE {ruta del POST}/{id}`:
- **204:** cancelado; desde ahí, consultar ese id da 404.
- **409:** ya se generó (el `detail` dice el archivo), o es un General con otros planos pendientes de la referencia (el `detail` los lista).
- **404:** el id no existe.

La bitácora `siesa_item_registration` guarda cada intento. El último registro de cada elemento y plano decide su estado.

## Decisions

### D1. Cancelar es una fila nueva en la bitácora
Cancelar agrega una fila con `outcome = CANCELLED`, el mismo `apiRecordId`, `status = Cancelado` y quién canceló, y marca el envío original con `status = Cancelado`. Al ser la última fila, el plano vuelve a «Se puede matricular», sin columnas nuevas y sin perder el historial. Un 404 se trata igual: la API ya no tiene ese registro. Un 409 «ya se generó» no cancela y deja el envío `Generado` con su archivo. Si no hay respuesta, no cambia nada.

### D2. Qué se puede cancelar
Solo un envío `REGISTERED` o `LINKED` con id de la API y sin estado `Generado` ni `Cancelado`. En el General, además, Siesa tiene que verlo pendiente (`PENDING`). Se expone como `canCancel` en la vista previa.

### D3. El General se cancela de último
Antes de llamar a la API, el back revisa el último envío de Descripciones técnicas, Criterios y Parámetros del elemento. Si alguno se puede cancelar, responde 409 con la lista y no llama a la API. El 409 de la API («se cancela de último») se interpreta igual (`PENDING_PLANS`), por si quedó algo pendiente por fuera de Rymel.

### D4. Provisional es un atributo del campo, no del origen
`siesa_technical_field.provisional` (bit, falso por omisión) solo cuenta con origen `FIXED`: en otro origen se guarda en falso. Cuando Rymel defina de dónde sale la familia, basta con cambiar el origen o quitar la marca en el admin.

## Risks / Trade-offs

- **Cancelar borra un registro real de la API.** Mitigación: confirmación con el id del registro, y en el General el aviso de que va de último.
- **El texto del 409 «ya se generó» no viene en la guía.** Se reconoce por «generó/generado», fuera de lo que va entre comillas, y se toma el nombre `.txt` si aparece. Si cambia, cae en `CONFLICT` y se muestra el mensaje de la API tal cual.
