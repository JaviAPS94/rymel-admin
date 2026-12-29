## MODIFIED Requirements

### Requirement: Datos del General de producto terminado
El plano General de un elemento SHALL enviar `referencia` (la referencia SAP del elemento), `descripcion` (la descripción del elemento), `descripcionCorta` (el código de diseño), y `tipoInventario` y `configSerial` (códigos de Siesa del tipo del elemento). SHALL enviar `unidadInventario` solo si el tipo la tiene configurada. Si no la tiene, no SHALL enviarla y la vista previa SHALL mostrar `UND` con el origen «Lo pone la API» (guía v1.1, secciones 4 y 7). No SHALL enviar `item` ni `reemplaza`.

#### Scenario: Elemento 3051 con el Transformador configurado
- **WHEN** el elemento 3051 del diseño 29 tiene la referencia `1-25-220-120-CV-CT-NTCA-CO-ST`, la descripción `TRAFO 1F 25KVA 220/120 CT ST`, el diseño tiene el código `1DAA2612-CO CV` y el Transformador tiene `INV1430`, `UND` y `1`
- **THEN** se envían los seis campos, `unidadInventario` incluida

#### Scenario: Tipo sin unidad de inventario
- **WHEN** el tipo no tiene unidad de inventario
- **THEN** el General se puede matricular, no lleva `unidadInventario` y la vista previa muestra «UND · Lo pone la API»
