## ADDED Requirements

### Requirement: Estructura de la descripción por tipo, versionada
Cada tipo SHALL poder tener, para la clase `DESCRIPTION`, como máximo una versión `ACTIVE` y como máximo un `DRAFT`, con el mismo ciclo de vida que la referencia SAP (borrador, activación atómica, versiones inmutables, historial). Un formato de descripción SHALL tener un separador (` `, `-`, `_`, `.` o `/`) y una lista ordenada de segmentos. Además de las fuentes de la referencia SAP, cada segmento SHALL poder usar la fuente `SPECIFICATION_KIND` y tener `prefix`, `suffix` y `separator_before`.

#### Scenario: Migración crea la descripción v1 de TRAFO
- **WHEN** corre la migración sobre la base actual
- **THEN** existe `TRAFO DESCRIPTION v1 ACTIVE` con separador espacio y los segmentos `TYPE_CODE`, `phases` con sufijo `F`, `power` con sufijo `KVA`, `primaryVoltage`, `secondaryVoltage` con unión `/`, `connection` y `SPECIFICATION_KIND` con `ST`/`SP`, en ese orden

#### Scenario: Activas por clase
- **WHEN** `TRAFO` tiene activas la referencia SAP v1 y la descripción v1
- **THEN** la base lo acepta, y rechaza una segunda descripción `ACTIVE` para `TRAFO`

### Requirement: Armado de la descripción
El valor de cada segmento SHALL ser `prefix + valor + suffix`, con el valor recortado. Los segmentos SHALL unirse con `separator_before` cuando lo tengan, y con el separador del formato si no. `SPECIFICATION_KIND` SHALL valer `standard_text` si la `specification` del elemento es `ST`, y la letra del ítem especial si es otra: el valor de `specification`, que es el mismo con el que termina la referencia SAP. Si el elemento no tiene `specification`, SHALL decidir con su ítem especial y usar la letra de ese ítem.

#### Scenario: Ejemplo del ERP
- **WHEN** se arma la descripción v1 de un elemento estándar `TRAFO` con fases `1`, potencia `10`, tensiones `13200` y `240`, y conexión `B`
- **THEN** el resultado es `TRAFO 1F 10KVA 13200/240 B ST`

#### Scenario: Elemento especial
- **WHEN** la especificación del elemento es `B` (ítem especial «Bil Aumentado»)
- **THEN** el último bloque de la descripción es `B`, igual que el último segmento de su referencia SAP

#### Scenario: Especial sin especificación
- **WHEN** el elemento no trae `specification` y su ítem especial es `N`
- **THEN** el último bloque es `N`

#### Scenario: Especial sin letra
- **WHEN** el elemento es especial y no se conoce su letra
- **THEN** el armado devuelve el error «Falta el valor de «Estándar / especial»» y la norma no se guarda

#### Scenario: Valor vacío
- **WHEN** la conexión está vacía
- **THEN** el armado devuelve el error «Falta el valor de «Conexión»» y no escribe ni prefijo ni sufijo para ese segmento

### Requirement: Piezas exclusivas de cada clase
El back SHALL rechazar con 400 al guardar el borrador, y con 409 al activar, un formato `SAP_REFERENCE` con `prefix`, `suffix`, `separator_before` o `SPECIFICATION_KIND`, y un formato `DESCRIPTION` con roles. En `DESCRIPTION`, `SPECIFICATION_KIND` SHALL aparecer como mucho una vez, con `standard_text` no vacío. El segmento SHALL NOT tener texto de especial.

#### Scenario: Sufijo en la referencia SAP
- **WHEN** un ADMIN guarda un borrador de referencia SAP con `suffix = 'KVA'` en la potencia
- **THEN** el back responde 400: «Segmento 2: la referencia SAP no admite prefijo, sufijo ni unión propia»

#### Scenario: Rol en la descripción
- **WHEN** un ADMIN guarda un borrador de descripción con el rol `POTENCIA`
- **THEN** el back responde 400: «Segmento 3: la descripción no lleva roles»

### Requirement: Largo máximo de 40 caracteres
La descripción SHALL tener como máximo 40 caracteres. La activación de un formato `DESCRIPTION` SHALL rechazarse (409) si algún elemento del tipo pasaría de 40 con ese formato. Guardar una norma SHALL rechazarse (400) si la descripción calculada de un elemento pasa de 40.

#### Scenario: Borrador demasiado largo
- **WHEN** un ADMIN agrega al borrador el segmento `NORM_NAME` y 12 elementos pasarían de 40
- **THEN** la activación responde 409 con «12 elementos pasarían de 40 caracteres (el más largo: 3045, 47)»

#### Scenario: Elemento demasiado largo
- **WHEN** se guarda una norma con un elemento cuya descripción tendría 43 caracteres
- **THEN** el back responde 400 «Elemento 1: la descripción tiene 43 caracteres; el máximo es 40» y no guarda nada

### Requirement: Cálculo y congelado al guardar la norma
Al guardar una norma, el back SHALL calcular la descripción de un elemento si es nuevo, si cambiaron sus valores, su subtipo o su ítem especial, o si no tiene descripción y su tipo tiene un formato de descripción activo. En cualquier otro caso SHALL conservar la descripción guardada. SHALL guardar `description` y `description_format_id`. SHALL ignorar cualquier descripción que mande el cliente. Si el tipo no tiene formato de descripción activo, `description` SHALL quedar `NULL` sin error.

#### Scenario: Cambiar el nombre de la norma
- **WHEN** se cambia el nombre de una norma sin tocar sus elementos
- **THEN** las descripciones de sus elementos no cambian

#### Scenario: Elemento editado después de activar la v2
- **WHEN** existe la descripción v2 activa y se cambia la potencia de un elemento generado con la v1
- **THEN** el elemento queda con la descripción de la v2 y `description_format_id` de la v2

#### Scenario: Elemento intacto después de activar la v2
- **WHEN** se guarda la norma sin tocar un elemento generado con la v1
- **THEN** conserva su descripción y `description_format_id` de la v1

#### Scenario: Cliente viejo
- **WHEN** el cliente actual guarda una norma, sin saber que existe la descripción
- **THEN** cada elemento nuevo o editado queda con su descripción calculada

### Requirement: Administración desde el detalle del tipo
El detalle del tipo SHALL mostrar una tarjeta «Descripción» junto a «Referencia SAP», con la versión activa y un ejemplo real con su largo. La tarjeta SHALL llevar a `/types/:id/description`, una página solo para ADMIN que reutiliza la de la referencia SAP. El editor SHALL mostrar las columnas Prefijo, Sufijo y Unión en lugar de Rol, y para la fuente «Estándar / especial» dos textos en lugar del campo. La vista previa SHALL mostrar la descripción guardada del elemento elegido, la del borrador y el contador `n/40`.

#### Scenario: Ver la estructura activa
- **WHEN** un ADMIN abre `/types/1002/description`
- **THEN** ve la v1 como `[TRAFO] [1F] [25KVA] [220]/[120] [CG] [ST]` y el ejemplo `TRAFO 1F 25KVA 220/120 CG ST 28/40`

#### Scenario: Activar sin problemas
- **WHEN** un ADMIN activa un borrador que cabe en 40 para todos los elementos
- **THEN** el diálogo muestra la muestra de 5 elementos y «Las descripciones que ya existen no cambian», sin secciones de BOM ni de roles, y al confirmar la versión queda activa

#### Scenario: NORM entra a la página
- **WHEN** un usuario con rol `NORM` llama a `/element-format?typeId=1002&kind=DESCRIPTION`
- **THEN** el back responde 403
