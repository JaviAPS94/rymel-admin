## MODIFIED Requirements

### Requirement: Estructura de referencia SAP por tipo, versionada
Los formatos SHALL guardarse en `element_format` con `kind = 'SAP_REFERENCE'`. Cada tipo SHALL tener como máximo una versión `ACTIVE` y como máximo una `DRAFT` **por clase**. La base SHALL garantizarlo con índices únicos filtrados sobre `(type_id, kind)`. El resto del requisito no cambia: separador de un carácter (`- _ . /`), segmentos ordenados con fuente y rol opcional único.

#### Scenario: La migración conserva la v1
- **WHEN** corre la migración `element-description-format`
- **THEN** la referencia SAP v1 de `TRAFO` sigue `ACTIVE` con sus 9 segmentos, con `kind = 'SAP_REFERENCE'`, y ninguna `sap_refence`, foto de segmentos ni `sap_reference_format_id` de los elementos cambia

### Requirement: Administración solo para ADMIN, desde el detalle del tipo
Los endpoints de administración SHALL estar en `/element-format` (listar con `?typeId&kind`, `field-keys`, `elements`, `draft`, `:id`, `preview`, `impact`, `activate`) y SHALL ser solo para ADMIN. `POST /sap-reference/preview` SHALL seguir igual para el cliente. La página `/types/:id/sap-reference` SHALL seguir existiendo.

#### Scenario: Rutas nuevas
- **WHEN** el admin crea un borrador de referencia SAP
- **THEN** llama a `POST /element-format/draft` con `{ typeId, kind: 'SAP_REFERENCE' }`

## ADDED Requirements

### Requirement: La referencia SAP no admite piezas de la descripción
Un formato `SAP_REFERENCE` SHALL rechazar `prefix`, `suffix`, `separator_before` y la fuente `SPECIFICATION_KIND`, para que la foto de segmentos que lee el código de diseño siga teniendo el valor crudo.

#### Scenario: Fuente estándar/especial en la referencia
- **WHEN** un ADMIN guarda un borrador de referencia SAP con un segmento `SPECIFICATION_KIND`
- **THEN** el back responde 400
