import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .analyzer import analyze_request, compare_scope
from .llm import enrich_analysis

app = FastAPI(title="BriefReady API", version="1.1.0")
origins = [x.strip() for x in os.getenv("ALLOWED_ORIGINS", "*").split(",") if x.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

class Payload(BaseModel):
    request: str = Field(min_length=12, max_length=12000)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "BriefReady API"}

class ComparePayload(BaseModel):
    approved_brief: str = Field(min_length=12, max_length=12000)
    new_request: str = Field(min_length=12, max_length=12000)

@app.post("/api/compare-scope")
def compare( payload: ComparePayload):
    try:
        return compare_scope(payload.approved_brief, payload.new_request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/api/analyze")
async def analyze(payload: Payload):
    try:
        result = analyze_request(payload.request)
        return await enrich_analysis(payload.request, result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
