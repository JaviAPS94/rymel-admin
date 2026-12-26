## ADDED Requirements

### Requirement: Conjuntos de campos con nombre
Cada conjunto de campos (`field`) SHALL tener un nombre de 1 a 100 caracteres, único entre los conjuntos activos (sin distinguir mayúsculas ni tildes). La migración SHALL nombrar `Transformador` al conjunto 2 y `Transformador (copia)` al 3. Un nombre repetido SHALL responder 409 con el conjunto que lo tiene.

#### Scenario: Migración
- **WHEN** se corre la migración sobre la base del 2026-12-26
- **THEN** el conjunto 2 se llama `Transformador`, el 3 `Transformador (copia)`, `base` no cambia en ninguno y los 28 subtipos siguen apuntando al 2

#### Scenario: Nombre repetido
- **WHEN** se crea un conjunto llamado `transformador`
- **THEN** responde 409 indicando que ya lo usa el conjunto 2

#### Scenario: Nombre de un conjunto borrado
- **WHEN** se borra el conjunto 3 y se crea otro llamado `Transformador (copia)`
- **THEN** se crea sin error

### Requirement: Estructura de cada campo
La API de administración SHALL recibir y devolver los campos como un arreglo ordenado, y SHALL guardarlos en `field.base` como el objeto `{ clave: definición }` de siempre, en ese orden. Cada campo SHALL tener `key` (`^[a-z][a-zA-Z0-9]{0,49}$`, única en el conjunto, distinta de `specification`), `label` (1–100), `type` (`number` o `string`) y, opcionalmente, `value`, `sapReference` (por defecto `false`), `descriptionInfo` (hasta 255) y `validations`. Un error SHALL responder 400 con la ruta del atributo (`fields[2].key`).

#### Scenario: Forma guardada compatible
- **WHEN** se guarda el conjunto 2 sin cambios desde la API de administración
- **THEN** `GET /sub-type/:typeId/type` devuelve el mismo `field.base` que antes, con las claves en el mismo orden

#### Scenario: Clave repetida o reservada
- **WHEN** dos campos usan la clave `power`, o un campo usa `specification`
- **THEN** responde 400 señalando el segundo campo, o el de la clave reservada

#### Scenario: Tipo no admitido
- **WHEN** un campo tiene `type: "object"`
- **THEN** responde 400 en `fields[n].type`

### Requirement: Validaciones según el tipo
Un campo `number` SHALL admitir solo `positives`, `negatives`, `integer`, `decimalsNumber` (0–10), `range { min, max }` y `group` (1–50 números sin repetir). Un campo `string` SHALL admitir solo `minLength`, `maxLength` (0–255), `pattern` (hasta 200 caracteres, que compile como expresión regular) y `group` (1–50 textos sin repetir). El servidor MUST rechazar con 400: atributos que no son del tipo, `positives` junto con `negatives`, `integer` con `decimalsNumber > 0`, `min > max`, `minLength > maxLength`, un `group` con valores fuera de `range` o del signo pedido, y un `value` por defecto que no sea del tipo o no cumpla sus validaciones. Las validaciones vacías SHALL omitirse al guardar.

#### Scenario: Datos reales
- **WHEN** se validan los 5 campos del conjunto 2 con estas reglas
- **THEN** no hay ningún problema

#### Scenario: Combinación imposible
- **WHEN** `power` lleva `positives: true` y `negatives: true`
- **THEN** responde 400 en `fields[1].validations`

#### Scenario: Patrón inválido
- **WHEN** `connection` lleva `pattern: "([A-Z"`
- **THEN** responde 400 en `fields[4].validations.pattern`

#### Scenario: Valor por defecto fuera del grupo
- **WHEN** `phases` tiene `group: [1, 3]` y `value: 2`
- **THEN** responde 400 en `fields[0].value`

### Requirement: Claves en uso por los formatos
Al editar un conjunto, el servidor MUST rechazar con 409 que desaparezca una clave usada por un segmento `ELEMENT_FIELD` del formato activo de referencia SAP o de descripción del tipo de algún subtipo activo que use el conjunto. El mensaje SHALL nombrar la clave y el formato. Cambiar la clave de un campo SHALL contar como quitar la anterior.

#### Scenario: Quitar una clave de la referencia SAP
- **WHEN** se quita `connection` del conjunto 2 y el formato de referencia SAP activo de `TRAFO` la usa
- **THEN** responde 409 nombrando `connection` y la referencia SAP de `TRAFO`, y el conjunto no cambia

#### Scenario: Cambiar solo la etiqueta o las validaciones
- **WHEN** se corrige la ayuda de `primaryVoltage` a «Voltaje de entrada medido en voltios»
- **THEN** se guarda, aunque el conjunto lo usen subtipos con elementos

#### Scenario: Agregar un campo
- **WHEN** se agrega `frequency` (número, positivo) al conjunto 2
- **THEN** se guarda y `GET /sub-type/:typeId/type` lo devuelve al final del `field.base` de los 28 subtipos

### Requirement: Claves en uso por plantillas
Si desaparece una clave que alguna celda usa como `elementKey` en una plantilla activa (hoja publicada o borrador), el servidor SHALL guardar igual y SHALL devolver en `warnings` la clave y las plantillas afectadas.

#### Scenario: Clave en una plantilla
- **WHEN** una plantilla publicada tiene una celda con `elementKey: "power"` y se quita `power`
- **THEN** se guarda y la respuesta trae una advertencia con `power` y el nombre de la plantilla

### Requirement: Administración de conjuntos
Solo `ADMIN` SHALL poder usar `GET /field/:id`, `POST /field`, `PATCH /field/:id`, `POST /field/:id/duplicate` y `DELETE /field/:id`. `GET /field/admin` SHALL incluir el nombre. `GET /field/:id` SHALL devolver el nombre, los campos en orden y los subtipos activos que lo usan. Duplicar SHALL crear una copia llamada `«<nombre> (copia)»`, numerada si ese nombre existe. Borrar SHALL ser lógico y MUST responder 409 si algún subtipo activo usa el conjunto. Un conjunto borrado SHALL dar 404 al leerlo o editarlo, MUST NOT aparecer en `GET /field/admin` ni en `GET /field`, y MUST NOT poder asignarse a un subtipo.

#### Scenario: Borrar el conjunto en uso
- **WHEN** se borra el conjunto 2
- **THEN** responde 409 indicando que lo usan 28 subtipos

#### Scenario: Borrar el conjunto sin uso
- **WHEN** se borra el conjunto 3
- **THEN** queda con `deleted_at`, desaparece de `GET /field/admin` y asignarlo a un subtipo responde 400

#### Scenario: Duplicar
- **WHEN** se duplica el conjunto 2 y ya existe `Transformador (copia)`
- **THEN** se crea `Transformador (copia 2)` con los mismos campos y sin subtipos

#### Scenario: Otros roles
- **WHEN** un usuario `DESIGN` o `NORM` llama a `PATCH /field/2`
- **THEN** responde 403
