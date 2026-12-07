import os
import chromadb

CHROMA_DIR = os.environ.get("CHROMA_DB_DIR", os.path.join(os.path.dirname(__file__), "chroma_db"))
COLLECTION_NAME = "guides"


class DestinationVectorStore:
    """CSDL vector (Chroma) lưu embedding các đoạn bài hướng dẫn tỉnh/địa danh (RAG)."""

    def __init__(self, persist_dir: str | None = None):
        self._client = chromadb.PersistentClient(path=persist_dir or CHROMA_DIR)
        self._collection = self._client.get_or_create_collection(COLLECTION_NAME)

    def reset(self):
        self._client.delete_collection(COLLECTION_NAME)
        self._collection = self._client.get_or_create_collection(COLLECTION_NAME)

    def count(self) -> int:
        return self._collection.count()

    def upsert(self, ids: list[str], embeddings: list[list[float]], documents: list[str], metadatas: list[dict]):
        self._collection.upsert(ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas)

    def query(self, query_embedding: list[float], top_k: int = 5, where: dict | None = None) -> list[dict]:
        if self.count() == 0:
            return []
        kwargs = {"query_embeddings": [query_embedding], "n_results": min(top_k, self.count())}
        if where:
            kwargs["where"] = where
        result = self._collection.query(**kwargs)
        hits = []
        for doc, metadata, distance in zip(result["documents"][0], result["metadatas"][0], result["distances"][0]):
            hits.append({"document": doc, "metadata": metadata, "distance": distance})
        return hits
