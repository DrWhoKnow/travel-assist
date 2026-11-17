from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .schemas import NluRequest, ChatRequest, ChatResponse
from .nlu import understand
from .dialogue import merge
from .llm.gemini import GeminiLLM
from .search_client import get_ranking_context

load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)
llm = GeminiLLM()
CHAT_SYSTEM = open("app/prompts/chat.md", encoding="utf-8").read()

@app.post("/nlu")
def nlu(req: NluRequest):
    result = understand(req, llm)
    merged = merge(req.dialogue_state.criteria, result)
    return {**result.model_dump(), "merged_criteria": merged.model_dump()}

@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    history = [{"role": turn.role, "text": turn.text} for turn in req.history]
    ranking_context = get_ranking_context()
    system = f"{CHAT_SYSTEM}\n\n{ranking_context}" if ranking_context else CHAT_SYSTEM
    reply = llm.chat(system, history, req.message)
    return ChatResponse(reply=reply)