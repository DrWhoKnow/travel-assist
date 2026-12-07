import re
import unicodedata

PROVINCES = [
    "An Giang", "Bắc Ninh", "Cao Bằng", "Cà Mau", "Cần Thơ", "Gia Lai", "Huế", "Hà Nội", "Hà Tĩnh",
    "Hưng Yên", "Hải Phòng", "Khánh Hòa", "Lai Châu", "Lào Cai", "Lâm Đồng", "Lạng Sơn", "Nghệ An",
    "Ninh Bình", "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "TP. Hồ Chí Minh",
    "Thanh Hóa", "Thái Nguyên", "Tuyên Quang", "Tây Ninh", "Vĩnh Long", "Điện Biên", "Đà Nẵng",
    "Đắk Lắk", "Đồng Nai", "Đồng Tháp",
]

# Tên địa danh/tỉnh cũ -> đơn vị 34 tỉnh/thành hiện tại (chỉ các trường hợp chắc chắn).
ALIASES = {
    "Đà Lạt": "Lâm Đồng", "Phan Thiết": "Lâm Đồng", "Mũi Né": "Lâm Đồng", "Bình Thuận": "Lâm Đồng",
    "Đắk Nông": "Lâm Đồng", "Hà Giang": "Tuyên Quang", "Phú Quốc": "An Giang", "Kiên Giang": "An Giang",
    "Mai Châu": "Phú Thọ", "Hòa Bình": "Phú Thọ", "Vĩnh Phúc": "Phú Thọ", "Hạ Long": "Quảng Ninh",
    "Sa Pa": "Lào Cai", "Sapa": "Lào Cai", "Yên Bái": "Lào Cai", "Côn Đảo": "TP. Hồ Chí Minh",
    "Sài Gòn": "TP. Hồ Chí Minh", "Hồ Chí Minh": "TP. Hồ Chí Minh", "Nha Trang": "Khánh Hòa",
    "Hội An": "Đà Nẵng", "Huế": "Huế",
}


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFD", text.replace("đ", "d").replace("Đ", "D"))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


_LOOKUP = {normalize(p): p for p in PROVINCES}
_LOOKUP.update({normalize(alias): province for alias, province in ALIASES.items()})
# tên dài trước để "ho chi minh" không bị nuốt bởi tên ngắn hơn
_PATTERNS = [(re.compile(rf"\b{re.escape(k)}\b"), v) for k, v in sorted(_LOOKUP.items(), key=lambda kv: -len(kv[0]))]


def detect_provinces(text: str) -> list[str]:
    norm = normalize(text)
    found = []
    for pattern, province in _PATTERNS:
        if pattern.search(norm) and province not in found:
            found.append(province)
    return found


def build_retrieval_query(message: str, history: list[dict]) -> tuple[str, list[str]]:
    """Trả về (câu truy vấn đã làm giàu ngữ cảnh, danh sách tỉnh để lọc).
    Câu hỏi nối tiếp như "ăn gì ở đó?" được bổ sung tỉnh/ chủ đề từ các lượt gần nhất."""
    provinces = detect_provinces(message)
    recent = history[-4:]
    if not provinces:
        for turn in reversed(recent):
            provinces = detect_provinces(turn["text"])
            if provinces:
                break
    query = message
    if provinces and not detect_provinces(message):
        query = f"{', '.join(provinces)}: {message}"
    last_user = next((t["text"] for t in reversed(recent) if t["role"] == "user"), "")
    if len(message) < 30 and last_user:
        query = f"{last_user} {query}"
    return query, provinces


# Địa danh có trang bài viết riêng: tên -> (tỉnh, slug thư mục) — khớp SUB_DESTINATIONS ở frontend.
SPOT_PAGES = {
    "Đà Lạt": ("Lâm Đồng", "DaLat"), "Phú Quốc": ("An Giang", "Phú Quốc"), "Hạ Long": ("Quảng Ninh", "HaLong"),
    "Sa Pa": ("Lào Cai", "SaPa"), "Sapa": ("Lào Cai", "SaPa"), "Mai Châu": ("Phú Thọ", "MaiChau"),
    "Hà Giang": ("Tuyên Quang", "HaGiang"), "Côn Đảo": ("TP. Hồ Chí Minh", "ConDao"),
}
_SPOT_PATTERNS = [(re.compile(r"\b" + re.escape(normalize(k)) + r"\b"), k, v) for k, v in SPOT_PAGES.items()]


def detect_places(text: str) -> list[dict]:
    """Các trang bài viết (địa danh con trước, rồi tỉnh/thành) được nhắc trong văn bản."""
    norm = normalize(text)
    places, covered = [], set()
    for pattern, name, (province, slug) in _SPOT_PATTERNS:
        if pattern.search(norm) and (province, slug) not in covered:
            covered.add((province, slug))
            places.append({"title": name, "province": province, "slug": slug})
    spot_provinces = {p["province"] for p in places}
    for province in detect_provinces(text):
        if province not in spot_provinces:
            places.append({"title": province, "province": province, "slug": None})
    return places


_NAV_PATTERN = re.compile(
    r"\b(chi duong|duong di|dan duong|dua toi den|dua minh den|cach di den|lam sao de den|google map|navigate|directions?)\b"
)


def is_navigation_request(message: str) -> bool:
    return bool(_NAV_PATTERN.search(normalize(message)))


def place_query(place: dict) -> str:
    """Chuỗi địa chỉ đủ rõ để Google Maps tìm đúng (địa danh + tỉnh/thành + Việt Nam)."""
    if place.get("slug") and place["title"] != place["province"]:
        return f"{place['title']}, {place['province']}, Việt Nam"
    return f"{place['province']}, Việt Nam"


def _clean_place_text(text: str) -> str:
    return re.sub(r"[\[\]()\r\n]+", " ", text).strip()


def resolve_navigation_target(message: str, history: list[dict], current_place=None):
    """Trả về (đích, None) khi xác định được duy nhất một địa điểm, hoặc (None, câu hỏi làm rõ).
    Thứ tự ưu tiên: địa danh nêu trong câu hỏi > trang đang xem > địa danh vừa nhắc trong hội thoại."""
    in_message = detect_places(message)
    if len(in_message) == 1:
        place = in_message[0]
        return {"name": place["title"], "query": place_query(place)}, None
    if len(in_message) > 1:
        names = " hay ".join(p["title"] for p in in_message[:3])
        return None, f"Bạn muốn chỉ đường đến địa điểm nào: {names}?"
    if current_place is not None:
        name, query = _clean_place_text(current_place.name), _clean_place_text(current_place.query)
        if name and query:
            return {"name": name, "query": query}, None
    # Lượt người dùng gần nhất có nhắc địa danh, rồi mới đến các câu trả lời của bot.
    for roles in (("user",), ("model",)):
        for turn in reversed(history[-6:]):
            if turn["role"] not in roles:
                continue
            places = detect_places(turn["text"])
            if len(places) == 1:
                return {"name": places[0]["title"], "query": place_query(places[0])}, None
            if len(places) > 1:
                names = " hay ".join(p["title"] for p in places[:3])
                return None, f"Bạn muốn chỉ đường đến địa điểm nào: {names}?"
    return None, 'Bạn muốn chỉ đường đến đâu? Hãy cho mình tên địa điểm, ví dụ: "Chỉ đường đến Đà Lạt".'


def find_article_places(message: str, history: list[dict], limit: int = 3) -> list[dict]:
    """Địa danh người dùng đang hỏi: ưu tiên câu hiện tại, nếu không có thì lấy từ vài lượt gần nhất."""
    places = detect_places(message)
    if not places:
        for turn in reversed(history[-4:]):
            places = detect_places(turn["text"])
            if places:
                break
    return places[:limit]
