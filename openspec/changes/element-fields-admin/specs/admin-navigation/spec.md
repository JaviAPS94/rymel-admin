## MODIFIED Requirements

### Requirement: Secciones de la barra según el rol
La barra del admin SHALL ofrecer el Dashboard y dos menús: «Catálogos» (Listados de materiales, Semielaborados, Fantasmas, Tipos y subtipos, Campos del elemento) y «Administración» (Usuarios, Reglas de código, Fórmulas, Plantillas, Diseños). Semielaborados, Tipos y subtipos, Campos del elemento, Reglas de código, Fórmulas, Plantillas y Diseños SHALL mostrarse solo a usuarios con rol `ADMIN`.

#### Scenario: Usuario ADMIN
- **WHEN** entra un usuario con rol `ADMIN`
- **THEN** «Catálogos» lista Listados de materiales, Semielaborados, Fantasmas, Tipos y subtipos y Campos del elemento, y «Administración» lista Usuarios, Reglas de código, Fórmulas, Plantillas y Diseños

#### Scenario: Usuario sin rol ADMIN
- **WHEN** entra un usuario sin rol `ADMIN`
- **THEN** «Catálogos» lista Listados de materiales y Fantasmas, y «Administración» lista solo Usuarios
