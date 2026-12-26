## Why

En pantallas grandes (1920 y 2560 px), el cliente y el admin quedan en una franja central de 1280 px, con mucho espacio vacío a los lados. El formulario de la norma es todavía más angosto (1040 px). En pantallas pequeñas se ven bien.

## What Changes

- `rymel-ui` v0.4.0: un ancho máximo común, `--rm-page-max`, para la barra, la cabecera y el cuerpo de pantalla:
  - menos de 1536 px: 1280 px, como hoy;
  - desde 1536 px: 1520 px;
  - desde 1920 px: 1800 px;
  - desde 2560 px: 2240 px.
- Admin: `Layout` y el editor de plantillas usan la misma variable en vez de 1280 px fijos. El editor de campos del elemento pone sus cuatro datos en una fila desde 2xl.
- Cliente: la norma sigue en 1040 px hasta 2xl y desde ahí usa el ancho común. Los campos del elemento pasan a 3 columnas en 2xl y a 4 desde 1920 px, y la tabla de accesorios ocupa la fila completa.

## Impact

- `rymel-ui`: `src/css/components.css`, `Navbar.tsx`, `PageHeader.tsx` y la prueba nueva `PageHeader.spec.tsx`.
- `project-admin`: `components/Layout.tsx`, `pages/TemplateEditorPage.tsx` y `components/element-field/FieldPanel.tsx`. Después de publicar, `package.json` pasa a `#v0.4.0`.
- `project-front`: `pages/NormPage.tsx` y `components/norms/ElementForm.tsx`. Después de publicar, `package.json` pasa de `#v0.2.0` a `#v0.4.0`. Eso trae también la barra de v0.3.0, que sin sus opciones nuevas se ve igual.
