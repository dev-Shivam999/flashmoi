@echo off
echo Starting ScreenCast WebSocket Server...
echo.

cd /d "%~dp0"

if not exist node_modules (
    echo Installing dependencies...
    npm install
    echo.
)

echo Server starting on http://localhost:8080
echo WebSocket endpoint: ws://localhost:8080/screen
echo.
echo Press Ctrl+C to stop the server
echo.

npm start