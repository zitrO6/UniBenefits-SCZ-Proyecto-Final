# API y datos de prueba

Todas las rutas se sirven en http://127.0.0.1 con el puerto indicado. Los cuerpos son JSON. Se puede importar la colección de esta carpeta en Postman.

| Puerto | Método y ruta | Uso |
|---|---|---|
|3101|GET /api/students|Lista A, 0 a 100|
|3101|GET /api/students/UA-2026-001|Matrícula A|
|3103|GET /api/identity|Lista B, 0 a 20|
|3103|GET /api/identity/DEMO-001|Documento B|
|3104|GET /api/alumnos?documento=DEMO-001|Fuente C, 0 a 10. Sin consulta lista todas|
|3102|GET /api/students|Catálogo. Parámetros opcionales q, university, career, status, min|
|3102|GET /api/students/UC-2026-001|Una matrícula|
|3102|GET /api/academic-records/document/DEMO-001|Todas las matrículas de la persona|
|3102|POST /api/sync|Sincronizar las tres fuentes|
|3105|GET /api/students|Catálogo recibido mediante Adapter|
|3105|GET /api/portfolio|Reglas, solicitudes y versión|
|3105|POST /api/evaluate|Evaluar sin guardar|
|3105|POST /api/requests|Reevaluar y registrar|
|3105|PATCH /api/requests/{id}|Decidir y dejar un motivo|
|3102 y 3105|POST /api/students|Crear una matrícula propia y devolver su identificador|
|3102 y 3105|PATCH /api/students/{id}|Actualizar una ficha propia con su revisión vigente|
|3105|POST /api/rules|Crear un beneficio con la versión actual del portafolio|
|3105|PATCH /api/rules/{id}|Actualizar una regla|

Evaluar o registrar con `{"id":"UC-2026-001","rule":"excelencia"}`. Las otras opciones son academica y descuento. Resolver usando el identificador que devolvió el registro y `{"state":"Aprobada","note":"Requisitos revisados"}`. También se acepta Rechazada. Para cambiar academica usar `{"minimum":85,"semester":3,"percent":30,"version":0}` sustituyendo version por el valor actual de portfolio.

La API devuelve 400 ante valores inválidos, 404 ante identificadores desconocidos, 409 ante duplicados, decisiones cerradas o versiones obsoletas y 503 cuando una fuente no responde. Una búsqueda sin coincidencias devuelve una colección vacía.

## Ejemplo de alta de una matrícula

Enviar a `POST http://127.0.0.1:3105/api/students` como JSON. La API espera el promedio ya convertido a la escala de 0 a 100.

```json
{"name":"Alicia Montes","doc":"SCZ-971","university":"Universidad B","career":"Arquitectura","semester":6,"status":"Activo","average":95}
```

Para editar, enviar la ficha completa con la última `revision` a la ruta PATCH de esa matrícula. Otro registro del mismo documento, universidad y carrera genera conflicto. Las fichas de ejemplo no se pueden modificar.

Para crear un beneficio, consultar primero `GET /api/portfolio`. Enviar a `POST /api/rules` un cuerpo como el siguiente con la versión obtenida.

```json
{"name":"Beca de permanencia","kind":"academica","minimum":80,"semester":4,"percent":25,"paused":false,"version":0}
```
