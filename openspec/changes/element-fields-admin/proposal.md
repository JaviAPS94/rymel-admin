## Why

Los campos que el cliente pide al crear un elemento en una norma (fases, potencia, voltajes, conexión…) salen de `field.base`, un JSON con la definición de cada campo: etiqueta, tipo, valor por defecto, si entra en la referencia SAP, ayuda y validaciones. El subtipo apunta a uno de esos conjuntos (`sub_type.field_id`). Hoy el conjunto solo se puede leer: en el admin se elige uno ya existente para el subtipo, pero no se puede crear, corregir ni quitar un campo sin escribir SQL a mano.

Medido en la base `project` el 2026-12-26:

- La relación es **por subtipo**, no por tipo: `sub_type.field_id → field.id`. La tabla `type` no tiene campos.
- **2** conjuntos en `field` (ids 2 y 3), con el JSON **idéntico**. Los **28** subtipos activos usan el 2; el 3 no lo usa nadie. La tabla no tiene nombre: el admin los distingue por id y claves.
- El conjunto 2 tiene 5 campos: `phases` (número, grupo `[1, 3]`), `power` (número positivo, 1 decimal), `primaryVoltage` (número positivo entero), `secondaryVoltage` (texto) y `connection` (texto). Todos con `sapReference: true`.
- La ayuda de `primaryVoltage` dice «Potencia del transformador en KVA». Es un error de captura que la pantalla nueva deja corregir.
- Las claves ya tienen consumidores: los segmentos `ELEMENT_FIELD` de los formatos de referencia SAP y descripción usan `phases`, `power`, `primaryVoltage`, `secondaryVoltage` y `connection`, y las celdas de plantilla pueden declarar un `elementKey`.
- Los **36** elementos guardan una copia de sus valores en `element.values`. Cambiar el conjunto no los toca.

## What Changes

**project-back**

- Migración: `field.name` (`nvarchar(100)`), que se rellena con `Transformador` en el 2 y `Transformador (copia)` en el 3. Pasa a NOT NULL, con índice único entre los conjuntos activos.
- CRUD de administración de conjuntos de campos (solo `ADMIN`): ver uno con sus campos en orden, crear, editar, duplicar y borrar (lógico). La lista `GET /field/admin` suma el nombre.
- **Estructura validada en el servidor**: cada campo con `key`, `label`, `type` (`number` o `string`), `value` por defecto, `sapReference`, `descriptionInfo` y `validations`. Las validaciones son las que el cliente ya aplica hoy: para número `positives`, `negatives`, `integer`, `decimalsNumber`, `range {min, max}` y `group`; para texto `minLength`, `maxLength`, `pattern` y `group`. Se rechazan las combinaciones imposibles y un valor por defecto que no cumpla sus propias validaciones.
- **Protección de las claves en uso**: no se puede quitar una clave que use el formato de referencia SAP o de descripción activo del tipo de algún subtipo del conjunto (409, con el formato que la usa). Si la usa una plantilla, se guarda y se devuelve una advertencia.
- Un conjunto que usa algún subtipo activo no se puede borrar (409).
- El JSON guardado conserva la forma actual: `GET /sub-type/:typeId/type` y lo que lee `project-front` no cambian.

**project-admin**

- Pantalla nueva «Campos del elemento» (`/fields`, solo `ADMIN`): lista de conjuntos con nombre, claves y subtipos que lo usan, y un editor de campos en orden con un formulario de validaciones según el tipo, sin escribir JSON.
- En el modal del subtipo, el selector de campo muestra el nombre del conjunto y enlaza a su editor.

**project-front**: no cambia en este change. Que el formulario de la norma aproveche lo nuevo (y la corrección de `pattern`) es la tarea «Cargar campos y accesorios sugeridos al elegir tipo y subtipo en la norma».

## Capabilities

### New Capabilities
- `element-field-catalog`: contrato del back para los conjuntos de campos: estructura y validaciones de cada campo, nombre único, protección de las claves en uso y borrado lógico.
- `element-field-admin`: pantalla del admin para administrar los conjuntos de campos y sus validaciones.

### Modified Capabilities
- `admin-navigation`: «Catálogos» suma «Campos del elemento», visible solo para `ADMIN`.

## Impact

- **Repos**: `project-back` (migración, entidad, servicio, controlador, DTOs) y `project-admin` (página, servicio, editor, navegación, ruta, modal del subtipo).
- **Base**: una migración sobre `field`. Antes de correrla se saca respaldo con `respaldo-bdd`.
- **Orden de despliegue**: primero `project-back`, después `project-admin`.
- **Fuera de alcance**: accesorios sugeridos por subtipo, el cambio del formulario de normas en `project-front`, reescribir `element.values` de elementos existentes y la reorganización del menú por secciones (tareas aparte).
