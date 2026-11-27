@echo off
cd /d "%~dp0"
echo A Place on earth is starting. Keep this window open.
echo Local demo: http://localhost:4173  (admin / 1234)
echo Localhost uses demo data only. Your Google Sheets data is not changed.
echo Press Ctrl+C to stop the server.
node backend/server.cjs
pause
