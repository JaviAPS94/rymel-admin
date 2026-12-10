## ADDED Requirements

### Requirement: Estructura de referencia SAP por tipo, versionada
Cada tipo de producto SHALL tener como máximo una versión de formato `ACTIVE` y como máximo una `DRAFT`. Un formato SHALL estar formado por un separador de un carácter y una lista ordenada de segmentos. Cada segmento SHALL tener una fuente: `ELEMENT_FIELD` (con `field_key`), `SUBTYPE_CODE`, `TYPE_CODE`, `NORM_NAME`, `COUNTRY_ISO` o `LITERAL` (con `literal`). Opcionalmente, cada segmento SHALL poder llevar un rol único dentro del formato: `FASE`, `POTENCIA`, `TENSION_PRIMARIA`, `TENSION_SECUNDARIA`, `SUFIJO_FINAL` o `PAIS_CODE`. La base SHALL garantizar con índices únicos filtrados que no haya dos versiones activas ni dos borradores del mismo tipo.

#### Scenario: Migración crea la versión 1 de TRAFO
- **WHEN** corre la migración sobre la base actual
- **THEN** existe `TRAFO v1 ACTIVE` con separador `-` y los segmentos `phases(FASE)`, `power(POTENCIA)`, `primaryVoltage(TENSION_PRIMARIA)`, `secondaryVoltage(TENSION_SECUNDARIA)`, `SUBTYPE_CODE(SUFIJO_FINAL)`, `connection`, `NORM_NAME`, `COUNTRY_ISO(PAIS_CODE)` y `specification`, en ese orden

#### Scenario: Dos activas en el mismo tipo
- **WHEN** se intenta insertar una segunda fila `ACTIVE` para el mismo tipo, aunque sea sin pasar por la API
- **THEN** la base la rechaza por el índice único filtrado

### Requirement: Las versiones activas o retiradas son inmutables
El back SHALL rechazar con 409 cualquier cambio a los segmentos, al separador o al estado de una versión `ACTIVE` o `RETIRED`, salvo la transición `ACTIVE → RETIRED` que hace la activación. Para cambiar la estructura, el ADMIN SHALL crear un borrador, que clona la versión activa con `version = máximo + 1`.

#### Scenario: Editar la versión activa
- **WHEN** un ADMIN hace `PATCH` a los segmentos de la versión activa
- **THEN** el back responde 409 e indica que debe crear un borrador

#### Scenario: Nuevo borrador
- **WHEN** un ADMIN crea un borrador para `TRAFO` con la v1 activa
- **THEN** se crea la v2 `DRAFT` con los mismos segmentos y el mismo separador

#### Scenario: Ya hay un borrador
- **WHEN** se pide un borrador nuevo y el tipo ya tiene uno
- **THEN** el back responde 409 con el id del borrador existente

#### Scenario: Reutilizar una versión retirada
- **WHEN** un ADMIN quiere volver a la v1 retirada
- **THEN** crea un borrador a partir de ella (clonándola) y lo activa; la v1 sigue `RETIRED`

### Requirement: Activación validada y atómica
Activar un borrador SHALL, en una transacción, pasar la versión activa anterior a `RETIRED` y el borrador a `ACTIVE`, con fecha y usuario. El back SHALL rechazar la activación con 409 y listar **todos** los problemas si: no hay segmentos; hay posiciones repetidas; un `ELEMENT_FIELD` no tiene clave o su clave no está en el `field` de todos los subtipos activos del tipo (salvo `specification`); un `LITERAL` está vacío o contiene el separador; el separador no es uno de `- _ . /` o aparece en algún código de tipo o subtipo activo; faltan roles necesarios para el código de diseño cuando algún subtipo activo del tipo tiene `design_type_id`; o un rol está en una fuente que el código de diseño no sabe interpretar.

#### Scenario: Falta el rol POTENCIA
- **WHEN** se activa un borrador de `TRAFO` sin ningún segmento con rol `POTENCIA`
- **THEN** responde 409 con «Falta el rol Potencia, necesario para el código de diseño», y la v1 sigue activa

#### Scenario: Clave que no tienen todos los subtipos
- **WHEN** el borrador usa `ELEMENT_FIELD` con la clave `frequency` y el `field` 2 no la tiene
- **THEN** responde 409 nombrando la clave y los 28 subtipos que no la tienen

#### Scenario: Activación correcta
- **WHEN** se activa la v2 válida de `TRAFO`
- **THEN** la v2 queda `ACTIVE`, la v1 `RETIRED`, y la siguiente vista previa ya usa la v2

### Requirement: Impacto visible antes de activar
El back SHALL exponer el impacto de activar un borrador: una muestra de hasta 5 elementos reales del tipo con su referencia actual y la que tendrían con el borrador, los BOM cuyo código deja de ser prefijo de la referencia calculada para esos elementos, y los roles que cambian de fuente o de posición. El admin SHALL mostrarlo en el diálogo de confirmación. El impacto MUST NOT modificar ningún elemento.

#### Scenario: Reordenar los primeros segmentos
- **WHEN** el borrador pone `SUBTYPE_CODE` en la primera posición
- **THEN** el impacto muestra que el BOM `1-25-220-120` dejaría de encontrarse para elementos nuevos como el 3051, y aclara que los elementos existentes no cambian

### Requirement: Administración solo para ADMIN, desde el detalle del tipo
Los endpoints de escritura de formatos SHALL exigir el rol `ADMIN`; `DESIGN` y `NORM` reciben 403. El admin SHALL mostrar en `/types/:id` una tarjeta «Referencia SAP» con la versión activa y un ejemplo, que enlaza a `/types/:id/sap-reference`. En esa página SHALL estar el historial de versiones (paginado de 10 en 10), el editor del borrador (agregar, quitar y reordenar segmentos; elegir fuente, clave o literal, rol y separador) y una vista previa en vivo sobre un elemento real elegido con buscador. Las claves que se pueden elegir SHALL ser las del `field` de los subtipos activos del tipo, más `specification`.

#### Scenario: Usuario DESIGN
- **WHEN** un usuario con rol `DESIGN` llama `POST /sap-reference-format/:id/activate`
- **THEN** recibe 403

#### Scenario: Control optimista
- **WHEN** dos ADMIN editan el mismo borrador y el segundo guarda con un `updatedAt` desactualizado
- **THEN** el back responde 409 y el admin pide recargar

### Requirement: La pestaña «Mapeo ERP» desaparece
El admin SHALL dejar de mostrar la pestaña «Mapeo ERP» en `/design-code-rules`, y el back SHALL dejar de leer `design_code_sap_segment_mapping` para generar códigos de diseño. La tabla se mantiene y se elimina en un change posterior.

#### Scenario: Reglas de código
- **WHEN** un ADMIN abre `/design-code-rules`
- **THEN** ve las pestañas Potencia, Tensión primaria, Tensión secundaria y Sufijos, y un enlace que explica que las posiciones ahora se configuran en la referencia SAP de cada tipo

### Requirement: Alta de subtipo coherente con el formato
`POST /sub-type` y el `PATCH` que cambie `fieldId` SHALL rechazar con 409 un `field` al que le falte alguna clave `ELEMENT_FIELD` del formato activo del tipo, y nombrar las claves que faltan.

#### Scenario: Campo incompleto
- **WHEN** se crea un subtipo de `TRAFO` con un `field` sin la clave `connection`
- **THEN** responde 409 «Al campo le falta `connection`, que usa la referencia SAP de TRAFO»
