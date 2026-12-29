## ADDED Requirements

### Requirement: Valores fijos de los planos en el tipo
El tipo SHALL guardar, además de sus códigos de Siesa, la unidad de orden, el grupo impositivo, la bodega de asignación, la unidad de venta y el código de descripción técnica. Cada uno SHALL aceptar solo letras sin tilde y números, sin espacios, hasta su largo de la guía (4, 4, 5, 4 y 10). Vacío SHALL guardarse como `NULL`.

#### Scenario: Bodega con espacios
- **WHEN** se guarda la bodega `R CAL`
- **THEN** responde 400 con «Bodega de asignación: solo letras sin tilde y números, sin espacios»

### Requirement: Tarjeta Siesa por plano
La tarjeta «Valores fijos» y su página SHALL agrupar por plano los valores de General y Parámetros. El código de descripción técnica SHALL mostrarse y editarse con los campos de Descripciones técnicas. Las tres tarjetas de la pestaña Siesa SHALL llevar a su propia página con «Configurar». Un opcional vacío SHALL mostrar «Lo pone la API: <valor>». Solo los obligatorios (tipo de inventario, configuración serial y bodega) SHALL contar como faltantes.

#### Scenario: Transformador después de la migración
- **WHEN** se abre la pestaña Siesa del Transformador
- **THEN** la bodega muestra RCAL, la unidad de venta «Lo pone la API: UND» y no hay aviso de faltantes

#### Scenario: Configurar los valores fijos
- **WHEN** se pulsa «Configurar» en la tarjeta Valores fijos
- **THEN** se abre `/types/:id/siesa-fixed-values`, y «volver» regresa a la pestaña Siesa del tipo
