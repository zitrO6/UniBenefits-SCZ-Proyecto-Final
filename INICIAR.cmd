@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto no_node
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 goto no_node
if not exist portable\server.cjs goto source
node portable\server.cjs
goto done
:source
if not exist node_modules\typescript\bin\tsc (
  call npm ci
  if errorlevel 1 goto done
)
call npm start
goto done
:no_node
echo Instala Node.js 24 o posterior y vuelve a abrir INICIAR.cmd.
:done
pause
