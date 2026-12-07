import os
from google import genai
from google.genai import types

EMBEDDING_MODEL = os.environ.get("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001")


class GeminiEmbedder:
    """Bọc Gemini Embedding API để sinh vector embedding cho văn bản (dùng cho RAG)."""

    def __init__(self, api_key: str | None = None, model: str | None = None):
        api_key = api_key or os.environ["GOOGLE_API_KEY"]
        self.model = model or EMBEDDING_MODEL
        self.client = genai.Client(api_key=api_key)

    def embed(self, texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
        if not texts:
            return []
        response = self.client.models.embed_content(
            model=self.model,
            contents=texts,
            config=types.EmbedContentConfig(task_type=task_type),
        )
        return [e.values for e in response.embeddings]

    def embed_query(self, text: str) -> list[float]:
        return self.embed([text], task_type="RETRIEVAL_QUERY")[0]
