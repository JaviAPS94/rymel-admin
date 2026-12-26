## Context

Camino de los campos de un elemento, medido el 2026-12-26 en la base `project`:

```
type ─< sub_type ──> field (base: JSON)          element.values (copia al crear)
             │                                          ▲
             └─ GET /sub-type/:typeId/type ─> project-front NormForm/ElementForm
```

- `field`: columnas `id, base nvarchar(max), created_at, updated_at, deleted_at`. Sin nombre. Filas 2 y 3, con el mismo JSON. Los 28 subtipos activos tienen `field_id = 2`.
- `field.base` es un objeto `{ clave: definición }` y el orden de las claves es el orden en que el cliente muestra los inputs. La definición tiene `label`, `type`, `value?`, `sapReference?`, `descriptionInfo?` y `validations?`.
- `project-front` (`ElementForm.tsx`) recorre `Object.entries(base)`, agrega por su cuenta el campo `specification` y valida con `validateNumberField` / `validateStringField` (`commons/functions.ts`). Esas dos funciones fijan el vocabulario de validaciones que ya existe.
- Consumidores de las claves en el back:
  - `element-format` (referencia SAP y descripción): los segmentos `ELEMENT_FIELD` usan `fieldKey`. `ElementFormatService.assertFieldCompatible(typeId, field)` ya rechaza un campo al que le falte una clave del formato activo; lo usa el subtipo al crear o cambiar de campo.
  - `FieldService.findAll` / `findByDesignSubType`: ofrecen las claves como `elementKey` a quien escribe plantillas. Hoy **ninguna** hoja publicada ni borrador usa `elementKey`.
- Regla vigente (change `type-subtype-admin`): un subtipo con elementos no puede cambiar de `field_id`. Editar el conjunto en sí no estaba previsto, porque no había cómo hacerlo.
- Precedente de CRUD con borrado lógico, conteo de uso y 409: `semi-finished` y `type-subtype-admin`.

## Goals / Non-Goals

**Goals:**
- Que el administrador defina qué campos lleva cada subtipo, con su tipo y sus validaciones, sin SQL.
- Que el servidor garantice una estructura que el cliente sepa leer, sin cambiar la forma de `field.base`.
- Que ningún cambio rompa los formatos de referencia SAP y descripción activos.
- Que `project-front` no necesite cambios para seguir funcionando.

**Non-Goals:**
- Asociar campos al tipo. La relación sigue siendo por subtipo.
- Reescribir `element.values` de elementos existentes cuando cambia el conjunto.
- Tipos de campo nuevos en el cliente (lista desplegable, objeto…). Se admiten solo `number` y `string`, que son los que el cliente valida.
- Versionar los conjuntos. Un cambio afecta solo a los elementos que se creen después.
- Accesorios sugeridos y el cambio del formulario de normas (tareas aparte).

## Decisions

### D1. Se mantiene `field.base` como JSON, con su forma actual

Cada campo sigue siendo una entrada `{ clave: definición }` dentro de `base`. La API de administración recibe y devuelve los campos como **arreglo ordenado** (`fields: [{ key, label, … }]`) y el servicio lo convierte al objeto en ese orden.

- *Por qué arreglo en la API*: el orden importa (es el orden de los inputs), y un arreglo lo hace explícito en el DTO y en la pantalla. En el JSON guardado el orden se conserva por el orden de inserción de las claves.
- *Descartado: tabla `field_definition` con una fila por campo.* Sería más ordenado, pero obliga a cambiar `GET /sub-type/:typeId/type`, `element-format` y `project-front` de una sola vez, sin ganancia para el usuario.

### D2. `field.name`, único entre los activos

Migración: columna `name nvarchar(100) NULL`. Se rellena `Transformador` en el 2 y `Transformador (copia)` en el 3, y pasa a NOT NULL. Lleva índice único filtrado `WHERE deleted_at IS NULL`: a diferencia de los códigos de subtipo, el nombre de un conjunto no queda escrito en ningún otro lado, así que borrar uno libera su nombre. El servicio compara sin distinguir mayúsculas ni tildes para dar el mensaje antes que el índice; los errores 2601/2627 se traducen a 409.

El conjunto 3 no se borra en la migración. Es un dato de negocio y el administrador lo borra desde la pantalla.

### D3. Estructura y validaciones de un campo

| Atributo | Regla |
|---|---|
| `key` | `^[a-z][a-zA-Z0-9]{0,49}$`, única en el conjunto. `specification` está reservada (la agrega el cliente). |
| `label` | 1–100 caracteres, tras recortar espacios. |
| `type` | `number` o `string`. |
| `value` | Opcional. Del tipo del campo y cumpliendo sus validaciones. |
| `sapReference` | Booleano, `false` si falta. |
| `descriptionInfo` | Opcional, hasta 255 caracteres. |
| `validations` | Según el tipo (abajo). Se rechaza cualquier atributo que no sea del tipo. |

Validaciones de **número**: `positives`, `negatives`, `integer` (booleanos), `decimalsNumber` (entero 0–10), `range { min, max }` y `group` (arreglo de números, sin repetir, 1–50). No se aceptan `positives` y `negatives` juntos, `integer` con `decimalsNumber > 0`, `min > max`, ni un `group` con valores fuera de `range` o del signo pedido.

Validaciones de **texto**: `minLength`, `maxLength` (enteros 0–255), `pattern` (texto que compile con `new RegExp`, hasta 200 caracteres) y `group` (arreglo de textos, sin repetir, 1–50). No se acepta `minLength > maxLength`.

Las validaciones que quedan vacías no se guardan (`validations` se omite). Se guarda el mismo vocabulario que lee `commons/functions.ts`. El cliente recibe `pattern` como texto; convertirlo a expresión regular es parte de la tarea del formulario de normas.

La validación vive en una función pura (`element-field.rules.ts`) que devuelve los problemas por campo (`fields[2].validations.range`). El DTO solo comprueba la forma; las reglas cruzadas las aplica esa función y el servicio responde 400 con la lista.

### D4. Claves en uso

Al editar un conjunto se calcula qué claves desaparecen (las que estaban antes y no están ahora; cambiar la clave de un campo cuenta como quitar una y agregar otra):

- Si alguna la usa un segmento `ELEMENT_FIELD` del formato **activo** de referencia SAP o descripción del tipo de algún subtipo activo del conjunto → **409**, con la clave y el formato. Se reutiliza `assertFieldCompatible` con el conjunto nuevo y cada tipo afectado.
- Si la usa una celda de plantilla (`sheet.cells` de plantillas activas o `template_draft.document`) → se guarda y la respuesta trae `warnings` con las plantillas afectadas. Hoy no hay ninguna, y la celda solo queda sin dato.
- Los elementos existentes no se tocan: su copia en `element.values` sigue igual. Por eso editar se permite aunque el conjunto lo usen subtipos con elementos. La regla de `type-subtype-admin` sigue impidiendo cambiar el **subtipo** de conjunto.

### D5. Endpoints (solo `ADMIN`)

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/field/admin` | Ya existe. Suma `name`; sigue con `keys` y `subTypeCount`. |
| `GET` | `/field/:id` | Conjunto con `name`, `fields` en orden y los subtipos que lo usan (id, nombre, tipo). 404 si no existe o está borrado. |
| `POST` | `/field` | Crea `{ name, fields }`. Se permite crearlo sin campos. |
| `PATCH` | `/field/:id` | Reemplaza `name` y/o `fields`. Devuelve el conjunto y `warnings`. |
| `POST` | `/field/:id/duplicate` | Copia con nombre `«<nombre> (copia)»`, numerado si ya existe. |
| `DELETE` | `/field/:id` | Borrado lógico. 409 si lo usa algún subtipo activo (con el conteo). |

`GET /field/admin` se declara antes de `GET /field/:id`. `GET /field` y `GET /field/by-design-subtype/:id` no cambian, salvo que dejan fuera los conjuntos borrados (ya lo hacen).

Al **crear o editar un subtipo**, el modal ya elige `fieldId`. El selector ahora muestra el nombre. Un conjunto borrado no se puede asignar (el back ya valida que exista; se le suma que esté activo).

### D6. Pantalla del admin

- `/fields`, en «Catálogos», solo `ADMIN`: tabla de conjuntos (nombre, claves, subtipos que lo usan) con crear, duplicar y borrar. El borrar va deshabilitado, con explicación, si lo usa algún subtipo.
- `/fields/:id`: nombre editable y la lista de campos en orden, con subir y bajar, agregar, editar en un panel y quitar. Para cada campo, el formulario de validaciones cambia según el tipo (casillas, números, lista de valores permitidos como etiquetas, patrón con prueba en vivo). Muestra los errores del servidor junto al campo correspondiente (`fields[2].…`).
- Guardar envía el conjunto completo. Si vuelven `warnings`, se muestran. Si vuelve 409 por una clave en uso, se señala el campo quitado.
- Vista previa a la derecha: los inputs como los verá el cliente, con sus validaciones activas, para probar valores.
- En `SubTypeFormModal`, el selector de campo muestra `«nombre · N claves · M subtipos»` y tiene un enlace «Editar campos» que abre `/fields/:id`.

## Risks / Trade-offs

- **Un conjunto compartido por 28 subtipos**: editarlo cambia el formulario de todos. → La pantalla muestra qué subtipos lo usan antes de guardar. Para una variante, se duplica y se asigna la copia a los subtipos que la necesiten (solo los que no tienen elementos, por la regla vigente).
- **Cambiar validaciones no revalida lo ya guardado**: un elemento viejo puede no cumplir la regla nueva. → Aceptado. La validación aplica al crear o editar el elemento en el cliente, como hoy.
- **Atributos desconocidos en el JSON actual**: si el 2 tuviera algo fuera de D3, el primer guardado lo borraría. → El script de precondición (tarea 1.2) valida el JSON actual con las reglas nuevas antes de migrar. Medido: los 5 campos cumplen.

## Migration Plan

1. Respaldo con `respaldo-bdd`.
2. Script de precondición: los conjuntos activos parsean y cumplen D3. No hay nombres que chocar porque la columna es nueva.
3. Migración `field-name`: agregar columna, rellenar, NOT NULL, índice `UQ_field_name_active` filtrado. `down`: quitar índice y columna.
4. Desplegar `project-back` y después `project-admin`.

## Open Questions

- ¿El conjunto 3 se borra? Propuesta: sí, desde la pantalla, una vez desplegada.
- ¿Hace falta un tipo «lista desplegable» en el cliente? Hoy el `group` se valida, pero el cliente lo muestra como texto libre. Se resuelve en la tarea del formulario de normas.
