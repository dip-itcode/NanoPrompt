# NanoPrompt

A local AI chat interface that runs fully offline using Ollama + qwen2.5:0.5b. No API key. No data leaves your machine. Features automatic prompt compression to save tokens on long inputs.

---

# Author: Dip Kathiriya


## Prerequisites

Make sure these are installed before starting:

- [Node.js](https://nodejs.org/) v18+
- [Ollama](https://ollama.com/) installed on your system

---

## First Time Setup

### 1. Install Ollama

Download and install from https://ollama.com/download

### 2. Pull the local model (only once — 500MB)

```bash
ollama pull qwen2.5:0.5b
```

### 3. Install frontend dependencies

```bash
cd frontend
npm install
```

### 4. Install backend dependencies

```bash
cd backend
npm install
```

---

## Running the Project

You need **2 terminals** — one for Ollama, one for the project.

### Terminal 1 — Start Ollama

```bash
OLLAMA_ORIGINS=* ollama serve
```
sometime the ollama will alredy run in backend so to kill that and re-run the ollama execute this:

```bash
sudo pkill ollama && OLLAMA_ORIGINS=* ollama serve
```

### Terminal 2 — Start backend + frontend together

```bash
cd frontend
npm run start
```

This starts:
- Ollama model server on `http://localhost:11434`
- Express backend on `http://localhost:3001`
- Vite frontend on `http://localhost:5173`

Then open http://localhost:5173 in your browser.

---

## Project Structure

```
nanoprompt/
├── frontend/               # React + Vite + Tailwind
│   ├── src/
│   │   ├── common/
│   │   │   └── Header.tsx
│   │   ├── core/
│   │   │   └── components/
│   │   │       └── MessageInput.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
└── backend/                # Express proxy server
    ├── server.js
    └── package.json
```

---

## How It Works

```
User types message
      ↓
Estimate tokens (~chars / 4)
      ↓
Over 200 tokens? → compress first with qwen2.5:0.5b
      ↓
Send (compressed or original) to qwen2.5:0.5b
      ↓
Show response in chat
```

### Prompt Compression
Long prompts are automatically compressed before being sent to the model. This removes filler words and redundancy while keeping 100% of the meaning — saving tokens and speeding up responses. A badge shows how many tokens were saved.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS |
| Backend | Express.js |
| AI Model | qwen2.5:0.5b via Ollama |
| Icons | lucide-react |

---

## Troubleshooting

**"Ollama not running" error**
```bash
OLLAMA_ORIGINS=* ollama serve
```

**Port 11434 already in use**
```bash
sudo pkill ollama
OLLAMA_ORIGINS=* ollama serve
```

**Model not found**
```bash
ollama pull qwen2.5:0.5b
```

**Backend not starting**
```bash
cd backend
npm install
node server.js
```
