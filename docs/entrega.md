# Entrega del equipo

El ZIP contiene dos aplicaciones en un repositorio nuevo. El archivo historial.bundle conserva los commits técnicos generados por Codex y se puede clonar con Git. No contiene el trabajo personal de los integrantes. No reutilizar el remoto del primer parcial. Crear en GitHub un repositorio vacío propio y acordar el nombre del grupo antes de publicar.

Desde la carpeta del ZIP que contiene INICIAR.cmd, para recuperar el historial en una carpeta nueva junto a la extraída y comprobar el proyecto, ejecutar en PowerShell

```powershell
git clone .\historial.bundle ..\ProyectoFinalSCZ
Set-Location ..\ProyectoFinalSCZ
git remote remove origin
git log --oneline
npm ci
npm test
```

En el clon, cada integrante debe revisar y realizar sus propios cambios, ejecutar pruebas e identificar sus contribuciones con sus commits reales. Completar la portada del PDF en docs y guardar una copia. Revisar con git status -sb y agregar solo los archivos trabajados, sin datos locales ni contraseñas.

Después de crear el repositorio vacío y de registrar los aportes reales, sustituir USUARIO y REPOSITORIO antes de ejecutar

```powershell
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git remote -v
git push -u origin main
```

Compartir el enlace a la raíz y los dos enlaces de etapa terminados en /tree/main/src/connect y /tree/main/src/benefits. Para ejecutar el código se clona la raíz completa. Verificar permisos de lectura del docente. Si el curso exige dos repositorios físicos, acordar la separación con el docente antes de entregar.

## Recorrido de demostración

Usar el caso DEMO-001 del README, comparar la escala original con la normalizada y mostrar el resultado según la matrícula. Contrastar test/initial.ts con src/benefits/strategies.ts, ejecutar las pruebas y explicar las decisiones de persistencia. Cada integrante debe poder describir y demostrar su aporte real. El PDF incluye referencias, diagramas y capturas de una ejecución de prueba.

## Evidencia de autoría

El historial técnico de partida identifica a Codex. Para verificar las aportaciones, usar `git log --format="%h %an %s"` y revisar cada cambio con `git show`. Asociar a cada integrante solo los cambios verificables que efectivamente realizó. Si el equipo ya cuenta con un repositorio, conservar ese historial e incorporar el material revisado mediante una rama de trabajo. Evitar reemplazar la rama remota.

Antes de la entrega, completar la portada en un lector compatible con formularios PDF, guardar y volver a abrir para verificarla. Si incluye códigos de estudiante, compartir el informe completo solo en el canal autorizado por el curso.
