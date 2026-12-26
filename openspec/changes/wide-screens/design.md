## Decisiones

**D1. Una variable CSS.** `--rm-page-max` se define en `:root`, con media queries, y la usan `.rm-page` y las clases `max-w-[var(--rm-page-max,1280px)]` de la barra y la cabecera. Los tres quedan siempre alineados, y una app puede ajustar el valor redefiniendo la variable. El respaldo de 1280 px cubre a quien no cargue el CSS de la librería.

**D2. Nada cambia por debajo de 1536 px.** Las capturas de 1280 y 1440 px del cliente son idénticas píxel a píxel antes y después. En el admin solo cambia la franja de la barra, porque las capturas de "antes" se sacaron con la barra de v0.2.0 en caché.

**D3. `Page width` sigue fijo.** La prop `width` mantiene su significado. La norma deja de usarla y pasa a usar clases: `max-w-[1040px] 2xl:max-w-[var(--rm-page-max,1280px)]`.

**D4. Usar el ancho, no solo estirar.** En los formularios donde los campos quedaban de casi 900 px se agregan columnas.

**D5. Tailwind v4 y cortes arbitrarios.** En el admin, `min-[1920px]:` queda antes que `sm:` en el CSS generado, y entonces gana `sm:`. Por eso el admin usa `2xl:`. El cliente, en Tailwind v3, sí respeta `min-[1920px]:`.
