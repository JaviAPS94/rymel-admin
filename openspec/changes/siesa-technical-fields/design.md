## Context

El plano Descripciones técnicas (guía v1.1, 6.4 y 9.5) envía la referencia y una lista dinámica de `{campo, valor}`. La API pone `codigoDescripcion` = CV. Los demás datos de Siesa del tipo ya viven en el tipo y los criterios en `siesa_criteria_plan`, también por tipo.

## Decisions

### D1. Por tipo, con copia desde otro tipo
Los campos se configuran en el tipo. Los subtipos de un tipo comparten producto y plano, así que también comparten campos. Lo que varía por subtipo ya sale de los datos: su código o los segmentos de la referencia. Para un tipo nuevo parecido a otro, «Copiar de otro tipo» agrega los campos que faltan (por nombre en Siesa) y guarda. Si alguno usa un campo del elemento que este tipo no tiene, la copia queda sin guardar y con la fila marcada, para corregirla.

### D2. Origen del dato
- `SAP_SEGMENT`: el segmento de la referencia SAP con ese campo. Si el elemento no tiene segmentos, se usa el valor del elemento.
- `ELEMENT_FIELD`: el valor del campo del elemento.
- `SUBTYPE_CODE` y `NORM`: el segmento con ese rol si existe; si no, el código del subtipo o el nombre de la norma.
- `COUNTRY`: el nombre del país de la norma, en mayúsculas.
- `FIXED`: el valor guardado, con el origen «Valor fijo del tipo».

`fieldKey` solo aplica a `SAP_SEGMENT` y `ELEMENT_FIELD`, y `fixedValue` solo a `FIXED`. El servidor borra el dato que no corresponde al origen, y un `CHECK` en la base lo garantiza.

### D3. Reemplazo completo
`PUT` recibe la lista entera, la valida y la guarda en una transacción (borrar e insertar), igual que los accesorios sugeridos. Si hay errores, responde 400 con `problems` (rutas `fields[i].x`) y no cambia nada. Así el orden no necesita endpoints aparte y el admin puede mostrar cada error en su fila.

### D4. Validación
- El nombre es obligatorio (hasta 100) y el nombre en Siesa también (hasta 50, Windows-1252).
- El nombre en Siesa no se repite (sin distinguir mayúsculas), porque la guía pide cada campo una sola vez.
- El valor fijo tiene hasta 60 caracteres.
- El campo del elemento debe existir en algún subtipo del tipo.
- Hay como máximo 100 campos.
- El admin avisa de los obligatorios de la guía que faltan, pero no lo impide: la lista es dinámica y la exigencia depende de Siesa.

## Risks

- Cambiar el nombre en Siesa de un campo afecta las matrículas siguientes, no las ya enviadas.
- Un tipo sin configurar queda bloqueado para las descripciones técnicas hasta que alguien lo configure.
