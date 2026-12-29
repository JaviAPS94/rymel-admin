## Decisions

### D1. En el tipo, como los demás códigos de Siesa
Son valores que valen para todos los productos de un tipo, igual que el tipo de inventario o la configuración serial. Se guardan como columnas de `type` y usan el mismo DTO, las mismas reglas (`SIESA_CODES`) y el mismo formulario. No hace falta una tabla aparte.

### D2. Opcional vacío = no se envía
Mantiene el comportamiento de la v1.1: si el tipo no tiene el valor, el campo no va en el cuerpo y la vista previa muestra lo que pondrá la API. Para la unidad de orden, eso es la unidad de inventario del tipo, o UND. Así, sin configurar nada, se envía lo mismo que hoy.

### D3. La bodega es obligatoria
Parámetros la exige (guía 6.2). Al pasar del código al tipo, la migración la pone en `RCAL` donde ya había códigos de Siesa, para no bloquear al Transformador. Un tipo nuevo debe configurarla antes de matricular Parámetros.

## Decisión: una página por tarjeta (ajuste tras la revisión)

Las tres tarjetas de la pestaña Siesa se comportan igual: un resumen y «Configurar», que lleva a su página con «volver» a la pestaña, aviso al salir con cambios y una barra para guardar o descartar.

- **Valores fijos** (`/types/:id/siesa-fixed-values`): planos General y Parámetros. Reemplaza al modal.
- **Criterios** (`/types/:id/siesa-criteria`): sin cambios.
- **Descripciones técnicas** (`/types/:id/siesa-technical-fields`): ahora también edita el código de descripción, que sigue guardado en el tipo (`siesaDescriptionCode`). Al guardar, primero el código y después los campos.

Los títulos no repiten «Siesa», porque ya están dentro de su pestaña.

