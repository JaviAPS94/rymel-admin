## MODIFIED Requirements

### Requirement: Datos de Parámetros
El plano Parámetros SHALL enviar `referencia` y `bodegaAsignacion` = la bodega del tipo. SHALL enviar `unidadVenta` solo si el tipo la tiene; si no, la vista previa SHALL mostrar UND con el origen «Lo pone la API». Un tipo sin bodega SHALL bloquear el plano.

#### Scenario: Elemento 3051
- **WHEN** se arma el plano del elemento con la referencia `1-25-220-120-CV-CT-NTCA-CO-ST` y el Transformador tiene la bodega RCAL
- **THEN** se envía `{"referencia":"1-25-220-120-CV-CT-NTCA-CO-ST","bodegaAsignacion":"RCAL"}`

#### Scenario: Tipo sin bodega
- **WHEN** el tipo no tiene bodega
- **THEN** la fila dice «Configura la bodega de asignación del tipo X en el admin» y no hay cuerpo

### Requirement: Opcionales del General y de Descripciones técnicas
El General SHALL enviar `unidadOrden` y `grupoImpositivo`, y Descripciones técnicas SHALL enviar `codigoDescripcion`, solo cuando el tipo los tiene. Si no, la vista previa SHALL mostrar lo que pone la API (la unidad de inventario, 0001 y CV).

#### Scenario: Grupo impositivo del tipo
- **WHEN** el tipo tiene el grupo impositivo 0048
- **THEN** el General lleva `"grupoImpositivo":"0048"` con el origen «Tipo»
