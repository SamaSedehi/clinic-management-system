@echo off
setlocal
pushd "%~dp0"
if not exist "package.json" goto wrong_folder
where node >nul 2>&1
if errorlevel 1 goto missing_node
where npm >nul 2>&1
if errorlevel 1 goto missing_node
if exist "node_modules\.bin\next.cmd" goto run_dev
echo Installing project dependencies. Internet access is required.
call npm ci
if errorlevel 1 goto install_failed
:run_dev
echo Open the Local URL printed by Next.js below, usually http://localhost:3000
echo Keep this window open. Press Ctrl+C to stop the site.
call npm run dev
if errorlevel 1 goto run_failed
popd
endlocal
exit /b 0
:wrong_folder
echo package.json was not found. Extract the entire ZIP before running this file.
goto failed
:missing_node
echo Node.js and npm were not found. Install Node.js 20 or newer and reopen this file.
goto failed
:install_failed
echo Dependency installation failed. Check your Internet, npm registry or proxy connection.
goto failed
:run_failed
echo The site could not start. Check the error message above.
:failed
pause
popd
endlocal
exit /b 1
