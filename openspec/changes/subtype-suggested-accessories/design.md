## Context

- Accesorio en la norma: `element.values[key = "accesories"].value`, una lista de `{ id, reference, description, unitOfMeasurement, averageCost, lastCost, value, semiFinished: { id, name, code } }`. `id` es el `item_id` del ERP y `value` es la cantidad. Lo arman `accessoryAssignment.ts` (cliente) y lo lee `buildBomSummary` para la lista de materiales.
- Búsqueda en el ERP: `POST /accesory/by-name { name, inventaryType }` → `getItems { palabraClave, tipoInventario }`. El cliente usa `INV1405`. Solo busca por descripción; la referencia no sirve como palabra clave.
- `semi_finished`: 5 activos, con borrado lógico (change `semi-finished-catalog`).
- Los campos del elemento van por subtipo (change `element-fields-admin`). Los accesorios siguen el mismo criterio.

## Goals / Non-Goals

**Goals:**
- Que el administrador defina, por subtipo, los accesorios que se usan normalmente, con cantidad y semielaborado.
- Que el cliente pueda leerlos con la misma forma que ya guarda la norma, para precargarlos sin transformar nada.
- Que sea rápido llenarlos para muchos subtipos parecidos (copiar de otro subtipo).

**Non-Goals:**
- Precargarlos en el cliente (otra tarea).
- Refrescar los costos desde el ERP. Se guardan como vinieron. Refrescarlos al precargar es parte de la tarea del cliente: el ERP permite buscar por descripción y elegir el mismo `item_id`.
- Sugerencias por tipo. Si hace falta, se copia entre subtipos.
- Historial de cambios de las sugerencias.

## Decisions

### D1. Tabla `sub_type_accessory`, con borrado físico

| Columna | Tipo | Nota |
|---|---|---|
| `id` | int identity | |
| `sub_type_id` | int NOT NULL | FK a `sub_type` |
| `item_id` | int NOT NULL | `id` del ERP |
| `reference` | nvarchar(50) NOT NULL | |
| `description` | nvarchar(255) NOT NULL | |
| `unit_of_measurement` | nvarchar(20) NULL | |
| `average_cost` / `last_cost` | decimal(18,4) NULL | Como vinieron del ERP al agregarlo |
| `quantity` | decimal(18,4) NOT NULL | > 0, hasta 4 decimales |
| `semi_finished_id` | int NOT NULL | FK a `semi_finished` |
| `sort_order` | int NOT NULL | Orden en que el cliente los ve |
| `created_at` / `updated_at` | datetime2 | |

Índice único `(sub_type_id, item_id, semi_finished_id)`: el mismo ítem puede ir en dos semielaborados, pero no dos veces en el mismo.

Borrado físico: una sugerencia no queda escrita en ningún otro lado (la norma copia el accesorio), así que no hay nada que proteger.

- *Descartado: guardar solo `item_id` y leer el resto del ERP.* El ERP no busca por id ni por referencia, y la lista de materiales necesita la descripción y la unidad aunque el ERP no responda.
- *Descartado: un JSON en `sub_type`.* No se podría validar el semielaborado con una llave ni consultar qué subtipos usan un ítem.

### D2. Reemplazo de la lista completa

`PUT /sub-type/:id/accessories` recibe la lista en orden y reemplaza la anterior dentro de una transacción. Es lo que hace la pantalla (editar varias filas y guardar una vez) y evita endpoints por fila. El orden del arreglo es `sort_order`.

Validaciones (400, con la fila: `accessories[2].quantity`):
- `itemId` entero positivo, `reference` 1–50, `description` 1–255, `unitOfMeasurement` hasta 20, costos ≥ 0 o nulos.
- `quantity` > 0, hasta 4 decimales, hasta 1.000.000.
- `semiFinishedId` de un semielaborado activo.
- Sin repetir `(itemId, semiFinishedId)`. Hasta 100 filas.
- El subtipo debe estar activo (404 si no).

### D3. Lectura con la forma de la norma

`GET /sub-type/:id/accessories` devuelve, en orden:

```json
{ "id": 2634, "reference": "10010005", "description": "ACEITE DIELECTRICO R-TEM FLUIDO",
  "unitOfMeasurement": "GLS", "averageCost": 1.5, "lastCost": 1.6, "value": 2,
  "semiFinished": { "id": 4, "name": "TanquePintado", "code": "TANQUEPINTADO" } }
```

Es exactamente un `Accessory` del cliente: precargar es copiar. Funciona también con un subtipo borrado, para que una norma vieja pueda leerlas. Si un semielaborado se borró después, la fila se devuelve igual, con su semielaborado.

Además, `GET /sub-type/admin` suma `accessoryCount` a cada subtipo.

### D4. Pantalla del admin

- Desde la fila del subtipo en `/types/:id`, el botón «Accesorios sugeridos» abre `/types/:typeId/subtypes/:id/accessories`.
- Arriba, el buscador del ERP: palabra clave, semielaborado en el que se agrega y botón Buscar. Usa `POST /accesory/by-name` con `INV1405`, como el cliente. Los resultados se paginan de 10 en 10 en el navegador (el ERP devuelve todo de una vez) con su referencia, unidad y costo promedio. Cada uno tiene una casilla; se puede seleccionar la página o todos los resultados, y una barra al pie dice cuántos hay seleccionados con «Agregar seleccionados» y «Limpiar». Se agregan con cantidad 1 en el semielaborado elegido. Ajuste pedido el 2026-12-26: antes se agregaba uno por uno y se mostraban todos los resultados juntos.
- Debajo, la tabla de sugeridos: descripción y referencia, cantidad (editable), semielaborado (selector), subir, bajar y quitar.
- «Copiar de otro subtipo»: elige un subtipo del mismo tipo y agrega sus accesorios que no estén ya.
- Guardar envía la lista completa. Los errores 400 van a su fila. Hay aviso de cambios sin guardar.

## Risks / Trade-offs

- **Costos desactualizados**: los costos guardados envejecen. → La tarea del cliente los refresca al precargar, buscando por descripción y eligiendo el mismo `item_id`.
- **Un ítem que desaparece del ERP**: la sugerencia queda con los datos guardados. → Aceptado. El cliente lo ve y lo puede quitar.
- **El ERP no responde**: el buscador del admin falla. → Se muestra el error; la lista guardada se puede editar igual.

## Migration Plan

1. Respaldo con `respaldo-bdd`.
2. Migración `sub-type-accessory`: crea la tabla, las FK y el índice único. `down`: la borra.
3. Desplegar `project-back` y después `project-admin`.
