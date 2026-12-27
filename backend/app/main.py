import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .analyzer import analyze_request
app = FastAPI(title="BriefReady API", version="1.0.0")
origins = [x.strip() for x in os.getenv("ALLOWED_ORIGINS", "*").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"], allow_headers=["*"])
class Payload(BaseModel):
    request: str = Field(min_length=12, max_length=12000)
@app.get("/api/health")
def health(): return {"status": "ok", "service": "BriefReady API"}
@app.post("/api/analyze")
def analyze(payload: Payload):
    try: return analyze_request(payload.request)
    except ValueError as exc: raise HTTPException(status_code=422, detail=str(exc))
