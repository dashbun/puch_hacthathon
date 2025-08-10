@echo off
echo Starting MCP Tools Project...
echo.
echo Before running this project, make sure you have:
echo 1. Installed all dependencies with 'npm install'
echo 2. Updated the .env file with your actual API keys and tokens
echo.
echo Starting the server...
start cmd /k "node server/index.js"
echo.
echo Waiting for server to initialize...
timeout /t 5 /nobreak > nul
echo.
echo Starting the client...
start cmd /k "node client/index.js"
echo.
echo Both server and client should now be running.
echo - Server is at http://localhost:3000
echo - Client is running in a separate terminal window
echo.
echo Press any key to exit this script...
pause > nul