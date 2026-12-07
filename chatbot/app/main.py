import logging
import os
from urllib.parse import quote

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .schemas import NluRequest, ChatRequest, ChatResponse
from .nlu import understand
from .dialogue import merge
from .llm.gemini import GeminiLLM
from .rag.query import find_article_places, is_navigation_request, resolve_navigation_target
from .rag.retrieve import retrieve_context

load_dotenv()
logger = logging.getLogger("chatbot")

MAX_HISTORY_TURNS = 10
LINK_SEP = chr(10)
# Hồ sơ chuyến đi tốn thêm 1 lượt gọi LLM mỗi tin nhắn; free tier chỉ có ~5 request/phút nên mặc định tắt.
TRIP_PROFILE_ENABLED = os.environ.get("CHATBOT_TRIP_PROFILE", "0") == "1"
FALLBACK_REPLY = "Xin lỗi, mình đang gặp sự cố khi xử lý câu hỏi này. Bạn thử gửi lại sau ít phút nhé!"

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


def build_trip_profile(history: list[dict], message: str) -> str:
    """Trích tiêu chí chuyến đi (ngân sách, tháng, sở thích...) từ vài lượt user gần nhất để
    chatbot không hỏi lại điều người dùng đã nói. Lỗi NLU thì bỏ qua, không ảnh hưởng chat."""
    user_texts = [t["text"] for t in history if t["role"] == "user"][-3:] + [message]
    try:
        result = understand(NluRequest(message="\n".join(user_texts)), llm, retries=0)
    except Exception:
        logger.exception("NLU failed, skipping trip profile")
        return ""
    c = result.criteria
    parts = []
    if c.regions:
        parts.append(f"khu vực/địa danh: {', '.join(c.regions)}")
    if c.travel_types:
        parts.append(f"loại hình: {', '.join(c.travel_types)}")
    if c.interests:
        parts.append(f"sở thích: {', '.join(c.interests)}")
    if c.month:
        parts.append(f"tháng đi: {c.month}")
    if c.budget_max_vnd:
        parts.append(f"ngân sách tối đa: {c.budget_max_vnd:,} VNĐ")
    elif c.budget_level:
        parts.append(f"mức chi tiêu: {c.budget_level}")
    if not parts:
        return ""
    return "HỒ SƠ CHUYẾN ĐI (người dùng đã nói, không hỏi lại): " + "; ".join(parts)


def article_links(message: str, history: list[dict]) -> str:
    """Dòng liên kết `[nhãn](đường dẫn)` tới bài viết của địa danh đang được hỏi; frontend render thành link bấm được."""
    lines = []
    for place in find_article_places(message, history):
        path = "/provinces/" + quote(place["province"], safe="")
        if place["slug"]:
            path += "/" + quote(place["slug"], safe="")
        lines.append(f"[Xem bài viết: {place['title']}]({path})")
    return LINK_SEP.join(lines)


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    history = [{"role": turn.role, "text": turn.text} for turn in req.history][-MAX_HISTORY_TURNS:]
    if is_navigation_request(req.message):
        # Không gọi LLM và không nhận địa chỉ cá nhân: chỉ trả về đích; điểm xuất phát do trình duyệt tự lấy từ hồ sơ.
        target, question = resolve_navigation_target(req.message, history, req.current_place)
        if target is None:
            return ChatResponse(reply=question)
        link = f"[Chỉ đường đến {target['name']}](/navigate?q={quote(target['query'], safe='')})"
        return ChatResponse(
            reply=f"Mình đã chuẩn bị chỉ đường đến **{target['name']}**. Bấm nút bên dưới để chọn phương tiện và mở Google Maps "
            f"(điểm xuất phát lấy từ địa chỉ trong hồ sơ của bạn, nếu có).{LINK_SEP}{LINK_SEP}{link}"
        )
    rag_context = retrieve_context(req.message, history)
    sections = [
        CHAT_SYSTEM,
        build_trip_profile(history, req.message) if TRIP_PROFILE_ENABLED else "",
        rag_context or "DỮ LIỆU THAM KHẢO: (không có dữ liệu liên quan cho câu hỏi này)",
    ]
    system = "\n\n".join(s for s in sections if s)
    try:
        reply = llm.chat(system, history, req.message)
    except Exception:
        logger.exception("LLM chat failed")
        return ChatResponse(reply=FALLBACK_REPLY)
    if not reply:
        return ChatResponse(reply=FALLBACK_REPLY)
    links = article_links(req.message, history)
    return ChatResponse(reply=(reply.rstrip() + LINK_SEP + LINK_SEP + links) if links else reply)
