## Decisiones

**D1. Agrupado por dónde se usa en el cliente.** Semielaborados va en Listas de materiales, porque es el catálogo de nodos de los listados, aunque la norma también lo use para los accesorios. Accesorios sugeridos no es una opción del menú: es por subtipo y se abre desde la fila del subtipo.

**D2. Cabida.** Con la barra de v0.2.0, las cinco secciones desbordaban 115 px a 1280 px y tapaban el menú de la cuenta. En vez de acortar los nombres, `rymel-ui` agrega dos props opcionales:
- `collapseBelow="xl"`: por debajo de 1280 px se usa el menú de pantalla completa.
- `compact`: relleno `px-3` y separación `gap-6`, y los iconos de sección solo desde 2xl (1536 px).

Medido en el navegador: sin desborde a 1024, 1279, 1280, 1440, 1536 y 1920 px. Desde 1280 px se ve la cuenta, y por debajo aparece el menú móvil.

**D3. Compatibilidad.** Sin las props nuevas, la barra genera las mismas clases que v0.2.0, y `Navbar.spec.tsx` lo comprueba. Las clases de cada ancho de corte son literales completos, para que Tailwind las encuentre al escanear la librería.
