@echo off
title Aurelia 3D Hotel OS Server
cd /d "%~dp0"
echo Starting Aurelia 3D Hotel OS on http://localhost:4000 ...
start "" http://localhost:4000
node server/index.js
pause
