"""Pipeline nạp dữ liệu (ingestion) cho RAG: đọc các bài hướng dẫn GT.txt của 34 tỉnh/thành
và các điểm con (Post_34_Tinh_Thanh_Viet_Nam), gắn rating thật từ GuideRating, cắt thành
đoạn nhỏ, sinh embedding bằng Gemini và lưu vào CSDL vector (Chroma).

Chạy lại script này mỗi khi bài viết hoặc rating thay đổi đáng kể:
    python -m app.rag.ingest
"""
import os
import re
import time
from pathlib import Path

import requests
from dotenv import load_dotenv
from google.genai import errors

from .embeddings import GeminiEmbedder
from .vector_store import DestinationVectorStore

SEARCH_SERVICE_URL = os.environ.get("SEARCH_SERVICE_URL", "http://localhost:8086/search")
GUIDE_DIR = Path(
    os.environ.get(
        "GUIDE_DIR",
        Path(__file__).resolve().parents[3] / "frontend" / "public" / "Post_34_Tinh_Thanh_Viet_Nam",
    )
)
MAX_CHUNK_CHARS = 900
# Dòng rác của trang nguồn (nút giao diện), không mang thông tin.
NOISE_LINES = {"Thêm vào AI Itinerary Planner", "Lưu vào chuyến đi"}


def fetch_rating_averages() -> dict[str, dict]:
    try:
        response = requests.get(f"{SEARCH_SERVICE_URL}/guide-ratings/averages", timeout=15)
        response.raise_for_status()
        return {e["guideKey"]: e for e in response.json().get("result", [])}
    except Exception as e:
        print(f"Không lấy được rating ({e}) — nạp bài viết không kèm rating.")
        return {}


def discover_guides() -> list[dict]:
    """Mỗi thư mục tỉnh có GT.txt là một guide `province:X`; mỗi thư mục con có GT.txt là
    một guide `spot:X/Y` (khớp guideKey ở frontend)."""
    guides = []
    for gt in sorted(GUIDE_DIR.rglob("GT.txt")):
        rel = gt.relative_to(GUIDE_DIR).parts[:-1]
        text = gt.read_text(encoding="utf-8", errors="ignore")
        lines = [ln.strip() for ln in text.splitlines()]
        title = next((ln for ln in lines if ln), rel[-1])
        if len(rel) == 1:
            guides.append({"key": f"province:{rel[0]}", "province": rel[0], "spot": "", "title": title,
                           "path": f"/provinces/{rel[0]}", "lines": lines})
        elif len(rel) == 2:
            guides.append({"key": f"spot:{rel[0]}/{rel[1]}", "province": rel[0], "spot": rel[1], "title": title,
                           "path": f"/provinces/{rel[0]}/{rel[1]}", "lines": lines})
    return guides


def split_chunks(lines: list[str]) -> list[str]:
    """Gom các đoạn (cách nhau bởi dòng trống) thành chunk <= MAX_CHUNK_CHARS."""
    paragraphs, current = [], []
    for ln in lines:
        if ln in NOISE_LINES:
            continue
        if ln:
            current.append(ln)
        elif current:
            paragraphs.append("\n".join(current))
            current = []
    if current:
        paragraphs.append("\n".join(current))

    chunks, buf = [], ""
    for p in paragraphs:
        # đoạn quá dài thì cắt theo câu
        pieces = [p] if len(p) <= MAX_CHUNK_CHARS else re.split(r"(?<=[.!?])\s+", p)
        for piece in pieces:
            if buf and len(buf) + len(piece) + 1 > MAX_CHUNK_CHARS:
                chunks.append(buf)
                buf = ""
            buf = f"{buf}\n{piece}" if buf else piece
    if buf:
        chunks.append(buf)
    return chunks


def rating_text(avg: dict | None) -> str:
    if not avg or not avg.get("ratingCount"):
        return "Đánh giá người dùng: chưa có đánh giá"
    return f"Đánh giá người dùng: {avg['averageRating']}/5 sao ({avg['ratingCount']} lượt đánh giá)"


def build_records(guides: list[dict], averages: dict[str, dict]) -> list[dict]:
    records = []
    for g in guides:
        avg = averages.get(g["key"])
        place = g["title"] if not g["spot"] else f"{g['title']} ({g['province']})"
        kind = "Tỉnh/thành" if not g["spot"] else "Địa danh thuộc " + g["province"]
        header = f"[{kind}: {place}] (trang hướng dẫn: {g['path']})"
        chunks = [f"{header}\n{rating_text(avg)}"] + [f"{header}\n{c}" for c in split_chunks(g["lines"])]
        for i, doc in enumerate(chunks):
            records.append({
                "id": f"{g['key']}#{i}",
                "document": doc,
                "metadata": {
                    "guideKey": g["key"],
                    "province": g["province"],
                    "spot": g["spot"],
                    "title": g["title"],
                    "path": g["path"],
                    "averageRating": float((avg or {}).get("averageRating", 0)),
                    "ratingCount": int((avg or {}).get("ratingCount", 0)),
                },
            })
    return records


def run_ingestion():
    load_dotenv()
    guides = discover_guides()
    if not guides:
        print(f"Không tìm thấy GT.txt nào trong {GUIDE_DIR} — dừng ingestion.")
        return
    records = build_records(guides, fetch_rating_averages())
    print(f"{len(guides)} bài viết -> {len(records)} đoạn.")

    embedder = GeminiEmbedder()
    store = DestinationVectorStore()
    store.reset()

    # Gemini embedding API free tier giới hạn request/phút -> chia lô + nghỉ, retry khi 429
    batch_size = 20
    for start in range(0, len(records), batch_size):
        batch = records[start:start + batch_size]
        docs = [r["document"] for r in batch]
        for attempt in range(6):
            try:
                embeddings = embedder.embed(docs)
                break
            except errors.ClientError as e:
                if e.code == 429 and attempt < 5:
                    print(f"Bị giới hạn quota, chờ 20s rồi thử lại (lần {attempt + 1})...")
                    time.sleep(20)
                else:
                    raise
        store.upsert([r["id"] for r in batch], embeddings, docs, [r["metadata"] for r in batch])
        print(f"Đã nạp {min(start + batch_size, len(records))}/{len(records)} đoạn")
        time.sleep(2)

    print(f"Hoàn tất ingestion: {store.count()} đoạn trong CSDL vector.")


if __name__ == "__main__":
    run_ingestion()
