import os
import requests

SEARCH_SERVICE_URL = os.environ.get("SEARCH_SERVICE_URL", "http://localhost:8086/search")


def get_ranking_context() -> str:
    """Fetch live destination rankings from search-service for grounding chatbot replies.
    Returns an empty string if the service is unreachable so chat still works without it.
    """
    try:
        response = requests.get(f"{SEARCH_SERVICE_URL}/destinations", timeout=3)
        response.raise_for_status()
        destinations = response.json().get("result", [])
    except Exception:
        return ""

    if not destinations:
        return ""

    lines = []
    for d in destinations:
        province = d.get("province") or "chưa rõ tỉnh/thành"
        address = f", {d['address']}" if d.get("address") else ""
        lines.append(
            f"- {d['name']} ({d['tag']}) - {province}{address}: "
            f"{d['averageRating']}/5 sao, {d['ratingCount']} lượt đánh giá"
        )
    return (
        "Danh sách địa danh du lịch theo tỉnh/thành (dữ liệu thật từ Travel Assist, "
        "dùng để gợi ý và xây lịch trình theo đúng tỉnh/thành người dùng hỏi):\n"
        + "\n".join(lines)
    )
