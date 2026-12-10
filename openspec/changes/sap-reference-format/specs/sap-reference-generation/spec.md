## ADDED Requirements

### Requirement: El back es el único que calcula la referencia
`project-back` SHALL calcular la referencia SAP con el formato activo del tipo del subtipo: une los valores de los segmentos, en orden, con el separador. Para cada fuente SHALL usar: el `value` con esa `key` en los valores del elemento (`ELEMENT_FIELD`), `sub_type.code`, `type.code`, el nombre de la norma, `country.isoCode` o el literal. Los valores SHALL usarse sin espacios alrededor y sin otra transformación. `project-front` MUST NOT armar la referencia por su cuenta.

#### Scenario: Igual que hoy con la v1
- **WHEN** se calcula con la v1 un elemento `CVFM` de la norma `NTCA` (Colombia) con fases 1, potencia 25, tensiones 220/120, conexión `CG` y especificación `ST`
- **THEN** la referencia es `1-25-220-120-CVFM-CG-NTCA-CO-ST`, la misma que tiene hoy el elemento 3050

#### Scenario: Tipo sin formato activo
- **WHEN** se pide la referencia para un subtipo cuyo tipo no tiene formato activo
- **THEN** el back responde 409 «El tipo X no tiene una estructura de referencia SAP activa»

### Requirement: Vista previa para el formulario de elementos
`POST /sap-reference/preview` SHALL recibir `{ subTypeId, normName, countryId, values }` y devolver `{ reference, formatId, separator, segments: [{ position, label, role, value, missing }], errors, duplicateOf }`, sin guardar nada. Lo SHALL poder usar cualquier usuario con permiso para crear normas. Un segmento vacío SHALL devolverse con `missing: true` y no como error HTTP. `duplicateOf` SHALL indicar el elemento vivo que ya tiene ese mismo texto, si existe.

#### Scenario: Campo sin llenar
- **WHEN** se pide la vista previa sin `connection`
- **THEN** responde 200 con ese segmento en `missing: true` y la referencia muestra el hueco (`1-25-220-120-CVFM--NTCA-CO-ST`)

#### Scenario: Valor con separador
- **WHEN** el nombre de la norma es `NTC-A`
- **THEN** responde 200 con un error en `errors` que nombra el segmento «Norma» y dice que no puede contener `-`

#### Scenario: Referencia repetida
- **WHEN** los valores dan `1-25-220-120-CV-CT-NTCA-CO-ST`, que ya tiene el elemento 3051
- **THEN** `duplicateOf` trae el id 3051 y su norma; el cliente lo muestra como aviso y deja continuar

### Requirement: El cliente muestra la vista previa y mantiene la edición manual
`ElementForm` SHALL pedir la vista previa con *debounce* de 300 ms cada vez que cambie un valor, el subtipo, el nombre de la norma o el país, y SHALL mostrar la referencia por segmentos, con los que faltan resaltados. Si el usuario desbloquea el campo y cambia el texto, el elemento SHALL enviarse con `elements[i].sapReferenceManual=true` y SHALL verse el aviso «La referencia escrita a mano no se recalcula. El código de diseño se sigue calculando con los valores del elemento». Si la vista previa falla, el formulario SHALL dejar guardar igual.

#### Scenario: Editar a mano
- **WHEN** el usuario desbloquea la referencia y escribe `1-25-ESPECIAL`
- **THEN** ve el aviso y el elemento se envía con ese texto y con `sapReferenceManual=true`

#### Scenario: Volver a la calculada
- **WHEN** el usuario con referencia manual pulsa «Restablecer»
- **THEN** se vuelve a mostrar la calculada y se envía con `sapReferenceManual=false`

### Requirement: Reglas al guardar una norma
Al crear o editar una norma, el back SHALL, por cada elemento:
- Si es nuevo o cambiaron sus `values` o su `subType`: calcular con el formato activo y guardar `sap_refence`, `sap_reference_format_id`, `sap_reference_segments` y `sap_reference_manual = 0`. Si viene marcado como manual, SHALL guardar el texto recibido (sin espacios alrededor, no vacío, como máximo 255 caracteres) con `manual = 1`, y también la foto y el formato calculados.
- Si ya existía y no cambiaron ni sus `values` ni su `subType`: MUST NOT modificar su referencia, foto, formato ni marca manual, aunque hayan cambiado el nombre o el país de la norma, o el formato activo.

Un segmento vacío o con el separador en un elemento que se va a calcular (no manual) SHALL hacer que toda la norma se rechace con 400, nombrando el elemento y el segmento.

#### Scenario: Cambiar el nombre de la norma
- **WHEN** se cambia el nombre de `NTCA` a `NTCA2` y se guarda sin tocar sus elementos
- **THEN** las referencias de sus elementos siguen diciendo `NTCA`

#### Scenario: Elemento editado después de cambiar el formato
- **WHEN** con la v2 activa se cambia la potencia de un elemento generado con la v1
- **THEN** su referencia se calcula con la v2 y su `sap_reference_format_id` pasa a la v2

#### Scenario: Elemento intacto después de cambiar el formato
- **WHEN** con la v2 activa se guarda una norma con elementos de la v1 sin cambios
- **THEN** esos elementos conservan su texto, su foto y la v1

#### Scenario: El cliente manda otro texto sin marcarlo como manual
- **WHEN** después de desplegar el front llega un elemento nuevo con `sapReference` distinto del calculado y sin `sapReferenceManual`
- **THEN** el back guarda la referencia calculada (el texto recibido se ignora)

#### Scenario: Compatibilidad con el front anterior
- **WHEN** con la regla transitoria activa llega de un front viejo un elemento nuevo con un texto distinto del calculado
- **THEN** el back lo guarda como manual y registra un aviso en el log

### Requirement: Foto de segmentos por elemento
Cada elemento SHALL guardar en `sap_reference_segments` la lista `[{ position, source, role, value }]` calculada al generar su referencia, aunque el texto sea manual. La migración SHALL llenarla para los elementos existentes partiendo **el texto guardado** con la estructura de la v1, no volviéndolo a calcular, y SHALL abortar si algún elemento no tiene exactamente 9 segmentos.

#### Scenario: Elemento con el país desactualizado
- **WHEN** la migración llena la foto del elemento 1014 (`…-NTCA-CO-B`, cuya norma hoy es de EC)
- **THEN** su segmento `PAIS_CODE` queda `CO`, igual que su texto

### Requirement: El código de diseño lee los segmentos por rol
`DesignCodeGenerationService` SHALL tomar la fase, la potencia, las tensiones, el código de subtipo y el país del segmento con el rol correspondiente en `sap_reference_segments`, y MUST NOT partir `sap_refence` ni leer `design_code_sap_segment_mapping`. Un elemento sin foto SHALL dar 400 con un mensaje que pide editarlo y guardarlo de nuevo.

#### Scenario: Los códigos ya emitidos no cambian
- **WHEN** después de la migración se recalcula el código base de los 21 diseños existentes
- **THEN** cada uno coincide con el prefijo de su `design.code` actual (sin el sufijo de desambiguación)

#### Scenario: Referencia manual
- **WHEN** se genera el código de diseño de un elemento con referencia manual `1-25-ESPECIAL`
- **THEN** el código se calcula con los valores de su foto y no da error de formato

#### Scenario: Formato reordenado
- **WHEN** con una v2 que pone `SUBTYPE_CODE` primero se crea un elemento y después un diseño con él
- **THEN** el código de diseño es el mismo que con la v1 para los mismos valores
