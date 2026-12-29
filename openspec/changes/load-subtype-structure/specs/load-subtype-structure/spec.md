## ADDED Requirements

### Requirement: Cargar la estructura de otro subtipo
El formulario del elemento SHALL ofrecer «Cargar de otro subtipo», que carga los campos del conjunto del subtipo elegido y sus accesorios sugeridos. El elemento SHALL seguir siendo de su subtipo.

#### Scenario: Formulario recién abierto
- **WHEN** el usuario carga Autoprotegido sobre un Convencional sin haber escrito nada
- **THEN** los campos y los accesorios pasan a ser los de Autoprotegido sin pedir confirmación, y el aviso dice que el elemento sigue siendo Convencional

#### Scenario: Con datos escritos
- **WHEN** el usuario escribió Potencia = 25 y carga otro subtipo cuyo conjunto también tiene Potencia
- **THEN** se pide confirmación, y al reemplazar Potencia conserva 25

#### Scenario: Otro subtipo sin sugeridos
- **WHEN** el otro subtipo no tiene accesorios sugeridos
- **THEN** el aviso dice que los accesorios actuales se quitan, y al reemplazar el elemento queda sin accesorios

#### Scenario: Cancelar
- **WHEN** el usuario cancela el modal
- **THEN** el formulario no cambia

### Requirement: Referencia SAP del subtipo del elemento
La referencia SAP y la descripción SHALL seguir usando la estructura del subtipo del elemento después de cargar otra estructura.

#### Scenario: Código del subtipo
- **WHEN** se carga Autoprotegido sobre un Convencional
- **THEN** la referencia sigue con el código CV
