## ADDED Requirements

### Requirement: Lista de conjuntos de campos
`/fields` SHALL listar, solo para `ADMIN`, los conjuntos activos con su nombre, sus claves y cuántos subtipos lo usan, con crear, duplicar y borrar. Al pulsar un conjunto SHALL abrirse su editor. Borrar SHALL ir deshabilitado, con la explicación, si algún subtipo usa el conjunto, y SHALL pedir confirmación si no.

#### Scenario: Entrar
- **WHEN** un `ADMIN` abre `/fields`
- **THEN** ve `Transformador` (5 claves, 28 subtipos) y `Transformador (copia)` (5 claves, 0 subtipos)

#### Scenario: Borrar en uso
- **WHEN** mira la fila de `Transformador`
- **THEN** el botón de borrar está deshabilitado e indica que lo usan 28 subtipos

### Requirement: Editor de campos
`/fields/:id` SHALL mostrar el nombre editable, los subtipos que usan el conjunto y sus campos en orden, con agregar, editar, quitar, subir y bajar. Cada campo SHALL editarse con un formulario: clave, etiqueta, tipo, valor por defecto, «Va en la referencia SAP», ayuda y validaciones. Las validaciones SHALL cambiar según el tipo (número o texto) y SHALL editarse con controles, sin escribir JSON: casillas para positivo, negativo y entero, números para decimales y rango, una lista de valores permitidos y un patrón con un campo para probarlo. Cambiar el tipo SHALL limpiar las validaciones que ya no aplican, avisando. Guardar SHALL enviar el conjunto completo; los errores 400 SHALL mostrarse en el campo y el atributo que señalan. Si hay cambios sin guardar, salir SHALL pedir confirmación.

#### Scenario: Corregir una ayuda
- **WHEN** edita `primaryVoltage`, cambia la ayuda y guarda
- **THEN** el cambio se guarda y la lista muestra el campo con su ayuda nueva

#### Scenario: Error del servidor en un campo
- **WHEN** el servidor responde 400 en `fields[1].validations.range`
- **THEN** se abre el campo `power` y el error aparece junto al rango

#### Scenario: Cambiar de tipo
- **WHEN** un campo `number` con `range` pasa a `string`
- **THEN** el formulario avisa que se quitará el rango y muestra las validaciones de texto

### Requirement: Claves en uso al guardar
Antes de guardar, el editor SHALL indicar qué claves se quitan respecto a lo guardado. Si el servidor responde 409 porque una clave la usa un formato, SHALL mostrar el mensaje y señalar el campo quitado. Si responde con `warnings`, SHALL mostrarlas después de guardar.

#### Scenario: Quitar una clave de la referencia SAP
- **WHEN** quita `connection` y guarda
- **THEN** ve el mensaje de que la usa la referencia SAP de `TRAFO`, y lo demás queda sin guardar

### Requirement: Vista previa del formulario del cliente
El editor SHALL mostrar los inputs como los verá el cliente al crear un elemento, en el mismo orden, con su etiqueta, ayuda y valor por defecto, y SHALL validar lo que se escriba con las validaciones del campo, con los mismos mensajes que el cliente.

#### Scenario: Probar una validación
- **WHEN** escribe `2` en la vista previa de `phases` (`group: [1, 3]`)
- **THEN** ve «Fases debe ser uno de los siguientes valores 1,3.»

### Requirement: Campo del subtipo
En el modal del subtipo, el selector de campo SHALL mostrar el nombre del conjunto, sus claves y sus subtipos, y SHALL ofrecer un enlace a su editor.

#### Scenario: Elegir el campo de un subtipo nuevo
- **WHEN** abre el modal para crear un subtipo
- **THEN** el selector muestra `Transformador · 5 claves · 28 subtipos` y `Transformador (copia) · 5 claves · 0 subtipos`
