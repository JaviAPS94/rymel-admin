## ADDED Requirements

### Requirement: Campo de selección
Un campo del elemento SHALL poder ser de tipo selección, con un tipo de valor (número o texto) y de 1 a 50 opciones, cada una con etiqueta y valor. El servidor y el admin SHALL rechazar opciones sin etiqueta o sin valor, etiquetas o valores repetidos, valores que no sean número cuando el tipo del valor es número, validaciones en una selección y un valor por defecto que no sea una opción.

#### Scenario: Fases como selección
- **WHEN** se guarda Fases con tipo selección, tipo de valor número y las opciones «1 · Monofásico» (1) y «3 · Trifásico» (3)
- **THEN** el conjunto se guarda, y la lista de campos entrega Fases con tipo `number` y sus dos opciones

#### Scenario: Opción repetida
- **WHEN** una selección tiene dos opciones con el valor 1
- **THEN** no se guarda, y el problema señala el valor de la segunda opción

### Requirement: El elemento guarda el valor con su tipo
El formulario del elemento SHALL mostrar una selección como desplegable con las etiquetas, y SHALL guardar el valor elegido con el tipo de valor del campo.

#### Scenario: Elegir Fases
- **WHEN** se elige «3 · Trifásico» y se inserta el elemento
- **THEN** el elemento guarda `{ key: "phases", type: "number", value: "3" }`, igual que antes de la selección

#### Scenario: Editar un elemento existente
- **WHEN** se edita un elemento guardado con Fases 1
- **THEN** el desplegable muestra «1 · Monofásico»

### Requirement: Migración de Fases
La migración SHALL convertir a selección el campo `phases` que sea número con valores permitidos [1, 3], sin cambiar los elementos.

#### Scenario: Conjuntos del Transformador
- **WHEN** corre la migración
- **THEN** «Transformador» y «Transformador (copia)» tienen Fases como selección numérica con dos opciones y siguen cumpliendo las reglas
