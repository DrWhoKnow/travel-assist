"""
Script một lần (one-off): chuẩn hóa tên file ảnh trong thư mục scenic_spot_vietnam
về dạng số thứ tự (1.webp, 2.webp, ...) và đồng bộ lại field "filename" trong info.json
của từng điểm du lịch cho khớp.

Chạy: python scripts/rename_scenic_spot_images.py [đường_dẫn_thư_mục_gốc]
Nếu không truyền tham số, dùng đường dẫn mặc định bên dưới.
"""

import json
import sys
from pathlib import Path

from PIL import Image

# Đảm bảo in ra console đúng UTF-8 (tránh lỗi encode trên Windows console mặc định cp1252)
sys.stdout.reconfigure(encoding="utf-8")

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
DEFAULT_ROOT = r"C:\Users\DELL\IdeaProjects\travel-assist\frontend\public\scenic_spot_vietnam"


def list_real_images(spot_dir: Path):
    """Lấy danh sách file ảnh thật trong thư mục, sắp xếp theo tên hiện tại để đổi tên ổn định."""
    return sorted(
        p for p in spot_dir.iterdir()
        if p.is_file() and p.suffix.lower() in VALID_EXTENSIONS
    )


def rename_images_to_numeric(spot_dir: Path, images):
    """Chuyển đổi và đổi tên ảnh thành 1.webp, 2.webp, ..."""
    if not images:
        return []

    temp_names = []
    for idx, old_path in enumerate(images):
        temp_path = spot_dir / f"__tmp_rename_{idx}__"
        old_path.rename(temp_path)
        temp_names.append(temp_path)

    new_names = []
    for idx, temp_path in enumerate(temp_names, start=1):
        new_path = spot_dir / f"{idx}.webp"
        with Image.open(temp_path) as image:
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
            image.save(new_path, "WEBP", quality=82, method=6)
        temp_path.unlink()
        new_names.append(new_path)

    return new_names


def update_info_json(info_path: Path, new_filenames):
    """Đồng bộ lại field 'images[].filename' trong info.json theo tên file mới."""
    with open(info_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    old_images = data.get("images") or []

    if new_filenames:
        # Có ảnh thật: rebuild danh sách images đúng theo số lượng file thật hiện có,
        # giữ lại metadata cũ (source_url/license/author) theo đúng vị trí nếu còn, còn dư thì để null.
        rebuilt = []
        for idx, filename in enumerate(new_filenames):
            old_entry = old_images[idx] if idx < len(old_images) else {}
            rebuilt.append({
                "filename": filename,
                "source_url": old_entry.get("source_url"),
                "license": old_entry.get("license"),
                "author": old_entry.get("author"),
            })
        data["images"] = rebuilt
    else:
        # Chưa có ảnh thật: vẫn chuẩn hóa tên file dự kiến trong json thành 1.webp, 2.webp,...
        # để sau này chỉ cần thả ảnh vào đúng tên là khớp, không cần sửa json lại.
        for idx, entry in enumerate(old_images, start=1):
            entry["filename"] = f"{idx}.webp"

    with open(info_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main():
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(DEFAULT_ROOT)
    if not root.is_dir():
        print(f"Không tìm thấy thư mục gốc: {root}")
        sys.exit(1)

    total_spots = 0
    renamed_spots = 0
    normalized_json_only = 0
    skipped_no_info = 0

    # Cấp 1: tỉnh, cấp 2: loại hình, cấp 3: điểm du lịch
    for province_dir in sorted(p for p in root.iterdir() if p.is_dir()):
        for category_dir in sorted(p for p in province_dir.iterdir() if p.is_dir()):
            for spot_dir in sorted(p for p in category_dir.iterdir() if p.is_dir()):
                total_spots += 1
                info_path = spot_dir / "info.json"
                if not info_path.is_file():
                    skipped_no_info += 1
                    print(f"[BỎ QUA] Không có info.json: {spot_dir}")
                    continue

                images = list_real_images(spot_dir)
                # Nếu ảnh đã đúng tên số thứ tự rồi thì không cần đổi tên file, chỉ cần đồng bộ json
                already_numeric = [p.name for p in images] == [f"{i}.webp" for i in range(1, len(images) + 1)]

                if images and not already_numeric:
                    new_paths = rename_images_to_numeric(spot_dir, images)
                    renamed_spots += 1
                else:
                    new_paths = images

                new_filenames = [p.name for p in new_paths]
                update_info_json(info_path, new_filenames)
                if not images:
                    normalized_json_only += 1

    print()
    print("=== Hoàn tất chuẩn hóa tên ảnh scenic_spot_vietnam ===")
    print(f"Tổng số điểm du lịch quét: {total_spots}")
    print(f"Số điểm đã đổi tên ảnh thật: {renamed_spots}")
    print(f"Số điểm chưa có ảnh (chỉ chuẩn hóa tên dự kiến trong json): {normalized_json_only}")
    print(f"Số điểm bị bỏ qua (thiếu info.json): {skipped_no_info}")


if __name__ == "__main__":
    main()
