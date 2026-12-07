from .embeddings import GeminiEmbedder
from .query import build_retrieval_query
from .vector_store import DestinationVectorStore

_embedder = None
_store = None


def _get_embedder() -> GeminiEmbedder:
    global _embedder
    if _embedder is None:
        _embedder = GeminiEmbedder()
    return _embedder


def _get_store() -> DestinationVectorStore:
    global _store
    if _store is None:
        _store = DestinationVectorStore()
    return _store


def retrieve_context(message: str, history: list[dict] | None = None, top_k: int = 6) -> str:
    """Truy xuất ngữ nghĩa các đoạn bài hướng dẫn liên quan nhất (RAG). Câu hỏi được làm giàu
    bằng ngữ cảnh hội thoại và lọc theo tỉnh/thành được nhắc tới (nếu có).
    Trả về chuỗi rỗng nếu vector DB chưa nạp dữ liệu hoặc có lỗi."""
    try:
        store = _get_store()
        if store.count() == 0:
            return ""
        query, provinces = build_retrieval_query(message, history or [])
        where = None
        if provinces:
            where = {"province": provinces[0]} if len(provinces) == 1 else {"province": {"$in": provinces}}
        hits = store.query(_get_embedder().embed_query(query), top_k=top_k, where=where)
        if not hits and where:
            hits = store.query(_get_embedder().embed_query(query), top_k=top_k)
    except Exception:
        return ""

    if not hits:
        return ""

    return (
        "DỮ LIỆU THAM KHẢO (trích từ bài hướng dẫn thật của Travel Assist, truy xuất theo câu hỏi):\n\n"
        + "\n\n---\n\n".join(hit["document"] for hit in hits)
    )
