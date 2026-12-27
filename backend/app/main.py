import os
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import httpx
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .analyzer import analyze_request, compare_scope
from .llm import enrich_analysis

app = FastAPI(title="BriefReady API", version="1.2.0")
bearer_scheme = HTTPBearer(auto_error=False)

async def require_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)):
    """Validate the Supabase access token with Auth; never trust a client-supplied user ID."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Sign in to use BriefReady.")
    base_url = os.getenv("SUPABASE_URL", "").rstrip("/")
    publishable_key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
    if not base_url or not publishable_key:
        raise HTTPException(status_code=503, detail="Authentication service is not configured.")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(
                f"{base_url}/auth/v1/user",
                headers={"apikey": publishable_key, "Authorization": f"Bearer {credentials.credentials}"},
            )
        if response.status_code == 401 or response.status_code == 403:
            raise HTTPException(status_code=401, detail="Your session is invalid or expired. Please sign in again.")
        response.raise_for_status()
        user = response.json()
        if not isinstance(user, dict) or not user.get("id"):
            raise HTTPException(status_code=401, detail="Unable to verify your account.")
        return {"id": user["id"], "email": user.get("email")}
    except HTTPException:
        raise
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Authentication service is temporarily unavailable.")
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
def compare(payload: ComparePayload, user: dict = Depends(require_user)):
    try:
        return compare_scope(payload.approved_brief, payload.new_request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

@app.post("/api/analyze")
async def analyze(payload: Payload, user: dict = Depends(require_user)):
    try:
        result = analyze_request(payload.request)
        return await enrich_analysis(payload.request, result)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
