# Spec Delta

## Purpose

Matricular en Siesa, desde la pestaña ÍTEMS de un diseño, los planos Parámetros, Criterios y Descripciones técnicas del producto terminado de cada elemento, después de su plano General, con el mismo flujo de vista previa, matrícula y seguimiento que el General.

## ADDED Requirements

### Requirement: El General primero
Un elemento SHALL poder matricular Parámetros, Criterios o Descripciones técnicas solo si su plano General ya se envió desde Rymel y la API lo aceptó o lo enlazó. Si el General no se envió, fue rechazado o está por verificar, el plano SHALL aparecer bloqueado con el motivo.

#### Scenario: General sin enviar
- **WHEN** se abre la subpestaña Parámetros de un elemento cuyo General nunca se envió desde Rymel
- **THEN** el elemento aparece como «Matricula primero el General» y Matricular está deshabilitado

#### Scenario: Ítem creado en Siesa por fuera de Rymel
- **WHEN** el ítem ya existe en Siesa pero su General no se envió desde Rymel
- **THEN** los planos aparecen bloqueados con «El ítem ya existe en Siesa y no se creó desde Rymel: modificarlo requiere reemplazar, que todavía no está disponible»

#### Scenario: General enviado
- **WHEN** el General del elemento se registró en la API desde Rymel (pendiente, generado o ya cargado en Siesa)
- **THEN** los tres planos se pueden matricular si sus datos están completos

### Requirement: Estado de cada plano
La API no permite consultar Parámetros, Criterios ni Descripciones técnicas por referencia. El estado de cada uno SHALL salir del último envío desde Rymel registrado en la bitácora y de la consulta de ese registro en la API por su id: sin enviar, pendiente, generado (con su archivo), rechazado o por verificar.

#### Scenario: Plano pendiente pasa a generado
- **WHEN** los Parámetros del elemento son el registro 21 y la API dice que ya están en el archivo `02_Parametros_20261216_101600.txt`
- **THEN** al actualizar el estado el plano aparece como «Generado, esperando carga en Siesa» con ese archivo

#### Scenario: Plano ya enviado
- **WHEN** los Criterios del elemento ya se enviaron desde Rymel y están pendientes
- **THEN** Matricular está deshabilitado para ese plano

### Requirement: Matricular un plano
Al matricular un plano, el servidor SHALL volver a armar y validar los datos desde la base, verificar el requisito del General y que el plano no se haya enviado ya, enviarlo a la API e interpretar la respuesta como en el General: 201 con o sin advertencias, 400 con errores por campo, 409 por otro tipo de ítem, 409 por un registro pendiente del mismo plano (se enlaza a ese id) y falta de respuesta (por verificar). Solo ADMIN y DESIGN SHALL poder matricular.

#### Scenario: Registro pendiente del mismo plano
- **WHEN** la API responde 409 porque ya hay un plano de Criterios pendiente con id 30 para la referencia
- **THEN** el elemento queda con Criterios «Enviado, pendiente» enlazado al registro 30, sin error

#### Scenario: Advertencia de plano sin General
- **WHEN** la API acepta los Parámetros con la advertencia de que no hay un General registrado para la referencia
- **THEN** la pantalla muestra la advertencia

#### Scenario: Usuario sin permiso
- **WHEN** un usuario NORM intenta matricular Parámetros
- **THEN** el servidor responde 403

### Requirement: Por verificar
Si la API no responde al enviar un plano, el plano SHALL quedar «por verificar». Como no hay consulta por referencia, se SHALL poder volver a enviar con una confirmación que explique el riesgo: si seguía pendiente, la API responde 409 y se enlaza; si ya se había generado, se registra otra vez con advertencia y hay que avisar a Rymel.

#### Scenario: Reenvío de un plano por verificar
- **WHEN** un usuario reenvía unos Parámetros por verificar y la API responde 409 con el registro pendiente 21
- **THEN** el plano queda enlazado al registro 21 como pendiente

### Requirement: Bitácora de cada plano
Cada envío de un plano a la API SHALL quedar en la misma bitácora que el General, con el plano, el usuario, la fecha, los datos enviados y la respuesta.

#### Scenario: Envío de Descripciones técnicas
- **WHEN** un usuario matricula las Descripciones técnicas de un elemento
- **THEN** la bitácora tiene un registro con el plano Descripciones técnicas y la lista de campos enviada
