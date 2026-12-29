## Decisiones

**D1. La unidad de inventario del tipo se sigue enviando si existe.** La guía dice que, si se envía, la API respeta el valor. Así el admin conserva el control: un tipo con otra unidad, por ejemplo KIT, la manda. Un tipo sin unidad ya no bloquea, porque la API pone UND.

**D2. Lo que pone la API se muestra, pero no se envía.** La vista previa conserva la fila con el valor que pondrá la API (UND o CV) y el origen «Lo pone la API». Así quien matricula ve el dato completo, y el cuerpo enviado tiene solo lo necesario. En el General la fila lleva `origin: 'API'` y `generalPayload` la omite. En Parámetros y Descripciones técnicas la fila existe, pero el cuerpo no la incluye.

**D3. Sin cambios en la interpretación de respuestas.** Los textos reales de la v1.1, probados el 2026-12-28, coinciden con lo que ya se interpretaba. Se agregan como pruebas para detectar si la API cambia la redacción.
