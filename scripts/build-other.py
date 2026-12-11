#!/usr/bin/env python3
"""يبني hours/other.json («صلوات أخرى») من النسخ اللي في bench/other/.

النصوص منقولة حرفيًا من صفحات الطبعة اللي بافلي بعتها. الترتيب هو ترتيب
الفهرس الرسمي (١٢ صلاة)، مش ترتيب مخترع.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
BENCH = ROOT / "bench" / "other"
HOURS = ROOT / "src" / "core" / "agpeya" / "hours"

meta = json.loads((HOURS / "prime.json").read_text(encoding="utf-8"))["meta"]

prayers = []
for name in ["01-03.json", "04-05.json", "06-07.json", "08-09.json", "10-11.json", "12.json"]:
    prayers.extend(json.loads((BENCH / name).read_text(encoding="utf-8")))
prayers.sort(key=lambda p: p["n"])
assert [p["n"] for p in prayers] == list(range(1, 13)), [p["n"] for p in prayers]

sections = []
total_paras = 0
for p in prayers:
    chunks = [c.strip() for c in p["body"].split("\n\n") if c.strip()]
    total_paras += len(chunks)
    sections.append(
        {
            "id": "other-%02d" % p["n"],
            "kind": "prayer",
            "title": {"ar": p["title"], "en": None},
            "sourceId": "user-edition",
            "paragraphs": [{"type": "prayer", "ar": c, "en": None} for c in chunks],
        }
    )

doc = {
    "meta": meta,
    "hours": [
        {
            "id": "other",
            "order": 9,
            "name": {"ar": "صلوات أخرى", "en": "Other Prayers"},
            "time": {"ar": "صلوات متنوعة", "en": "Various prayers"},
            "theme": {
                "ar": "صلوات قصيرة للتوبة والاعتراف والتناول وقبل الأكل وبعده، وطلب مشورة الله.",
                "en": "Short prayers for repentance, confession, communion, before and after meals, and seeking God's counsel.",
            },
            "sections": sections,
        }
    ],
}

(HOURS / "other.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

catalog_path = ROOT / "src" / "core" / "agpeya" / "catalog.json"
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
catalog["hours"] = [h for h in catalog["hours"] if h["id"] != "other"]
catalog["hours"].append(
    {
        "id": "other",
        "order": 9,
        "name": {"ar": "صلوات أخرى", "en": "Other Prayers"},
        "time": {"ar": "صلوات متنوعة", "en": "Various prayers"},
        "theme": {
            "ar": "صلوات قصيرة للتوبة والاعتراف والتناول وقبل الأكل وبعده، وطلب مشورة الله.",
            "en": "Short prayers for repentance, confession, communion, before and after meals, and seeking God's counsel.",
        },
        "sectionCount": len(sections),
        "paragraphCount": total_paras,
    }
)
catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

print("sections:", len(sections), "paragraphs:", total_paras)
for s in sections:
    print(" ", s["id"], s["title"]["ar"], "| paras", len(s["paragraphs"]))
