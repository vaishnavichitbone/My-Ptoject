import os
from fastapi import FastAPI, HTTPException, Header
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from ai_engine import (
    analyze_symptoms,
    generate_preventive_blueprint,
    decipher_jargon,
    chat_response,
    SAFETY_DISCLAIMER
)

app = FastAPI(
    title="PulseMind GenAI Health Assistant API",
    description="Backend API for GenAI-powered dynamic health awareness, symptom explanation, and preventive care.",
    version="1.0.0"
)

# Request Models
class SymptomRequest(BaseModel):
    symptoms: str
    body_region: str = "General"
    age: str = "Adult (18-64)"
    duration: str = "Recent (1-3 days)"

class BlueprintRequest(BaseModel):
    age_group: str = "Adult (18-64)"
    biological_sex: str = "Unspecified"
    lifestyle: str = "Moderately Active"
    focus_areas: List[str] = []

class JargonRequest(BaseModel):
    text: str

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]

class KeyValidationRequest(BaseModel):
    api_key: str

# API Routes
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "PulseMind GenAI Health Assistant",
        "genai_status": "active",
        "disclaimer": SAFETY_DISCLAIMER
    }

@app.post("/api/ai/symptom-check")
def handle_symptom_check(req: SymptomRequest, x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")):
    if not req.symptoms.strip():
        raise HTTPException(status_code=400, detail="Symptoms text cannot be empty.")
    result = analyze_symptoms(
        symptoms=req.symptoms,
        body_region=req.body_region,
        age=req.age,
        duration=req.duration,
        api_key=x_gemini_key
    )
    return result

@app.post("/api/ai/preventive-blueprint")
def handle_preventive_blueprint(req: BlueprintRequest, x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")):
    result = generate_preventive_blueprint(
        age_group=req.age_group,
        biological_sex=req.biological_sex,
        lifestyle=req.lifestyle,
        focus_areas=req.focus_areas,
        api_key=x_gemini_key
    )
    return result

@app.post("/api/ai/decipher-jargon")
def handle_decipher_jargon(req: JargonRequest, x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Medical text cannot be empty.")
    result = decipher_jargon(text=req.text, api_key=x_gemini_key)
    return result

@app.post("/api/ai/chat")
def handle_chat(req: ChatRequest, x_gemini_key: Optional[str] = Header(None, alias="X-Gemini-Key")):
    if not req.messages:
        raise HTTPException(status_code=400, detail="Chat messages list cannot be empty.")
    dict_messages = [{"role": m.role, "content": m.content} for m in req.messages]
    result = chat_response(messages=dict_messages, api_key=x_gemini_key)
    return result

@app.post("/api/ai/validate-key")
def validate_key(req: KeyValidationRequest):
    if len(req.api_key.strip()) > 10:
        return {"valid": True, "message": "API Key format verified."}
    return {"valid": False, "message": "Invalid API key format."}

# Static Files & Frontend SPA Routing
static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)

app.mount("/static", StaticFiles(directory=static_dir), name="static")

@app.get("/")
def read_root():
    index_path = os.path.join(static_dir, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "PulseMind API Server is running. Frontend static/index.html is loading."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
