## 1. rymel-ui

- [x] 1.1 `--rm-page-max` en `components.css`, usada por `.rm-page`, `PageHeader` y `Navbar`
- [x] 1.2 `PageHeader.spec.tsx`: variable compartida, escalones y `width` fijo
- [x] 1.3 Versión 0.4.0, commit en la rama `page-width`, sin push
- [x] 1.4 `main` adelantado hasta el commit, push y tag `v0.4.0`

## 2. Admin y cliente

- [x] 2.1 Admin: `Layout` y editor de plantillas con la variable; editor de campos en 4 columnas desde 2xl
- [x] 2.2 Cliente: norma en 1040 px hasta 2xl y ancho común desde ahí; campos del elemento en 3 y 4 columnas
- [x] 2.3 Capturas antes y después a 1280, 1440, 1920 y 2560 px; 1280 y 1440 sin cambios
- [x] 2.4 Admin: 362 pruebas y build. Cliente: 44 pruebas, build y los mismos 50 errores de `tsc` que ya había
- [x] 2.5 `package.json` a `@rymel/ui#v0.4.0` en el admin y el cliente, instalado desde el tag: pruebas y build
