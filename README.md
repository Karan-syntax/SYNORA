# GenAI Chat Workspace

A full-stack workspace for chatting with local and cloud AI models from one interface. It supports Ollama, Groq, and Sarvam providers, so users can choose the right model for a task without switching between tools.

> **Status:** Local development project. A live demo link and screenshots will be added after deployment.

## Highlights

- Secure account registration, login, logout, and password updates
- Cookie-based JWT authentication with MongoDB-backed user accounts
- One chat interface for Ollama (local), Groq, and Sarvam models
- Provider availability and health checks
- Translation, text-to-speech, and speech-to-text endpoints
- Request validation with Zod plus centralized API error handling
- Backend security middleware including Helmet, CORS, and password hashing

## Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS |
| Backend | Node.js, TypeScript, Express |
| Data and auth | MongoDB, Mongoose, JWT, bcrypt, cookies |
| AI providers | Ollama, Groq, Sarvam |
| Reliability and security | Zod, Helmet, CORS |

## Run locally

### Prerequisites

- Node.js 20 or newer
- MongoDB running locally or a MongoDB connection string
- At least one AI provider: Ollama locally, a Groq API key, or a Sarvam API key

### Setup

Install the frontend dependencies:

```bash
npm install
```

Install the backend dependencies:

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`, then replace the placeholder values. Keep `.env` private: it is ignored by Git and must never be committed.

Start the frontend and backend together from the project root:

```bash
npm run dev:all
```

The frontend runs at `http://localhost:5173` and the API defaults to `http://localhost:5000`.

## Environment variables

See [`backend/.env.example`](backend/.env.example) for every required and optional variable. `MONGODB_URI` and a 32-character-or-longer `JWT_SECRET` are required. Configure only the provider keys you plan to use.

## Useful API routes

- `POST /api/auth/register` — create an account
- `POST /api/auth/login` — sign in
- `GET /api/chat/providers` — list provider availability
- `POST /api/chat` — send a chat request
- `POST /api/chat/translate` — translate text
- `POST /api/chat/tts` and `POST /api/chat/stt` — speech features

## Build checks

```bash
npm run build
cd backend
npm run build
```

## Before publishing or deploying

- Add a deployed-demo link and a short demo video above the Highlights section.
- Add screenshots showing sign-in, provider selection, and a successful chat.
- Never commit `.env`, API keys, database URLs, or `node_modules`.
