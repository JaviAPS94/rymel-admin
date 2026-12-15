# Spec Delta

## Purpose

Matricular en Siesa, desde un diseño, el ítem de producto terminado de cada uno de sus elementos mediante el plano General de la API de planos Siesa, mostrando antes qué se enviará, qué falta y en qué estado está cada ítem en Siesa.

## ADDED Requirements

### Requirement: Datos del General de producto terminado
El plano General de un elemento SHALL enviar solo seis campos: `referencia` (referencia SAP del elemento), `descripcion` (descripción del elemento), `descripcionCorta` (código de diseño) y `tipoInventario`, `unidadInventario` y `configSerial` (códigos de Siesa del tipo del elemento). No SHALL enviar `item` ni `reemplaza`.

#### Scenario: Elemento completo
- **WHEN** el elemento 3051 del diseño 29 tiene referencia `1-25-220-120-CV-CT-NTCA-CO-ST`, descripción `TRAFO 1F 25KVA 220/120 CT ST`, el diseño tiene código `1DAA2612-CO CV` y el Transformador tiene `INV1430`, `UND` y `1`
- **THEN** el General que se enviaría tiene exactamente esos seis valores y ningún otro campo

### Requirement: Límites de los datos del General
Los datos SHALL cumplir los límites de la API: referencia y descripción hasta 40 caracteres, descripción corta hasta 20, tipo de inventario hasta 14, unidad de inventario hasta 4 y configuración de serial hasta 10. Los textos SHALL usar solo caracteres de Windows-1252, sin saltos de línea ni tabulaciones.

#### Scenario: Descripción corta de 21 caracteres
- **WHEN** el código de diseño mide 21 caracteres
- **THEN** la vista previa indica que la descripción corta supera los 20 caracteres que admite Siesa

### Requirement: Un ítem por elemento
Un diseño con varios elementos SHALL producir un General por elemento, cada uno con su referencia y su descripción y todos con el mismo código de diseño. Cada elemento SHALL matricularse por separado.

#### Scenario: Diseño con tres elementos
- **WHEN** se abre la vista previa de un diseño con tres elementos
- **THEN** se ven tres ítems, cada uno con su propio estado y su propio botón Matricular

### Requirement: Lo que falta para matricular
La vista previa SHALL indicar, por elemento, cada dato que impide matricular, con un mensaje que diga cómo resolverlo: referencia o descripción vacía, diseño sin guardar o sin código de diseño, código de diseño provisional, tipo sin alguno de sus códigos de Siesa, un valor que supera el largo máximo o que tiene caracteres no permitidos. Mientras falte algo, Matricular SHALL estar deshabilitado y el servidor SHALL rechazar la matrícula con 400.

#### Scenario: Tipo sin tipo de inventario
- **WHEN** el Transformador no tiene tipo de inventario
- **THEN** el campo aparece vacío con «Configura el tipo de inventario del tipo Transformador en el admin» y Matricular está deshabilitado

#### Scenario: Código de diseño provisional
- **WHEN** el diseño tiene el código `DESIGN_1769136541805`
- **THEN** la vista previa marca el código como provisional y Matricular está deshabilitado

#### Scenario: Referencia de 41 caracteres
- **WHEN** la referencia SAP del elemento mide 41 caracteres
- **THEN** la vista previa indica que la referencia supera los 40 caracteres que admite Siesa

#### Scenario: El cliente intenta matricular con datos incompletos
- **WHEN** llega una matrícula de un elemento al que le falta la descripción
- **THEN** el servidor responde 400 con el dato que falta y no llama a la API de Siesa

### Requirement: Estado en Siesa consultado en vivo
El estado de cada elemento SHALL salir de consultar en el momento el consecutivo de Siesa y el estado de su plano en la API, no solo de los registros de Rymel, porque hay ítems matriculados en Siesa por fuera de Rymel. Solo el estado «Se puede matricular» SHALL permitir matricular. Si el ítem ya existe en Siesa con otra descripción, la vista previa SHALL mostrar ambas.

#### Scenario: Referencia sin plano General
- **WHEN** el consecutivo responde 404 indicando que la referencia no tiene un plano General registrado
- **THEN** el elemento aparece como «Se puede matricular»

#### Scenario: General pendiente de generarse
- **WHEN** el consecutivo responde 404 indicando que su plano General (id 15) está pendiente de generarse
- **THEN** el elemento aparece como «Enviado, pendiente de generarse» y no se puede matricular

#### Scenario: General ya en un archivo plano
- **WHEN** el consecutivo responde 404 indicando que su plano General ya se generó en el archivo `01_General_20261203_101600.txt`
- **THEN** el elemento aparece como «Generado, esperando carga en Siesa» con el nombre del archivo y no se puede matricular

#### Scenario: Ítem matriculado por fuera de Rymel
- **WHEN** la referencia del elemento ya existe en Siesa como ítem `0600749` y Rymel no tiene registro de esa matrícula
- **THEN** el elemento aparece como «Ya existe en Siesa: ítem 0600749» y no se puede matricular

#### Scenario: Siesa no responde
- **WHEN** la consulta del consecutivo responde 503
- **THEN** el elemento aparece como «No se pudo consultar Siesa», Matricular está deshabilitado y hay una opción para reintentar

#### Scenario: Descripción distinta en Siesa
- **WHEN** Siesa tiene el ítem con la descripción `TRAFO 1F 25KVA 220/120 CT` y Rymel con `TRAFO 1F 25KVA 220/120 CT ST`
- **THEN** la vista previa muestra las dos descripciones

### Requirement: Matricular
Al matricular un elemento, el servidor SHALL volver a validar todos los datos, SHALL consultar el estado en Siesa justo antes de enviar y SHALL enviar el General solo si el estado es «Se puede matricular». Solo los roles ADMIN y DESIGN SHALL poder matricular.

#### Scenario: Matrícula aceptada
- **WHEN** la API responde 201 con el registro id 15 en estado Pendiente
- **THEN** el elemento queda «Enviado, pendiente de generarse» y se guarda el id 15

#### Scenario: Matrícula aceptada con advertencias
- **WHEN** la API responde 201 con la advertencia de que ya se había generado antes un plano General para esa referencia
- **THEN** el elemento queda enviado y la pantalla muestra la advertencia con la indicación de avisar a Rymel para que no cargue ambos archivos

#### Scenario: Datos rechazados por la API
- **WHEN** la API responde 400 con un error en `descripcionCorta`
- **THEN** la pantalla muestra el error en el campo «Descripción corta (código de diseño)» y el elemento sigue sin matricular

#### Scenario: Referencia registrada con otro tipo de ítem
- **WHEN** la API responde 409 porque la referencia ya está registrada como Semielaborado
- **THEN** la pantalla muestra «La referencia ya está registrada como Semielaborado en Siesa» y no se puede matricular

#### Scenario: Ya había un General pendiente
- **WHEN** la API responde 409 porque ya existe un plano General pendiente con id 15 para la referencia
- **THEN** el elemento queda «Enviado, pendiente de generarse» enlazado al id 15, sin error

#### Scenario: Dos personas matriculan a la vez
- **WHEN** dos usuarios matriculan el mismo elemento al mismo tiempo
- **THEN** la API registra uno y responde 409 al otro, y ambos ven el elemento enviado con el mismo id

#### Scenario: Sin respuesta de la API
- **WHEN** la API no responde dentro del tiempo límite
- **THEN** el elemento queda «Por verificar» y, al actualizar el estado, se resuelve consultando Siesa sin volver a enviar si ya está pendiente o generado

#### Scenario: Usuario sin permiso
- **WHEN** un usuario con rol NORM intenta matricular
- **THEN** el servidor responde 403

### Requirement: Bitácora de envíos
Cada envío a la API, aceptado o no, SHALL quedar registrado con el usuario, la fecha, los datos enviados y la respuesta. Un intento que se bloquea antes de enviar (faltan datos o Siesa dice que no está disponible) no SHALL registrarse, porque no llegó a Siesa.

#### Scenario: Envío aceptado y reintento bloqueado
- **WHEN** un usuario matricula un elemento, la API lo acepta, y después alguien vuelve a pulsar Matricular
- **THEN** la bitácora tiene un solo registro, con el usuario, los seis campos enviados y la respuesta de la API

### Requirement: Seguimiento del envío
Para un elemento enviado, Rymel SHALL poder actualizar su estado consultando el registro en la API (Pendiente o Generado, con archivo plano y fecha de proceso) y el consecutivo en Siesa (número de ítem cuando Rymel cargue el archivo). La vista previa SHALL actualizar el estado al abrirse y con un botón «Actualizar estado».

#### Scenario: Pasa a Generado
- **WHEN** el registro 15 ya está en el archivo `01_General_20261215_101600.txt`
- **THEN** el elemento aparece «Generado, esperando carga en Siesa» con el nombre del archivo

#### Scenario: Ya existe en Siesa
- **WHEN** Rymel cargó el archivo y el consecutivo devuelve el ítem `0600812`
- **THEN** el elemento aparece «Ya existe en Siesa: ítem 0600812»
