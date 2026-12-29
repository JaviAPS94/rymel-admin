## Decisions

### D1. El elemento guarda el valor con el tipo de la opción
El campo es `type: "select"` con `valueType` y `options`. El formulario del cliente guarda cada valor como hoy, `{ key, name, type, value }`, con `type = valueType`. Todo lo que hoy convierte un `number` (la hoja de cálculo y la carga de plantillas) o arma la referencia SAP sigue funcionando sin cambios, y los elementos que ya existen siguen siendo válidos.

Se descartó guardar `type: "select"` en el elemento: habría que tocar cada consumidor del tipo.

### D2. Las opciones viven en la definición
El elemento no guarda las opciones ni la etiqueta. Al editar un elemento, el cliente las recupera de la definición del campo. La vista de la norma muestra la etiqueta mientras la norma se arma; un elemento ya guardado muestra el valor.

### D3. Reglas
- De 1 a 50 opciones, con etiqueta (hasta 100) y valor (hasta 50) obligatorios.
- Etiquetas y valores sin repetir.
- Si el tipo del valor es número, cada valor debe ser un número.
- Una selección no lleva validaciones; su valor por defecto, si tiene, debe ser una opción.

### D4. Conversión desde «valores permitidos»
En el admin, pasar un campo a selección convierte sus valores permitidos en opciones (etiqueta = valor) y conserva el tipo anterior como tipo del valor. La migración aplica esa misma conversión a Fases, con etiquetas descriptivas, y solo si el campo sigue igual que antes (número con [1, 3]).
