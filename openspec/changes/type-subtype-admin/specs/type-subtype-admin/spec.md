## ADDED Requirements

### Requirement: Pantallas de tipos y de cada tipo con sus subtipos
El admin SHALL seguir la jerarquía tipo → subtipo en dos pantallas, solo para `ADMIN`, ambas usables con muchos tipos y subtipos.

- `/types` SHALL listar los tipos (nombre, código, subtipos activos), con búsqueda por nombre o código y paginación de 10 en 10. Al pulsar un tipo SHALL abrirse su detalle.
- `/types/:id` SHALL mostrar el tipo (nombre, código, subtipos activos, editar y borrar) y la tabla de sus subtipos (código, nombre, tipo de diseño, elementos que lo usan), con búsqueda por nombre o código y paginación de 10 en 10, indicando el total. SHALL tener «← Tipos y subtipos» para volver. Un id que no existe SHALL mostrar un error.
- Cambiar una búsqueda o un filtro SHALL volver a la página 1.

#### Scenario: Entrar
- **WHEN** un `ADMIN` abre `/types`
- **THEN** ve `Transformador` (`TRAFO`, 28 subtipos), y al pulsarlo entra a `/types/1002`

#### Scenario: Subtipos del tipo
- **WHEN** abre `/types/1002`
- **THEN** ve la primera página de los subtipos activos de `Transformador`, cada uno con su número de elementos, y el total de 28

#### Scenario: Buscar subtipos
- **WHEN** escribe `pedestal` en la búsqueda del detalle
- **THEN** la tabla muestra solo los 8 subtipos «Pedestal…», desde la página 1

#### Scenario: Muchos subtipos
- **WHEN** un tipo tiene 23 subtipos
- **THEN** su tabla muestra 10 por página, en 3 páginas, e indica el total de 23

### Requirement: Código sugerido automáticamente y editable
Al crear un tipo o un subtipo, el modal SHALL sugerir el código a partir del nombre mientras el usuario escribe. Para un subtipo, la sugerencia SHALL aprender de los subtipos del mismo tipo: reutiliza el código del hermano cuyo nombre es el prefijo más largo del nombre nuevo, y para las palabras restantes usa la abreviatura que esas palabras ya tienen en otros hermanos. Si no hay una aprendida, usa las iniciales, deja enteras las siglas en mayúsculas (`TC`, `H`) y omite las palabras de enlace (`con`, `de`, `clase`). Sin hermanos que sirvan, una sola palabra da sus dos primeras letras. Si la sugerencia ya está tomada, SHALL agregarle el menor dígito que la haga única. El usuario SHALL poder sobrescribir el código. Desde que lo edita a mano, la sugerencia MUST NOT volver a pisarlo, salvo que pulse «Volver a sugerir».

#### Scenario: Subtipo con hermano prefijo y abreviatura conocida
- **WHEN** en `Transformador` se escribe el nombre `Pedestal Radial Antifraude`
- **THEN** el código sugerido es `PRAF` (`PR` de «Pedestal Radial» y `AF` de «Antifraude», como en `CVAF`/`AUAF`)

#### Scenario: Sugerencia sobre los datos reales
- **WHEN** se calcula la sugerencia de cada uno de los 28 subtipos existentes usando los otros 27 como hermanos
- **THEN** coincide con el código guardado en al menos 22, y para `Pedestal Radial Frente Muerto` sugiere `PRFM`

#### Scenario: Sugerencia ya tomada
- **WHEN** la sugerencia calculada es un código que ya existe, incluido uno borrado
- **THEN** se ofrece el mismo con el menor dígito libre al final (p. ej. `PRAF2`)

#### Scenario: El usuario edita el código
- **WHEN** el usuario cambia a mano el código sugerido y después sigue editando el nombre
- **THEN** el código conserva lo que escribió el usuario

#### Scenario: Tipo nuevo
- **WHEN** se crea un tipo llamado `Reactor`
- **THEN** el código sugerido es `RE`

### Requirement: Validación del código antes de guardar
El modal SHALL convertir el código a mayúsculas al escribirlo. SHALL avisar antes de enviar si el formato no es válido (`^[A-Z0-9]{1,10}$`) o si el código ya existe en otro tipo o subtipo, incluidos los borrados, y en ese caso nombra al dueño. Si el back responde 409, el modal SHALL mostrar su mensaje junto al campo y conservar lo escrito.

#### Scenario: Código repetido
- **WHEN** el usuario escribe `CV` en un subtipo nuevo
- **THEN** el modal indica que `CV` es de «Convencional» y no permite guardar

### Requirement: Código bloqueado visible
En un subtipo con elementos, el modal de edición SHALL mostrar el código y el campo como solo lectura, con el motivo: «N elementos ya llevan este código en su referencia SAP». La tabla SHALL marcar esos códigos con un indicador de bloqueo.

#### Scenario: Editar un subtipo en uso
- **WHEN** se edita `Convencional` (14 elementos)
- **THEN** se puede cambiar el nombre y el tipo de diseño, y el código `CV` aparece de solo lectura con «14 elementos ya llevan este código en su referencia SAP»

### Requirement: Datos obligatorios del subtipo
El modal de subtipo SHALL pedir nombre, código, campo y tipo de diseño. El subtipo se crea siempre en el tipo de la pantalla de detalle, y su tipo no cambia. El selector de tipo de diseño SHALL cargarse de `GET /design/types`. El de campo SHALL cargarse de `GET /field/admin`, y cada opción SHALL mostrar su id, sus claves y cuántos subtipos lo usan, porque la tabla `field` no tiene nombre. En un subtipo nuevo, el campo SHALL venir preseleccionado con el que más usan los subtipos del tipo, y el tipo de diseño con el del hermano prefijo, si lo hay.

#### Scenario: Subtipo nuevo con hermano prefijo
- **WHEN** se escribe el nombre `Pedestal Radial Antifraude`
- **THEN** el tipo de diseño queda preseleccionado en «Pedestales», como «Pedestal Radial», y el campo en el que usan los subtipos de `Transformador`

### Requirement: Borrar y restaurar desde el admin
Borrar un tipo o un subtipo SHALL pedir confirmación. Al borrar un subtipo con elementos, la confirmación SHALL decir que esos elementos lo conservan y que el código queda reservado. El botón de borrar un tipo con subtipos activos SHALL estar deshabilitado y explicar por qué. Cada pantalla SHALL tener su casilla «Mostrar borrados», que lista las filas borradas atenuadas y con la acción «Restaurar».

#### Scenario: Borrar un subtipo con elementos
- **WHEN** se borra `Convencional con TC`
- **THEN** la confirmación dice que 8 elementos lo siguen usando y que `CVTC` no podrá reutilizarse, y al aceptar desaparece de la lista de activos

#### Scenario: Restaurar
- **WHEN** con «Mostrar borrados» activo se pulsa «Restaurar» en un subtipo borrado
- **THEN** vuelve a la lista de activos con su código original
