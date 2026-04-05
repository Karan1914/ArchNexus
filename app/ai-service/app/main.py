from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from .routes import evaluate, hint

app = FastAPI(
    title="ArchitectIQ AI Service",
    description="Architecture evaluation (SSE streaming), hints, and problem generation via Claude",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("WEB_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(evaluate.router)
app.include_router(hint.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-service"}
