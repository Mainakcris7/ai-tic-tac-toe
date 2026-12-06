from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from tic_tac_toe.game.decider import get_next_move

app = FastAPI(description="API for Tic Tac Toe game", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ApiRequest(BaseModel):
    human_moves: List[List[int]]
    ai_moves: List[List[int]]


class NextMove(BaseModel):
    next_move: List[int]
    confidence: float


@app.get("/")
def home():
    return "Hello from Tic Tac Toe Game!"


@app.post("/play", response_model=NextMove)
def play(req: ApiRequest):
    try:
        return get_next_move(req.human_moves, req.ai_moves)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
