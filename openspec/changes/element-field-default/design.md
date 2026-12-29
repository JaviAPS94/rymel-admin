## Context

`FieldDefinition.value` es el valor por defecto. El servidor ya lo valida (validaciones del número, opción de la selección). El cliente arma el formulario de un elemento nuevo desde la definición; uno guardado, desde sus valores, que no traen opciones ni valor por defecto.

## Decisions

### D1. El valor por defecto no se guarda en el elemento
`defaultValue` vive solo en pantalla, como `options`. El serializador sigue enviando `key`, `name`, `type` y `value`. Así un cambio del valor por defecto en el admin no altera elementos guardados.

### D2. Marca «Valor por defecto» mientras no se cambie
`isDefault` compara como texto (`25` y `"25"` son iguales). Si hay un error de validación, se muestra el error en su lugar.

### D3. Al editar, la definición es la del subtipo del elemento
`useGetSubTypeByIdQuery(element.subType)`, no `baseFieldsValue`, que es la del último subtipo elegido para agregar. `withDefinition` completa opciones y valor por defecto, y agrega los campos faltantes antes de `specification`, en el orden del conjunto.

**Alternativa descartada:** no agregar campos faltantes. El usuario pidió agregarlos.

### D4. Fases = 1 por la API del admin
Se hizo con `PATCH /field/2`, que valida, tras un respaldo. No hace falta migración: es configuración, no estructura.

## Risks / Trade-offs

- [Un elemento editado gana un campo y cambia su referencia SAP] → es el comportamiento esperado cuando cambian los valores; el aviso de la referencia lo muestra antes de guardar.
