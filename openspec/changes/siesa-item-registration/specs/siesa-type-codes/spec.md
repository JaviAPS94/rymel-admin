# Spec Delta

## Purpose

Asociar a cada tipo de producto los códigos de Siesa que necesita el plano General del producto terminado, para que sean valores conocidos al matricular cualquier elemento de ese tipo.

## ADDED Requirements

### Requirement: Códigos de Siesa del tipo
Cada tipo SHALL tener tres códigos de Siesa opcionales: tipo de inventario (máx. 14), unidad de inventario (máx. 4) y configuración de serial (máx. 10). Cada código SHALL contener solo letras sin tilde y números, sin espacios, y SHALL guardarse como texto, conservando los ceros a la izquierda.

#### Scenario: Transformador después de la migración
- **WHEN** se aplica la migración
- **THEN** el tipo Transformador tiene tipo de inventario `INV1430`, unidad de inventario `UND` y configuración de serial `1`

#### Scenario: Código con espacios o tildes
- **WHEN** un ADMIN guarda el tipo de inventario `INV 1430` o la unidad `UNÍ`
- **THEN** el servidor responde 400 con el mensaje del campo y no guarda el cambio

#### Scenario: Código demasiado largo
- **WHEN** un ADMIN guarda una unidad de inventario de 5 caracteres
- **THEN** el servidor responde 400 indicando que admite máximo 4

### Requirement: Administración de los códigos
Un ADMIN SHALL poder ver, asignar, cambiar y borrar los tres códigos desde el detalle del tipo en el admin. El admin SHALL avisar cuando falte alguno, porque sin ellos no se puede matricular ningún elemento del tipo en Siesa. Solo el rol ADMIN SHALL poder modificarlos.

#### Scenario: Tipo sin códigos
- **WHEN** un ADMIN abre un tipo que no tiene tipo de inventario
- **THEN** la tarjeta Siesa muestra el campo vacío y el aviso «Sin estos códigos no se puede matricular en Siesa»

#### Scenario: Cambiar un código
- **WHEN** un ADMIN cambia la configuración de serial del Transformador a `10` y guarda
- **THEN** la tarjeta muestra `10` y la siguiente vista previa de matrícula de un transformador usa `10`

#### Scenario: Usuario sin rol ADMIN
- **WHEN** un usuario DESIGN intenta modificar los códigos por la API
- **THEN** el servidor responde 403
