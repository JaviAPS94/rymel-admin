## MODIFIED Requirements

### Requirement: Valores provisionales de la descripción técnica
Los campos de valor fijo marcados como provisionales en el tipo SHALL enviarse con su valor. La vista previa SHALL marcarlos como «Provisional (guía)» y la confirmación de Matricular SHALL advertir cuántos se enviarán.

#### Scenario: Transformador con la familia de la guía
- **WHEN** se arma la descripción técnica del elemento 3051 con Familia, Descripción Familia y Unid/Equivalente marcados como provisionales
- **THEN** esos tres datos aparecen como provisionales, se envían con los valores de la guía y la confirmación advierte que se enviarán 3 valores provisionales
