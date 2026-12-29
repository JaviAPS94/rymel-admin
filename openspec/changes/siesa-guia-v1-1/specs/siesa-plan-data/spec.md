## MODIFIED Requirements

### Requirement: Datos de Parámetros
El plano Parámetros SHALL enviar `referencia` (la referencia SAP del elemento) y `bodegaAsignacion` = `RCAL`, un valor fijo. No SHALL enviar `unidadVenta`, `unidadInventario`, `item` ni `reemplaza`. La vista previa SHALL mostrar la unidad de venta `UND` con el origen «Lo pone la API» (guía v1.1, 6.2 y 7).

#### Scenario: Elemento 3051
- **WHEN** se arma el plano del elemento con la referencia `1-25-220-120-CV-CT-NTCA-CO-ST`
- **THEN** se envía `{"referencia":"1-25-220-120-CV-CT-NTCA-CO-ST","bodegaAsignacion":"RCAL"}`

### Requirement: Datos de Descripciones técnicas
El plano Descripciones técnicas SHALL enviar la referencia SAP y estos campos:
- Potencia, TensionPrimariaNominal, TensionSecundariaNominal y Fases, desde los segmentos de la referencia SAP del elemento;
- NormaReferencia, desde la norma;
- «Transforamdor tipo», desde el código del subtipo;
- GrupoConexion, desde la conexión;
- Pais, desde el nombre del país de la norma, en mayúsculas.

No SHALL enviar `codigoDescripcion`: lo pone la API (`CV`), y la vista previa SHALL mostrarlo con el origen «Lo pone la API» (guía v1.1, 6.4).

#### Scenario: Elemento 3051
- **WHEN** se arma el plano del elemento `1-25-220-120-CV-CT-NTCA-CO-ST` de la norma NTCA de Colombia
- **THEN** se envían Fases 1, Potencia 25, TensionPrimariaNominal 220, TensionSecundariaNominal 120, NormaReferencia NTCA, Transforamdor tipo CV, GrupoConexion CT y Pais COLOMBIA, sin `codigoDescripcion`
