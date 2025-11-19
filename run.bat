@echo off
cd /d "%~dp0"
start cmd /k "cd frontend && pnpm run dev"
timeout /t 2 >nul
start cmd /k "cd backend && call .venv\Scripts\activate && uvicorn main:app --reload"
timeout /t 3 >nul
start http://localhost:5173
exit
