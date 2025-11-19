# Worker Manager

***Content Editing & Automation Toolkit***

*Proyecto Web Fullstack*

Worker Manager es una aplicación web modular diseñada para acelerar tareas repetitivas relacionadas con creación de contenido.
Construida con TypeScript + Vite + DaisyUI (Frontend) y un Backend en Python, funciona como un entorno completo para:

* Edición rápida y estructurada

* Gestión de títulos, descripciones y hashtags

* Preparación de contenido para Shorts / TikTok / Reels

* Exportación de archivos para pipelines automáticos

* Integración con herramientas externas (scripts Python)

Incluye un sistema de páginas basado en templates HTML que permite escalar la aplicación de forma simple y organizada.

Este repositorio contiene tanto el **frontend** como el **backend** del
proyecto, organizados en una sola estructura monorepo.

## Estructura del Proyecto

    /frontend   → Aplicación web (Vite)
    /backend    → API (Python/FastAPI)

## Características

-   Separación clara entre frontend y backend.
-   Flujo de trabajo independiente por carpetas.
-   Un solo repositorio para facilitar despliegues y manejo de
    versiones.

## Instalación

### Frontend

    cd frontend
    npm install
    npm run dev

### Backend

    cd backend
    python -m venv .venv
    source .venv/bin/activate  # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn app.main:app --reload

## Deploy

-   El frontend puede deployarse en **Vercel / Netlify / GitHub Pages**.
-   El backend puede deployarse en **Render / Railway / Fly.io**.

