## ADDED Requirements

### Requirement: Precargar los accesorios sugeridos del subtipo
Al agregar un elemento nuevo a una norma, el formulario SHALL precargar los accesorios sugeridos del subtipo elegido, con su cantidad y semielaborado, y SHALL avisar cuántos precargó. El usuario SHALL poder quitarlos, cambiar su cantidad o agregar otros. Al editar un elemento existente, el formulario MUST NOT pedir ni agregar sugeridos.

#### Scenario: Subtipo con sugeridos
- **WHEN** elige Convencional, que tiene 2 sugeridos, y pulsa «Agregar»
- **THEN** el elemento muestra los 2 accesorios y el aviso «Se precargaron 2 accesorios sugeridos de Convencional»

#### Scenario: Subtipo sin sugeridos
- **WHEN** el subtipo no tiene sugeridos
- **THEN** el elemento empieza sin accesorios y sin aviso

#### Scenario: Falla la consulta
- **WHEN** no se pueden leer los sugeridos
- **THEN** se avisa y el elemento se puede llenar y guardar igual

### Requirement: Quitar o cambiar una sola fila
Quitar un accesorio o cambiar su cantidad SHALL afectar solo la fila con ese ítem y ese semielaborado.

#### Scenario: Mismo ítem en dos semielaborados
- **WHEN** quita el aceite de Bobina y el aceite también está en TanquePintado
- **THEN** queda el de TanquePintado

### Requirement: Patrón de un campo de texto
La validación SHALL aceptar el patrón como texto, que es como lo guarda el administrador, o como expresión regular. Si el patrón está vacío o es inválido, MUST NOT validarse con él.
