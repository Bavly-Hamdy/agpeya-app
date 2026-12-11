#!/usr/bin/env python3
"""OCR للجزء العلوي من كل صورة (العنوان + أول سطور المزمور) بدقة أعلى.

الغرض: تحديد أي مزمور في الصورة، مش استخراج نص. بيكتب ملف لكل صورة في
/tmp/hdr2/<name>.txt وبيتخطى اللي اتعمل قبل كده.
"""
import glob
import os
import subprocess
import sys
import time

from PIL import Image

OUT = "/tmp/hdr2"
os.makedirs(OUT, exist_ok=True)
budget = float(sys.argv[1]) if len(sys.argv) > 1 else 100.0

files = sorted(glob.glob("/downloads/image-*.jpg"))
started = time.time()
done = skipped = 0
for path in files:
    name = os.path.basename(path)[:-4]
    target = os.path.join(OUT, name + ".txt")
    if os.path.exists(target):
        skipped += 1
        continue
    if time.time() - started > budget:
        break
    try:
        im = Image.open(path)
        w, h = im.size
        crop = im.crop((0, 0, w, int(h * 0.45))).resize((w * 2, int(h * 0.45) * 2))
        tmp = "/tmp/_crop.png"
        crop.save(tmp)
        res = subprocess.run(
            ["tesseract", tmp, "stdout", "-l", "ara", "--psm", "6",
             "--tessdata-dir", os.path.expanduser("~/tessdata")],
            capture_output=True, text=True, timeout=20,
        )
        open(target, "w", encoding="utf-8").write(res.stdout)
        done += 1
    except Exception as exc:  # noqa: BLE001
        open(target, "w", encoding="utf-8").write("")
        done += 1
        print("err", name, exc, file=sys.stderr)

total = len(files)
print(f"done={done} skipped={skipped} total={total} remaining={total - done - skipped}")
