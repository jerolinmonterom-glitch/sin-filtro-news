@echo off
title SIN FILTRO NEWS - Servidor Local
cd /d "%~dp0"
if not exist ".env" (
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo Se creo .env desde .env.example. Agrega tu NEWSDATA_API_KEY antes de usar la API real.
  )
)
node server.js
pause