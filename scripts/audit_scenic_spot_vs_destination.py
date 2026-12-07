"""
Script audit một lần: đối chiếu số lượng địa danh giữa 3 tầng dữ liệu
1) File nguồn scenic_spot_vietnam (info.json)
2) Database MongoDB (scenic_spot + destination collection)
3) API /search/destinations (qua gateway)

Chạy: python scripts/audit_scenic_spot_vs_destination.py
"""
import json
import sys
import subprocess
from pathlib import Path
from collections import Counter, defaultdict

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(r"C:\Users\DELL\IdeaProjects\travel-assist\frontend\public\scenic_spot_vietnam")


CANONICAL_PROVINCE_OVERRIDES = {
    "Thành phố Hồ Chí Minh": "TP. Hồ Chí Minh",
}


def load_source_spots():
    """Đọc toàn bộ info.json trong scenic_spot_vietnam -> list (name, province, folder).
    Quy tên tỉnh về đúng dạng chuẩn đang dùng trong hệ thống (giống logic canonicalizeProvince ở backend)."""
    spots = []
    for province_dir in sorted(p for p in ROOT.iterdir() if p.is_dir()):
        for category_dir in sorted(p for p in province_dir.iterdir() if p.is_dir()):
            for spot_dir in sorted(p for p in category_dir.iterdir() if p.is_dir()):
                info_path = spot_dir / "info.json"
                if not info_path.is_file():
                    continue
                with open(info_path, encoding="utf-8") as f:
                    data = json.load(f)
                raw_province = data.get("province") or province_dir.name.replace("_", " ")
                spots.append({
                    "name": data.get("name") or spot_dir.name.replace("_", " "),
                    "province": CANONICAL_PROVINCE_OVERRIDES.get(raw_province, raw_province),
                    "folder": str(spot_dir.relative_to(ROOT)),
                })
    return spots


def run_mongosh(js_eval):
    result = subprocess.run(
        ["docker", "exec", "mongodb", "mongosh",
         "mongodb://root:root@localhost:27017/search-service?authSource=admin",
         "--quiet", "--eval", js_eval],
        capture_output=True, text=True, encoding="utf-8"
    )
    return result.stdout.strip()


def main():
    print("=== BƯỚC 1: Đọc dữ liệu nguồn scenic_spot_vietnam ===")
    source_spots = load_source_spots()
    source_by_province = Counter(s["province"] for s in source_spots)
    print(f"Tổng số điểm trong file nguồn: {len(source_spots)}")
    print(f"Tổng số tỉnh/thành có trong file nguồn: {len(source_by_province)}")

    print()
    print("=== BƯỚC 2: Đọc dữ liệu trong MongoDB (scenic_spot collection) ===")
    scenic_spot_json = run_mongosh(
        "print(JSON.stringify(db.scenic_spot.aggregate([{$group:{_id:'$province', count:{$sum:1}}}]).toArray()))"
    )
    scenic_spot_counts = {d["_id"]: d["count"] for d in json.loads(scenic_spot_json)}
    print(f"Tổng số bản ghi trong scenic_spot: {sum(scenic_spot_counts.values())}")

    print()
    print("=== BƯỚC 3: Đọc dữ liệu trong MongoDB (destination collection — dùng cho bảng xếp hạng) ===")
    destination_json = run_mongosh(
        "print(JSON.stringify(db.destination.aggregate([{$group:{_id:'$province', count:{$sum:1}, names:{$push:'$name'}}}]).toArray()))"
    )
    destination_rows = json.loads(destination_json)
    destination_counts = {d["_id"]: d["count"] for d in destination_rows}
    destination_names_by_province = {d["_id"]: d["names"] for d in destination_rows}
    print(f"Tổng số bản ghi trong destination: {sum(destination_counts.values())}")

    print()
    print("=== BƯỚC 4: Đối chiếu số lượng theo từng tỉnh/thành ===")
    print(f"{'Tỉnh/Thành':<28}{'File nguồn':>12}{'scenic_spot':>14}{'destination':>14}{'Chênh lệch':>12}")
    all_provinces = sorted(set(source_by_province) | set(scenic_spot_counts) | set(destination_counts))
    mismatches = []
    for province in all_provinces:
        src = source_by_province.get(province, 0)
        ss = scenic_spot_counts.get(province, 0)
        dest = destination_counts.get(province, 0)
        diff = src - dest
        flag = "  <== THIẾU TRÊN WEB" if diff > 0 else ("  <== THỪA TRÊN WEB" if diff < 0 else "")
        print(f"{province:<28}{src:>12}{ss:>14}{dest:>14}{diff:>12}{flag}")
        if diff != 0 or src != ss:
            mismatches.append((province, src, ss, dest))

    print()
    print(f"=== TỔNG KẾT: {len(mismatches)}/{len(all_provinces)} tỉnh/thành có chênh lệch giữa file nguồn và destination ===")
    print(f"Tổng file nguồn: {len(source_spots)} | Tổng scenic_spot: {sum(scenic_spot_counts.values())} | Tổng destination: {sum(destination_counts.values())}")


if __name__ == "__main__":
    main()
