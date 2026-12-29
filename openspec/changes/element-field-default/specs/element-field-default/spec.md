## ADDED Requirements

### Requirement: Valor por defecto visible en el admin
El editor de campos SHALL mostrar en la lista «Por defecto: X» para cada campo con valor por defecto, usando la etiqueta de la opción en un campo de selección.

#### Scenario: Selección con valor por defecto
- **WHEN** Fases es una selección con valor por defecto «1» y la opción «1 · Monofásico»
- **THEN** la lista muestra «Por defecto: 1 · Monofásico»

### Requirement: Campo precargado en el cliente
Al crear un elemento, el formulario SHALL cargar el valor por defecto de cada campo y mostrar «Valor por defecto» bajo el campo mientras no se cambie. El valor SHALL guardarse con el tipo del campo.

#### Scenario: Elemento nuevo
- **WHEN** se agrega un elemento de un subtipo cuyo conjunto tiene Fases = 1
- **THEN** Fases muestra «1 · Monofásico» con la marca «Valor por defecto» y la referencia SAP empieza con `1-`

#### Scenario: El usuario cambia el valor
- **WHEN** el usuario cambia un campo precargado
- **THEN** la marca desaparece

### Requirement: Campos completados al editar
Al editar un elemento guardado, el formulario SHALL usar la definición del subtipo del elemento y SHALL agregar, antes de la especificación, los campos del conjunto que el elemento no tiene, con su valor por defecto. Los valores guardados SHALL conservarse.

#### Scenario: Campo agregado después
- **WHEN** se edita un elemento guardado sin Fases y el conjunto ya tiene Fases = 1
- **THEN** el formulario muestra Fases con «1 · Monofásico» y los demás campos con sus valores guardados
