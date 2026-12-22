# UniBenefits SCZ y UniConnect SCZ

Proyecto final de Programación IV · Santa Cruz de la Sierra · Diciembre de 2026

Dos aplicaciones web nuevas y tres servicios universitarios de demostración. El repositorio reúne ambas etapas para poder probarlas juntas. El programa inicia cinco servidores NestJS en un proceso de Node.js. Las aplicaciones se comunican por HTTP local y comparten tipos de TypeScript y componentes de React. La carpeta de las actividades anteriores queda intacta.

![Panel de UniBenefits en una prueba](docs/evidencias/dashboard.png)

## Inicio rápido en Windows

Extraer el ZIP completo. Con Node.js 24 instalado, abrir **INICIAR.cmd** o ejecutar `node portable/server.cjs` en esta carpeta. Mantener abierta la consola. El ZIP incluye la compilación portátil, que funciona sin npm ni Docker y usa SQLite por defecto. Los datos se crean en `data/scz.sqlite`. No editar esa base a mano. Pulsar Ctrl+C para detener.

- [UniBenefits](http://127.0.0.1:3105) permite evaluar una matrícula, registrar la solicitud, motivar la decisión y editar reglas.
- [UniConnect](http://127.0.0.1:3102) permite listar, buscar, combinar filtros, paginar, exportar CSV y sincronizar.

Solo para demostración local. Emplear exclusivamente los datos ficticios incluidos. No hay autenticación ni separación de permisos. Los porcentajes representan una simulación académica y no generan pagos.

## Ejecución desde el código o después de clonar

Desde la raíz que contiene package.json, con Node.js 24 y npm, ejecutar una línea a la vez.

```powershell
npm ci
npm test
npm start
```

Para instalar las dependencias se necesita conexión. Las pruebas usan puertos 4201–4205 y una base SQLite temporal. Con los servicios activos, en otra consola en la misma carpeta, ejecutar `npm run demo`. No modifica el historial. La interfaz se sirve junto con la API. Para regenerar el paquete compilado usar `npm run portable` y después `node tools/licenses.cjs`. El lanzador prefiere esa compilación cuando existe. Para probar cambios en el código usar `npm start`. No ejecutar dos lanzadores simultáneamente.

## PostgreSQL 16 opcional

Con Docker Desktop en marcha y la aplicación detenida, generar una contraseña nueva y local una sola vez.

```powershell
node tools/configure.cjs
docker compose up -d --wait
node portable/server.cjs
```

Desde un clon usar `npm start` en la última línea. La base scz se expone en 127.0.0.1:5544, independiente de la base del primer parcial. El archivo .env se crea sin sobrescribir otro. Conservarlo para los siguientes arranques. Si hay una variable DATABASE_URL en la sesión, Node prioriza esa variable. Para volver a SQLite detener la aplicación, ejecutar `docker compose stop` y guardar el .env fuera del repositorio. Los dos motores mantienen historiales independientes. No hay migración automática. No publicar credenciales.

## Prueba guiada

1. Buscar DEMO-001 en UniConnect. Las matrículas UA, UB y UC muestran 85, 85 y 92 sobre 100. Hay 36 matrículas y 34 personas ficticias. Usar el filtro Universidad B y exportar el resultado.
2. En UniBenefits elegir Beca de excelencia. Con UA-2026-001 se muestra la condición incumplida. Con UC-2026-001 se permite registrar una solicitud si no existe otra vigente.
3. Abrir la solicitud y escribir un motivo. Aprobar o rechazar y consultar el sello de tiempo en el historial. Un rechazo permite presentar otra solicitud. No se puede modificar una decisión cerrada.
4. En Requisitos elevar el mínimo de excelencia a 95. Volver a evaluar la matrícula C. La evaluación nueva cambia, pero la solicitud ya registrada conserva el criterio original. Restaurar 90 al terminar.
5. Probar Beca académica con una matrícula activa de semestre inferior a 3, por ejemplo UA-2026-004 con promedio 85 y semestre 1. La regla de avance exige el mínimo de semestre además del promedio.
6. Reiniciar y comprobar el historial. Si se modifica el archivo de datos ficticios, recompilar con npm start. La acción Sincronizar vuelve a consultar las tres API activas.

## Estructura y evidencias

- [Etapa 1 · UniConnect](src/connect) y [etapa 2 · UniBenefits](src/benefits).
- [Interfaz](web) · [persistencia y contratos](src/shared) · [pruebas](test).
- [Arquitectura y decisiones](docs/arquitectura.md) · [API](docs/api.md) · [Postman](docs/SCZ.postman_collection.json).
- [Informe técnico](docs/Informe-UniBenefits-SCZ.pdf) · [resultados](docs/evidencias/pruebas.txt) · [evidencia de integración](docs/evidencias/demo.txt).
- [Guía de entrega y GitHub](docs/entrega.md).

Si aparece EADDRINUSE cerrar la ejecución anterior. Si no se actualiza una pantalla, pulsar Actualizar y revisar la consola. Si falla la base PostgreSQL usar docker compose ps para comprobar su estado. Si npm no encuentra package.json comprobar la carpeta actual con Get-Location.
