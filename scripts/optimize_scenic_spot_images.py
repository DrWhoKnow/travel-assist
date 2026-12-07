import json
import sys
import os
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.join(os.path.dirname(__file__), "..", "frontend", "public", "scenic_spot_vietnam")
MAX_DIM = 1280
WEBP_QUALITY = 82

total_before = 0
total_after = 0
count = 0

for dirpath, _dirnames, filenames in os.walk(ROOT):
    for filename in filenames:
        if not filename.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            continue
        source_path = os.path.join(dirpath, filename)
        webp_path = os.path.splitext(source_path)[0] + ".webp"
        if source_path != webp_path and os.path.exists(webp_path):
            raise FileExistsError(f"Không thể chuyển đổi vì đã tồn tại: {webp_path}")
        before = os.path.getsize(source_path)

        with Image.open(source_path) as img:
            img = img.convert("RGBA" if "A" in img.getbands() else "RGB")
            width, height = img.size
            if max(width, height) > MAX_DIM:
                scale = MAX_DIM / max(width, height)
                img = img.resize((int(width * scale), int(height * scale)), Image.LANCZOS)
            temporary_path = webp_path + ".tmp"
            img.save(temporary_path, "WEBP", quality=WEBP_QUALITY, method=6)

        os.replace(temporary_path, webp_path)
        if source_path != webp_path:
            os.remove(source_path)

            info_path = os.path.join(dirpath, "info.json")
            if os.path.isfile(info_path):
                with open(info_path, "r", encoding="utf-8") as file:
                    info = json.load(file)
                for entry in info.get("images") or []:
                    if entry.get("filename") == filename:
                        entry["filename"] = os.path.basename(webp_path)
                with open(info_path, "w", encoding="utf-8") as file:
                    json.dump(info, file, ensure_ascii=False, indent=2)
                    file.write("\n")

        after = os.path.getsize(webp_path)
        total_before += before
        total_after += after
        count += 1
        print(f"{filename} -> {os.path.basename(webp_path)}: {before/1024:.0f}KB -> {after/1024:.0f}KB")

print(f"\nTong: {count} anh, {total_before/1024/1024:.2f}MB -> {total_after/1024/1024:.2f}MB")
