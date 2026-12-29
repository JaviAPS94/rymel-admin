## Context

Hoy los 28 subtipos de Transformador usan el mismo conjunto de campos y solo Convencional tiene accesorios sugeridos, así que en la práctica la carga trae accesorios. Cuando haya conjuntos distintos, también cambiará los campos.

## Decisions

### D1. Solo cliente
Los endpoints ya existen. No se guarda de dónde salió la estructura: el elemento se guarda con su subtipo y sus valores.

### D2. Qué se conserva
Un valor escrito en una clave que también tiene el otro conjunto se conserva. Uno vacío o igual al valor por defecto toma el del otro conjunto. Los campos que el otro conjunto no tiene se quitan. La especificación no cambia. Los accesorios se reemplazan por los sugeridos (o se quitan si no hay).

### D3. Confirmación
`hasEnteredData` compara con los accesorios precargados (`baselineAccessories`): un formulario recién abierto carga sin preguntar. Si hay datos, el botón pasa a «Reemplazar» con un aviso que dice qué se pierde.

### D4. Referencia SAP y descripción
Siguen siendo del subtipo del elemento. Se recalculan con los campos cargados; si la estructura del tipo necesita una clave que el otro conjunto no trae, se ve como «Falta: …», igual que hoy. El aviso del formulario lo explica.

### D5. Tipo
Arranca en el del elemento y se puede cambiar. El subtipo del elemento no se ofrece.

## Risks / Trade-offs

- [Cargar un conjunto de otro tipo deja huecos en la referencia SAP] → se ven antes de guardar, como cualquier valor faltante.
