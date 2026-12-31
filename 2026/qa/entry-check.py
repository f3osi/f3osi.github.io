#!/usr/bin/env python3
"""QA-only check: old /2026/ photo entries are kept, and the new items are present.

Never import this from the page. Mamdouh's rule is that the recap itself shows no counts.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NEW_PATH = ROOT / "2026" / "data.json"
PAGE_FILES = [
    ROOT / "2026" / "index.html",
    ROOT / "2026" / "timeline.js",
    ROOT / "2026" / "styles.css",
]
EXCLUDED = "223148"
OLD_REF = "93bd9a2:2026/data.json"

NEW_ITEMS = [
    {
        "id": "Jan 10 clip",
        "match": lambda e: e.get("date") == "2026-01-10" and e.get("clip") == "2026-01-10",
        "people": [],
        "caption": None,
    },
    {
        "id": "Mar 13 Faisal message",
        "match": lambda e: e.get("date") == "2026-03-13" and e.get("stem") == "2026-03-13_faisal-msg",
        "people": ["F3osi", "Faisal"],
        "caption": None,
    },
    {
        "id": "Dec 31 clip",
        "match": lambda e: e.get("date") == "2026-12-31" and e.get("clip") == "2026-12-31",
        "people": [],
        "caption": None,
    },
    {
        "id": "Dec 31 second clip",
        "match": lambda e: e.get("date") == "2026-12-31" and e.get("clip") == "2026-12-31-2",
        "people": ["F3osi"],
        "caption": None,
    },
    {
        "id": "Apr 8 clip",
        "match": lambda e: e.get("date") == "2026-04-08" and e.get("clip") == "2026-04-08",
        "people": [],
        "caption": None,
    },
    {
        "id": "Apr 8 DM photo",
        "match": lambda e: e.get("date") == "2026-04-08" and e.get("stem") == "2026-04-08_dm",
        "people": ["F3osi"],
        "caption": None,
    },
    {
        "id": "Apr 15 birthday clip",
        "match": lambda e: e.get("date") == "2026-04-15" and e.get("clip") == "2026-04-15",
        "people": [],
        "caption": "يوم ميلادي",
    },
    {
        "id": "May 26 Eid screenshots",
        "match": lambda e: e.get("date") == "2026-05-26"
        and e.get("photos")
        == [
            "2026-05-26_eid-1",
            "2026-05-26_eid-2",
            "2026-05-26_eid-3",
            "2026-05-26_eid-4",
        ],
        "people": [],
        "caption": "عيد الأضحى",
    },
    {
        "id": "Jun 6 clip",
        "match": lambda e: e.get("date") == "2026-06-06" and e.get("clip") == "2026-06-06",
        "people": [],
        "caption": None,
    },
    {
        "id": "Jul 13 exam hall photo",
        "match": lambda e: e.get("date") == "2026-07-13" and e.get("stem") == "2026-07-13_exam-hall",
        "people": ["F3osi"],
        "caption": None,
    },
    {
        "id": "Oct 21 Rocket League photo",
        "match": lambda e: e.get("date") == "2026-10-21" and e.get("stem") == "2026-10-21_rocket-league",
        "people": ["F3osi", "Nawaf"],
        "caption": None,
    },
    {
        "id": "Dec 4 clip",
        "match": lambda e: e.get("date") == "2026-12-04" and e.get("clip") == "2026-12-04",
        "people": [],
        "caption": None,
    },
    {
        "id": "Dec 14 tree-planting pair",
        "match": lambda e: e.get("date") == "2026-12-14"
        and e.get("photos")
        == ["2026-12-14_tree-planting-group", "2026-12-14_tree-planting-sapling"],
        "people": [],
        "caption": None,
    },
    {
        "id": "Dec 19 photo",
        "match": lambda e: e.get("date") == "2026-12-19" and e.get("stem") == "2026-12-19_gta6",
        "people": [],
        "caption": None,
    },
    {
        "id": "Dec 25 clip",
        "match": lambda e: e.get("date") == "2026-12-25" and e.get("clip") == "2026-12-25",
        "people": [],
        "caption": None,
    },
]


def stem_from_img(img: str) -> str:
    name = Path(img).name
    name = re.sub(r"\.(webp|avif|jpg|jpeg|png)$", "", name, flags=re.I)
    return re.sub(r"-\d+$", "", name)


def rename_people(people: list[str]) -> list[str]:
    return ["F3osi" if name == "Mamdoh" else name for name in people]


def load_old() -> list[dict]:
    raw = subprocess.check_output(["git", "-C", str(ROOT), "show", OLD_REF])
    return json.loads(raw)["entries"]


def history_has_excluded() -> bool:
    log = subprocess.check_output(
        ["git", "-C", str(ROOT), "log", "--all", "-S", EXCLUDED, "--pretty=format:%H", "--", "2026"],
        text=True,
    )
    return bool(log.strip())


def page_shows_counts() -> list[str]:
    hits = []
    pattern = re.compile(
        r"\b\d+\s+(photos?|moments?|entries|clips?|memories)\b|\b(photo|moment|entry|clip) count\b",
        re.I,
    )
    for path in PAGE_FILES:
        text = path.read_text(encoding="utf-8")
        if pattern.search(text):
            hits.append(str(path.relative_to(ROOT)))
    return hits


def old_avatar_refs() -> list[str]:
    hits = []
    avatar = ROOT / "2026" / "img" / "avatars" / "mamdoh.png"
    if avatar.exists():
        hits.append("2026/img/avatars/mamdoh.png still present")
    for path in (ROOT / "2026").rglob("*"):
        if not path.is_file():
            continue
        if "qa" in path.relative_to(ROOT / "2026").parts:
            continue
        if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".avif", ".mp4", ".woff2"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        if "mamdoh.png" in text or "avatars/mamdoh" in text or re.search(r"\bMamdoh\b", text):
            hits.append(str(path.relative_to(ROOT)))
    return hits


def main() -> int:
    old_entries = load_old()
    new_entries = json.loads(NEW_PATH.read_text(encoding="utf-8"))["entries"]
    errors: list[str] = []

    kept_old = [e for e in old_entries if EXCLUDED not in json.dumps(e)]
    excluded_old = [e for e in old_entries if EXCLUDED in json.dumps(e)]

    new_by_stem = {e.get("stem"): e for e in new_entries if e.get("stem")}
    kept = 0
    for old in kept_old:
        stem = stem_from_img(old["img"])
        found = new_by_stem.get(stem)
        expected_people = rename_people(old.get("people") or [])
        if not found:
            errors.append(f"missing old photo {stem} dated {old['date']}")
            continue
        if found.get("date") != old["date"]:
            errors.append(f"{stem} date {found.get('date')} != {old['date']}")
        if found.get("time") != old.get("time"):
            errors.append(f"{stem} time {found.get('time')} != {old.get('time')}")
        if found.get("people") != expected_people:
            errors.append(f"{stem} people {found.get('people')} != {expected_people}")
        else:
            kept += 1
        media = [
            ROOT / "2026" / "img" / f"{stem}-800.webp",
            ROOT / "2026" / "img" / f"{stem}-1440.webp",
            ROOT / "2026" / "img" / f"{stem}-zoom.webp",
        ]
        missing = [str(p.relative_to(ROOT)) for p in media if not p.exists()]
        if missing:
            errors.append(f"{stem} missing media {missing}")

    if any(EXCLUDED in json.dumps(e) for e in new_entries):
        errors.append(f"{EXCLUDED} is present in the new entry list")

    added = 0
    for item in NEW_ITEMS:
        matches = [e for e in new_entries if item["match"](e)]
        if len(matches) != 1:
            errors.append(f"{item['id']}: expected 1 entry, found {len(matches)}")
            continue
        entry = matches[0]
        if (entry.get("people") or []) != item["people"]:
            errors.append(f"{item['id']}: people {entry.get('people')} != {item['people']}")
        if item["id"] == "Jun 6 clip" and entry.get("audio") is not False:
            errors.append("Jun 6 clip must be marked as having no audio")
        caption = entry.get("caption")
        if caption != item["caption"]:
            errors.append(f"{item['id']}: caption {caption!r} != {item['caption']!r}")
        else:
            added += 1
        stems = []
        if entry.get("stem"):
            stems.append(entry["stem"])
        if entry.get("photos"):
            stems.extend(entry["photos"])
        if entry.get("clip"):
            for suffix in (".mp4", "-poster.webp"):
                media = ROOT / "2026" / "media" / f"{entry['clip']}{suffix}"
                if not media.exists():
                    errors.append(f"{item['id']}: missing {media.relative_to(ROOT)}")
        for stem in stems:
            for suffix in ("-800.webp", "-1440.webp", "-zoom.webp"):
                media = ROOT / "2026" / "img" / f"{stem}{suffix}"
                if not media.exists():
                    errors.append(f"{item['id']}: missing {media.relative_to(ROOT)}")

    dates = [e["date"] for e in new_entries]
    if dates != sorted(dates):
        errors.append("new entries are not in chronological date order")

    # Same-day order: Dec 25 photo with a time stays before the untimed clip.
    dec25 = [e for e in new_entries if e.get("date") == "2026-12-25"]
    if [bool(e.get("clip")) for e in dec25] != [False, True]:
        errors.append("Dec 25 photo and clip are out of order")
    if not new_entries or new_entries[0].get("clip") != "2026-01-10":
        errors.append("Jan 10 clip is not the first timeline entry")
    if len(new_entries) < 2 or new_entries[1].get("stem") != "2026-03-13_faisal-msg":
        errors.append("Mar 13 photo is not the second timeline entry")
    apr8 = [e for e in new_entries if e.get("date") == "2026-04-08"]
    if [e.get("stem") or e.get("clip") for e in apr8] != ["2026-04-08_dm", "2026-04-08"]:
        errors.append("Apr 8 DM photo is not before the April 8 clip")
    dm = next((e for e in apr8 if e.get("stem") == "2026-04-08_dm"), None)
    if not dm or dm.get("time") != "06:34":
        errors.append("Apr 8 DM photo is missing time 06:34")
    jul13 = [e for e in new_entries if e.get("date") == "2026-07-13"]
    if [e.get("stem") for e in jul13] != ["2026-07-13_exam-hall", "2026-07-13_081822"]:
        errors.append("Jul 13 exam hall photo is not before the 08:18 entry")
    exam = next((e for e in jul13 if e.get("stem") == "2026-07-13_exam-hall"), None)
    if not exam or exam.get("time") != "06:00":
        errors.append("Jul 13 exam hall photo is missing time 06:00")
    dec31 = [e for e in new_entries if e.get("date") == "2026-12-31"]
    if [e.get("clip") for e in dec31] != ["2026-12-31", "2026-12-31-2"]:
        errors.append("Dec 31 second clip is not after the juice-shop clip")
    if not new_entries or new_entries[-1].get("clip") != "2026-12-31-2":
        errors.append("Dec 31 second clip is not the last timeline entry")

    count_hits = page_shows_counts()
    if count_hits:
        errors.append("page files mention counts: " + ", ".join(count_hits))

    avatar_hits = old_avatar_refs()
    if avatar_hits:
        errors.append("old avatar remains: " + ", ".join(avatar_hits))

    f3osi = ROOT / "2026" / "img" / "avatars" / "f3osi.webp"
    if not f3osi.exists():
        errors.append("F3osi avatar file is missing")
    timeline = (ROOT / "2026" / "timeline.js").read_text(encoding="utf-8")
    if 'F3osi: "img/avatars/f3osi.webp"' not in timeline:
        errors.append("timeline does not point F3osi at img/avatars/f3osi.webp")

    final_total = len(new_entries)
    expected_total = len(kept_old) + len(NEW_ITEMS)
    if final_total != expected_total:
        errors.append(f"final total {final_total} != kept {len(kept_old)} + added {len(NEW_ITEMS)}")

    print(f"old photo entries kept: {kept}/{len(kept_old)}")
    print(f"excluded from old site: {EXCLUDED} ({'found in git history' if history_has_excluded() else 'not in current old list'}; excluded entries in origin/main list: {len(excluded_old)})")
    print(f"new items added: {added}/{len(NEW_ITEMS)}")
    print(f"final total: {final_total}")
    if errors:
        print("FAIL")
        for err in errors:
            print(" -", err)
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
