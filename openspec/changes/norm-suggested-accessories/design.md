## Decisiones

**D1. Solo en un elemento nuevo.** La consulta va con `skip` cuando se edita un elemento y con `refetchOnMountOrArgChange`, para tomar siempre lo último que guardó el administrador. Los sugeridos se suman una vez, después de armar los campos del subtipo. Si los campos se rearman, se vuelven a sumar.

**D2. Forma de la norma.** El servidor ya devuelve cada sugerido como lo guarda la norma (`id`, `reference`, `description`, `unitOfMeasurement`, costos, `value`, `semiFinished`), así que se copian tal cual al campo `accesories`, sin repetir los que ya estén.

**D3. Identidad de una fila.** Una fila es el ítem del ERP más el semielaborado. Quitar y cambiar la cantidad usan esa identidad, porque el mismo ítem puede estar sugerido en dos semielaborados.

**D4. Fallos.** Si la consulta falla, se muestra un aviso y el formulario sigue igual, sin sugeridos. Sin sugeridos no se muestra ningún aviso.

**D5. `pattern`.** `toPattern` compila el texto. Si recibe una expresión regular, la usa tal cual. Si el patrón está vacío o es inválido, devuelve `null` y no se valida con él.
