## ADDED Requirements

### Requirement: Ancho común que crece en pantallas grandes
La barra, la cabecera y el cuerpo de pantalla SHALL compartir el mismo ancho máximo: 1280 px por debajo de 1536 px, 1520 px desde 1536, 1800 px desde 1920 y 2240 px desde 2560. Por debajo de 1536 px, las pantallas MUST NOT cambiar.

#### Scenario: Pantalla de 2560 px
- **WHEN** se abre la norma, la lista de diseños o una pantalla del admin a 2560 px
- **THEN** la barra, el título y el contenido llegan a 2240 px y quedan alineados al mismo borde

#### Scenario: Pantalla de 1280 px
- **WHEN** se abre cualquier pantalla a 1280 o 1440 px
- **THEN** se ve igual que antes

### Requirement: Formularios con más columnas
En pantallas grandes, los formularios SHALL repartir sus campos en más columnas en vez de estirarlos. Los campos del elemento de la norma pasan a 3 columnas desde 1536 px y a 4 desde 1920 px. Los datos del campo en el admin pasan a 4 columnas desde 1536 px.
