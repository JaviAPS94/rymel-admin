## ADDED Requirements

### Requirement: Secciones como las del cliente
La barra del admin SHALL agrupar los destinos en Dashboard, Especificaciones técnicas, Diseño, Listas de materiales y Administración, en ese orden. Los permisos de cada destino MUST NOT cambiar, y una sección sin destinos visibles para el usuario MUST NOT mostrarse.

#### Scenario: Usuario sin rol ADMIN
- **WHEN** entra alguien sin rol ADMIN
- **THEN** ve Dashboard, Listas de materiales (Listados de materiales y Fantasmas) y Administración (Usuarios)

#### Scenario: Pantalla de un subtipo
- **WHEN** está en los accesorios sugeridos de un subtipo
- **THEN** se enciende solo Especificaciones técnicas

### Requirement: La barra cabe con la cuenta
Desde 1280 px, la barra SHALL mostrar las cinco secciones y el menú de la cuenta sin desbordar la página. Por debajo, SHALL usar el menú de pantalla completa.
