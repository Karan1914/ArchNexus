from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from .db import get_pool, close_pool
from .routes import daily, content, quiz


@asynccontextmanager
async def lifespan(app: FastAPI):
    await get_pool()
    yield
    await close_pool()


app = FastAPI(
    title="ArchitectIQ Content Service",
    description="Content delivery, spaced repetition, and daily training plans",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("WEB_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(daily.router)
app.include_router(content.router)
app.include_router(quiz.router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "content-service"}
