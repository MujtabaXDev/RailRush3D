@echo off
title Rail Rush 3D - Local Server
cd /d "%~dp0"
echo Starting Rail Rush 3D on http://localhost:8080 ...
start "" http://localhost:8080
node server.js
pause
