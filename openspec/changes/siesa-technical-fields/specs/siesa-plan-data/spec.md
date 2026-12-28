## MODIFIED Requirements

### Requirement: Datos de Descripciones técnicas
El plano Descripciones técnicas SHALL enviar la referencia SAP y los campos configurados en el tipo, en su orden y con su nombre en Siesa. El valor de cada uno SHALL salir de su origen. No SHALL enviar `codigoDescripcion`, que lo pone la API (`CV`). La vista previa SHALL mostrarlo con el origen «Lo pone la API».

Ningún dato SHALL ser provisional: los que antes llevaban el ejemplo de la guía son valores fijos del tipo. Un tipo sin campos configurados SHALL bloquear el plano con el aviso «Configura las descripciones técnicas de Siesa del tipo X en el admin».

#### Scenario: Elemento 3051 con la configuración de la migración
- **WHEN** se arma el plano del elemento `1-25-220-120-CV-CT-NTCA-CO-ST`
- **THEN** se envía el mismo cuerpo que antes del cambio, sin `codigoDescripcion` y sin datos provisionales

#### Scenario: Alias cambiado
- **WHEN** el administrador cambia el nombre en Siesa de «Transforamdor tipo» a «Transformador tipo»
- **THEN** el plano siguiente envía `{"campo":"Transformador tipo","valor":"CV"}`
