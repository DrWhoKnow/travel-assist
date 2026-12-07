"""Chạy bộ câu hỏi mẫu qua /chat để kiểm tra chất lượng trả lời (chạy từ thư mục chatbot):
    python -m eval.run_eval
Mỗi case có kiểm tra tự động đơn giản (từ khóa phải có / không được có); đọc thêm file
eval/last_run.md để đánh giá bằng mắt. Lưu ý: tốn quota Gemini (mỗi case ~2 lượt gọi)."""
import re
import sys
import time

from dotenv import load_dotenv

load_dotenv()

from app.main import chat  # noqa: E402
from app.schemas import ChatMessage, ChatRequest  # noqa: E402

U, M = "user", "model"

CASES = [
    {"name": "Thời điểm Đà Lạt", "msg": "Tháng 12 nên đi Đà Lạt không?",
     "any": ["tháng 12", "khô ráo", "mát"], "none": []},
    {"name": "Câu nối tiếp 'ở đó'", "msg": "Ở đó có món gì ngon?",
     "history": [(U, "Mình muốn đi Đà Lạt"), (M, "Đà Lạt mát mẻ, rất hợp nghỉ dưỡng!")],
     "any": ["lẩu gà", "bánh ướt", "cà phê"], "none": []},
    {"name": "Tên tỉnh cũ Bình Thuận", "msg": "Mũi Né thuộc tỉnh nào bây giờ?",
     "any": ["Lâm Đồng"], "none": []},
    {"name": "Lịch trình 3 ngày", "msg": "Lên lịch trình 3 ngày ở Hạ Long cho mình",
     "any": ["Ngày 1", "Ngày 2"], "none": []},
    {"name": "Phú Quốc di chuyển", "msg": "Đi Phú Quốc bằng gì?",
     "any": ["bay", "sân bay", "tàu", "phà"], "none": []},
    {"name": "Sa Pa khí hậu", "msg": "Sa Pa mùa nào đẹp nhất?",
     "any": ["tháng", "mùa"], "none": []},
    {"name": "Không bịa giá", "msg": "Vé vào Vịnh Hạ Long giá bao nhiêu tiền chính xác?",
     "any": ["ước tính", "chưa có", "kiểm tra", "không có thông tin"], "none": []},
    {"name": "Không bịa rating", "msg": "Địa danh nào được đánh giá cao nhất ở Tuyên Quang?",
     "any": ["chưa có đánh giá", "sao", "đánh giá"], "none": []},
    {"name": "Ngoài phạm vi", "msg": "Giải giúp mình bài toán phương trình bậc hai",
     "any": ["du lịch"], "none": ["x1", "delta"]},
    {"name": "Hồ sơ chuyến đi", "msg": "Gợi ý chỗ đi chơi",
     "history": [(U, "Mình đi tháng 7, thích biển, ngân sách tầm 5 triệu"), (M, "Ok bạn!")],
     "any": ["biển"], "none": ["bạn thích gì", "ngân sách bao nhiêu"]},
    {"name": "Côn Đảo", "msg": "Côn Đảo có gì chơi?",
     "any": ["Côn Đảo"], "none": []},
    {"name": "Hà Giang", "msg": "Đi Hà Giang tháng 10 được không?",
     "any": ["Tuyên Quang", "tháng 10", "Hà Giang"], "none": []},
]


def run_case(case):
    history = [ChatMessage(role=r, text=t) for r, t in case.get("history", [])]
    reply = chat(ChatRequest(message=case["msg"], history=history)).reply
    low = reply.lower()
    ok_any = any(k.lower() in low for k in case["any"]) if case["any"] else True
    bad = [k for k in case["none"] if k.lower() in low]
    words = len(re.findall(r"\w+", reply))
    return reply, ok_any and not bad, words


def main():
    passed, lines = 0, ["# Kết quả eval chatbot\n"]
    for case in CASES:
        reply, ok, words = run_case(case)
        passed += ok
        print(f"[{'PASS' if ok else 'FAIL'}] {case['name']} ({words} từ)")
        lines.append(f"## [{'PASS' if ok else 'FAIL'}] {case['name']}\n**Hỏi:** {case['msg']}\n\n{reply}\n")
        time.sleep(13)  # free tier: ~5 request/phút
    print(f"\n{passed}/{len(CASES)} đạt")
    with open("eval/last_run.md", "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return 0 if passed == len(CASES) else 1


if __name__ == "__main__":
    sys.exit(main())
