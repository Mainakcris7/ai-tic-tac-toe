# 🎮 Tic-Tac-Toe · Gemini Decision AI

A minimal, snappy **Tic-Tac-Toe** web game where your opponent isn't powered by minimax or a chat LLM — it's driven by **Google's `gemini-decision-1`** decision model via **LangChain**, **FastAPI**, and **React + TypeScript**.

![Python](https://img.shields.io/badge/Python-3.13+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_Decision--1-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)

---

## 🧠 How `gemini-decision-1` Is Used

Instead of asking a generative chat model to output free-form text and parsing it with regex, this project uses **`GoogleGenAIClassifier`** (`gemini-decision-1`) from `langchain-google-genai`:

1. **Board Representation** (`backend/src/tic_tac_toe/utils/formatter.py`): On every turn, the current board is formatted as a clean 3×3 ASCII grid plus all 8 winning lines (rows, columns, diagonals) — with zero hardcoded game-solving logic.
2. **Constrained Decision Space** (`backend/src/tic_tac_toe/game/decider.py`): Only the **currently empty cells** are passed into `Choice(instructions=..., criteria=...)`, guaranteeing legal moves.
3. **Structured Output + Confidence**: `gemini-decision-1` selects the best move directly and returns a **calibrated confidence score**, displayed live in the frontend's **Decision Telemetry** bar.

---

## 🚀 The Future of Decision Models

Most AI apps today use heavy generative LLMs even when all they need is a **fast, reliable choice** among known options. Dedicated **decision models** like `gemini-decision-1` point to what's next:

- ⚡ **Ultra-low latency & cost** — Single-pass classification instead of generating dozens of tokens.
- 🎯 **Guaranteed valid choices** — Strictly constrained to your `criteria` with no hallucinated keys or brittle JSON parsing.
- 📊 **Built-in confidence scores** — Enables smart fallbacks, human-in-the-loop escalation, and live telemetry.
- 🔀 **Backbone of agentic systems** — Ideal for tool routing, intent triage, content moderation, workflow branching, and lightweight game AI.

---

## 📁 Project Structure

```text
tic-tac-toe/
├── backend/        # FastAPI + LangChain + gemini-decision-1
├── frontend/       # React + TypeScript + Vite SPA
├── start.mjs       # One-command launcher for macOS & Windows
└── README.md
```

---

## ⚙️ Setup & Run

### Prerequisites
- **Node.js** `v20+`
- **Python** `3.13+` & **[uv](https://docs.astral.sh/uv/)**
- A **Google Gemini API Key**

### 1. Clone & Configure Backend
```bash
git clone <your-repo-url>
cd tic-tac-toe/backend
uv sync
```

Create a `.env` file inside `backend/`:
```env
GOOGLE_API_KEY=your_gemini_api_key_here
```

### 2. Start Both Backend & Frontend (macOS & Windows)
From the **root** `tic-tac-toe/` directory, run:
```bash
node start.mjs
```
*(First run automatically installs `frontend/` dependencies if `node_modules` is missing.)*

Once ready, open **http://localhost:5173** in your browser and play! 🎉

> 💡 **Note:** AI can make mistakes — and that's half the fun of watching a decision model play Tic-Tac-Toe live.
