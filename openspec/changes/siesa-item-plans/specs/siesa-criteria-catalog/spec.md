# Spec Delta

## Purpose

Administrar por tipo de producto los planes de criterios de Siesa y cómo se obtiene el mayor de cada uno, para que el plano Criterios de cualquier elemento se calcule solo y el catálogo crezca con nuevos tipos sin cambiar código.

## ADDED Requirements

### Requirement: Planes de criterios del tipo
Cada tipo SHALL tener una lista ordenada de planes de criterios. Cada plan SHALL tener un código de hasta 3 caracteres (solo dígitos y letras, como texto con sus ceros), único dentro del tipo, una descripción y el origen de su mayor: fijo (con un mayor de hasta 4), un campo del elemento o el código del subtipo.

#### Scenario: Plan repetido
- **WHEN** un ADMIN agrega el plan 09 a un tipo que ya lo tiene
- **THEN** el servidor responde 409 y no lo guarda

#### Scenario: Plan con ceros
- **WHEN** un ADMIN crea el plan `011`
- **THEN** se guarda y se envía como `"011"`, no como 11

#### Scenario: Plan fijo sin mayor
- **WHEN** un ADMIN guarda un plan fijo sin mayor
- **THEN** el servidor responde 400 indicando que el mayor es obligatorio

### Requirement: Equivalencias
Un plan que toma su mayor de un campo o del código del subtipo SHALL tener una tabla de equivalencias valor → mayor. Cada valor SHALL aparecer una sola vez por plan. El mayor SHALL tener entre 1 y 4 caracteres de Windows-1252, sin espacios. Un valor sin equivalencia no se convierte solo: el plan queda incompleto para ese elemento.

#### Scenario: Equivalencia de voltaje
- **WHEN** un ADMIN agrega al plan 11 la equivalencia 13200 → 13.8
- **THEN** los elementos con voltaje primario 13200 envían el plan 11 con mayor `13.8`

#### Scenario: Valores sin equivalencia
- **WHEN** un ADMIN abre las equivalencias del plan 10 (potencia)
- **THEN** ve los valores de potencia que usan los elementos del tipo y cuáles todavía no tienen equivalencia

### Requirement: Valor directo
Un plan que toma su mayor de un campo del elemento o del código del subtipo SHALL poder marcarse como de valor directo: el valor se envía tal cual como mayor, sin tabla de equivalencias, para valores dinámicos como el voltaje. El valor SHALL cumplir las reglas del mayor (1 a 4 caracteres, sin espacios, Windows-1252); si no, el plan queda incompleto para ese elemento. Un plan fijo no SHALL ser de valor directo, y un plan de valor directo no SHALL tener equivalencias.

#### Scenario: Voltaje secundario directo
- **WHEN** el plan 12 toma el voltaje secundario como valor directo y el elemento tiene 120
- **THEN** el criterio enviado es `{"plan":"12","mayor":"120"}`

#### Scenario: Valor que no cabe
- **WHEN** el plan de valor directo toma un voltaje de 13200
- **THEN** el plan aparece marcado con «El valor 13200 no se puede enviar como mayor: tiene 5 caracteres y el mayor admite 4»

#### Scenario: Pasar a valor directo
- **WHEN** un ADMIN marca como valor directo un plan que tenía equivalencias
- **THEN** sus equivalencias se borran y ya no se pueden agregar

### Requirement: Administración
Solo un ADMIN SHALL poder crear, editar, ordenar y borrar planes y equivalencias, desde el detalle del tipo en el admin. Los demás roles SHALL poder leerlos solo a través de la vista previa del plano Criterios.

#### Scenario: Usuario DESIGN
- **WHEN** un usuario DESIGN intenta crear un plan por la API
- **THEN** el servidor responde 403

#### Scenario: Tarjeta en el detalle del tipo
- **WHEN** un ADMIN abre el Transformador y uno de sus planes de campo no tiene ninguna equivalencia
- **THEN** la tarjeta Criterios de Siesa lista los planes y avisa del plan incompleto
