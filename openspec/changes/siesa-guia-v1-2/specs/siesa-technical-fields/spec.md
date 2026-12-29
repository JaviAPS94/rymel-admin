## ADDED Requirements

### Requirement: Valores fijos provisionales
Cada campo de la descripción técnica con origen «Valor fijo» SHALL poder marcarse como provisional en el admin. La marca SHALL guardarse con la lista y SHALL ignorarse en los demás orígenes. Una migración SHALL marcar Familia, Descripción Familia y Unid/Equivalente del Transformador mientras sigan con los valores de la guía (9.24, 3-(150-400]-15-PS y 3), porque la guía v1.2 (6.4) pide los de cada transformador.

#### Scenario: Marcar un valor fijo
- **WHEN** el administrador marca «Provisional» en Familia y guarda
- **THEN** la lista se guarda con `provisional: true` en Familia
