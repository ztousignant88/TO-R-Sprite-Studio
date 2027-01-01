@echo off
setlocal
set "runtime=node.exe"
"%runtime%" --version >nul 2>nul
if errorlevel 1 (
 echo Node.js 22.12 or newer is needed for automatic detection. Opening Studio. Choose Locate game folder.
 start "" "%~dp0Sprite Studio.html"
 pause
 exit /b
)
"%runtime%" "%~dp0native.mjs" "%~1"
if errorlevel 1 (
 echo Opening Studio. Choose Locate game folder.
 start "" "%~dp0Sprite Studio.html"
 pause
)

