# Collab Docs

A production-minded collaborative document editor inspired by Google Docs, Notion, and Word Online.

## Stack

- React, TypeScript, Tailwind, React Query, Zustand, TipTap
- FastAPI, SQLAlchemy, PostgreSQL, Redis, JWT, Alembic, WebSockets
- Docker Compose, Nginx reverse proxy, GitHub Actions

## Run Locally

Without Docker, use the SQLite development database already configured in `.env`:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cd backend
../.venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

With Docker and PostgreSQL:

```bash
cp .env.example .env
docker compose up --build
```

Open:

- Frontend: http://localhost:5173
- Backend health: http://localhost:8000/health
- Nginx entrypoint: http://localhost:8080

## Current Capabilities

- Register and login with JWT access and refresh tokens
- Professional command-center dashboard with recent/shared/starred/trash navigation, skeleton states, metrics, notifications, and workspace overview
- Create, open, autosave, and share documents
- TipTap editor with headings, rich text, links, highlight, code blocks, alignment, colors, and tables
- Native WebSocket collaboration channel for presence and content sync
- Comments API and threaded-ready comment model
- Version snapshots, document activity timeline, search endpoint, and audit log schema
- Workspace management, notification center, session table, and modular AI assist endpoint
- Alembic initial migration and Dockerized PostgreSQL/Redis

## Production Notes

Before deploying, set a strong `JWT_SECRET`, configure real email delivery for verification/password reset/invites, move uploaded media to object storage, and add operational monitoring. The schema is ready for those integrations.
# Collaborative-Document-Editor
