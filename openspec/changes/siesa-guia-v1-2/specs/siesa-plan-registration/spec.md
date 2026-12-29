## ADDED Requirements

### Requirement: Cancelar un envío pendiente
Un usuario con rol ADMIN o DESIGN SHALL poder cancelar desde la pestaña Ítems el último envío de un plano que la API tiene Pendiente (guía v1.2, 6.7). Rymel SHALL pedir confirmación con el id del registro. Si la API lo cancela o ya no lo tiene, la bitácora SHALL agregar una fila `CANCELLED` con quién canceló, el envío original SHALL quedar `Cancelado` y el plano SHALL volver a poder matricularse. Si ya se generó, SHALL quedar `Generado` con su archivo y Rymel SHALL decir que hay que avisar a Rymel. Si no hay respuesta, no SHALL cambiar nada.

#### Scenario: Parámetros pendientes
- **WHEN** un usuario confirma «Cancelar envío» en Parámetros, con el registro 21 Pendiente
- **THEN** se envía `DELETE /api/producto-terminado/parametros/21`, se muestra «Envío cancelado» y Parámetros vuelve a «Se puede matricular»

#### Scenario: Ya generado
- **WHEN** la API responde 409 porque el registro ya se generó
- **THEN** se muestra «No se puede cancelar: ya se generó el archivo plano», con el archivo, y que hay que avisar a Rymel para que no lo cargue

### Requirement: El General se cancela de último
El General SHALL poder cancelarse solo si Descripciones técnicas, Criterios y Parámetros del elemento no tienen envíos pendientes. Si alguno lo tiene, el servidor SHALL responder 409 con la lista, sin llamar a la API.

#### Scenario: Parámetros todavía pendientes
- **WHEN** un usuario cancela el General y Parámetros sigue Pendiente
- **THEN** se muestra «El General se cancela de último. Cancela primero: Parámetros» y no se llama a la API
