# Arquitectura y trazabilidad

## Comparación

La actividad anterior resolvía consultas por documento y conservaba la sincronización en memoria. Este proyecto se escribió en una carpeta nueva. Mantiene los contratos heterogéneos como problema de integración y añade un catálogo persistente, dos interfaces y un flujo propio de beneficios. La referencia de evaluación inicial está en test/initial.ts. Es un modelo para comparar resultados y no se presenta como un sistema legado desplegado.

```mermaid
flowchart LR
 A[Universidad A] --> AA[AdapterA]
 B[Universidad B] --> AB[AdapterB]
 C[Universidad C] --> AC[AdapterC]
 AA --> U[CatalogService]
 AB --> U
 AC --> U
 U --> R[AcademicRepository]
 R --> D[(SQLite o PostgreSQL)]
 X[Web UniConnect] --> U
 Y[Web UniBenefits] --> S[BenefitService]
 S --> G[UniConnectAdapter]
 G -->|HTTP| U
 S --> E[Merit o Progression]
 S --> H[BenefitRepository]
 H --> D
```

Las flechas de las fuentes indican el recorrido de los datos. CatalogService solicita las tres listas en paralelo. Después de validar campos, estado, escala y matrículas, actualiza los registros importados y conserva las matrículas locales. Cuando falla una consulta, devuelve 503 y conserva la última copia válida. La fecha mostrada en Fuentes corresponde al último éxito.

## Por qué estos patrones

- **Adapter.** Los campos originales promedio, grade y nota se convierten a la escala común. Los factores son 1, 5 y 10. La alternativa de convertirlos en cada pantalla duplicaría validaciones. El adaptador de UniBenefits consulta la API de UniConnect y comprueba la matrícula obtenida.
- **Repository.** AcademicRepository almacena una instantánea académica. BenefitRepository conserva reglas y solicitudes. El servicio trabaja con objetos. El almacenamiento SQL actualiza un documento por dominio y compara la versión para evitar sobrescrituras. Una actualización concurrente devuelve 409. Para alto volumen sería preferible separar solicitudes en filas e incorporar índices y paginación SQL.
- **Strategy.** Merit evalúa el umbral de promedio. Progression reutiliza Merit y comprueba también el semestre. Excelencia y descuento comparten algoritmo con parámetros distintos. El estado activo se valida en ambos casos. El ejemplo de condicionales de test/initial.ts produce las mismas decisiones para la configuración inicial en 144 combinaciones. Agregar un criterio cualitativamente diferente exige otra estrategia y su registro.

## Diagrama de clases UML

```mermaid
classDiagram
    class Strategy {
        <<interface>>
        +check(student, rule) string[]
    }
    class Merit {
        +check(student, rule) string[]
    }
    class Progression {
        +check(student, rule) string[]
    }
    Strategy <|.. Merit
    Strategy <|.. Progression
    Progression ..> Merit : reutiliza
    class AcademicGateway {
        <<interface>>
        +find(id)
        +list()
        +register(input, id)
    }
    AcademicGateway <|.. UniConnectAdapter
    BenefitService --> AcademicGateway : consulta
    BenefitService --> BenefitRepository : conserva
    BenefitService ..> Strategy : mediante evaluate
```

El contrato de las estrategias está en [strategies.ts](../src/benefits/strategies.ts). La función evaluate selecciona el algoritmo y agrega los controles de estado y pausa. La [referencia condicional](../test/initial.ts) solo se ejecuta en pruebas.

## Flujo y límites

```mermaid
sequenceDiagram
 participant U as Usuario
 participant B as UniBenefits
 participant C as UniConnect
 participant R as Repositorio
 U->>B: Evaluar matrícula y beneficio
 B->>C: Obtener ficha por matrícula
 C-->>B: Ficha normalizada
 B-->>U: Resultado y motivos
 U->>B: Registrar solicitud
 B->>C: Volver a consultar ficha
 B->>B: Aplicar regla vigente y comprobar duplicados
 B->>R: Guardar datos y regla aplicados
 U->>B: Resolver con motivo
 B->>R: Guardar decisión y fecha
```

La unidad de decisión es la matrícula. Una persona puede tener varias. Se admite una solicitud vigente por matrícula y beneficio. La versión académica no gestiona convocatorias, cupos, compatibilidad entre beneficios ni validación de documentos externos. Antes de operar con estudiantes reales harían falta controles de acceso, políticas de privacidad y auditoría por usuario.
