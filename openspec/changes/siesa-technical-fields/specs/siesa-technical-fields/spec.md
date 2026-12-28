## ADDED Requirements

### Requirement: Campos de la descripción técnica por tipo
Cada tipo SHALL tener su lista ordenada de campos de la descripción técnica de Siesa. Cada campo SHALL tener un nombre en Rymel, un nombre en Siesa, si es obligatorio y un origen: segmento de la referencia SAP, campo del elemento, código del subtipo, norma, país de la norma o valor fijo. Según el origen, SHALL tener además el campo del elemento o el valor fijo.

#### Scenario: Tipo Transformador después de la migración
- **WHEN** se consultan los campos del tipo 1002
- **THEN** se obtienen 13 campos en el orden Potencia, TensionPrimariaNominal, TensionSecundariaNominal, Fases, Transforamdor tipo, GrupoConexion, NormaReferencia, Pais, Liquido aislante, Familia, Descripción Familia, Unid/Equivalente y Derivaciones

### Requirement: Guardar la lista completa
El administrador SHALL guardar la lista completa de una vez. El servidor SHALL rechazarla entera, con un error por fila, cuando:
- falta el nombre o el nombre en Siesa;
- un nombre en Siesa se repite;
- falta el campo del elemento o el valor fijo que pide su origen;
- se usa un campo del elemento que ningún subtipo del tipo tiene.

#### Scenario: Nombre en Siesa repetido
- **WHEN** se guarda una lista con «Fases» en la fila 2 y «fases» en la fila 3
- **THEN** responde 400 con el error en `fields[2].siesaField` y la lista guardada no cambia

### Requirement: Copiar de otro tipo
El administrador SHALL poder copiar los campos de otro tipo. Se SHALL agregar solo los que no existen ya (por nombre en Siesa), al final, y guardarse. Si alguno usa un campo del elemento que este tipo no tiene, la copia SHALL quedar sin guardar para que se corrija.

#### Scenario: Tipo nuevo sin campos
- **WHEN** un tipo sin campos copia los de Transformador
- **THEN** queda con sus 13 campos guardados

### Requirement: Aviso de obligatorios de la guía
La pantalla SHALL avisar qué campos obligatorios de la guía (9.5) faltan, sin impedir guardar.

#### Scenario: Lista sin Familia
- **WHEN** la lista no tiene ningún campo con el nombre en Siesa «Familia»
- **THEN** el aviso nombra Familia
