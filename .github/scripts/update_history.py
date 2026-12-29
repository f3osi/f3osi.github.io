#!/usr/bin/env python3
"""Append the current Lanyard Spotify track to history.json on the data branch."""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

USER_ID = "795078144196870174"
LANYARD = "https://api.lanyard.rest/v1/users/" + USER_ID
HISTORY_PATH = os.environ.get("HISTORY_PATH", "history.json")
MAX_TRACKS = 50
WEEK_MS = 7 * 24 * 60 * 60 * 1000
TRACK_ID = re.compile(r"^[A-Za-z0-9]{8,32}$")
ART_HOST = "i.scdn.co"


def clean(value, limit):
    if not isinstance(value, str):
        return ""
    text = re.sub(r"[\u0000-\u001F\u007F]", "", value)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:limit]


def safe_art(url):
    if not isinstance(url, str) or not url:
        return ""
    if url.startswith("spotify:"):
        url = "https://i.scdn.co/image/" + url[8:]
    if not url.startswith("https://i.scdn.co/"):
        return ""
    return url.split("?", 1)[0]


def load_history():
    try:
        with open(HISTORY_PATH, "r", encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, json.JSONDecodeError):
        data = {}
    tracks = data.get("tracks") if isinstance(data, dict) else None
    if not isinstance(tracks, list):
        tracks = []
    cleaned = []
    for item in tracks:
        parsed = normalize_entry(item)
        if parsed:
            cleaned.append(parsed)
    return cleaned[:MAX_TRACKS]


def normalize_entry(item):
    if not isinstance(item, dict):
        return None
    track_id = item.get("track_id")
    if not isinstance(track_id, str) or not TRACK_ID.match(track_id):
        return None
    song = clean(item.get("song"), 80)
    if not song:
        return None
    started = item.get("started_at")
    try:
        started_at = int(started)
    except (TypeError, ValueError):
        started_at = 0
    if started_at <= 0:
        return None
    return {
        "track_id": track_id,
        "song": song,
        "artist": clean(item.get("artist"), 80),
        "album": clean(item.get("album"), 80),
        "album_art_url": safe_art(item.get("album_art_url")),
        "started_at": started_at,
    }


def fetch_presence():
    req = urllib.request.Request(
        LANYARD,
        headers={"User-Agent": "f3osi-history/1.0", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        payload = json.loads(res.read().decode("utf-8"))
    if not isinstance(payload, dict) or payload.get("success") is not True:
        return None
    data = payload.get("data")
    return data if isinstance(data, dict) else None


def current_track(data):
    if not data:
        return None
    track = data.get("spotify") if isinstance(data.get("spotify"), dict) else None
    if not track:
        activities = data.get("activities") if isinstance(data.get("activities"), list) else []
        for item in activities:
            if not isinstance(item, dict) or int(item.get("type") or 0) != 2:
                continue
            assets = item.get("assets") if isinstance(item.get("assets"), dict) else {}
            stamps = item.get("timestamps") if isinstance(item.get("timestamps"), dict) else {}
            track = {
                "song": item.get("details"),
                "artist": item.get("state"),
                "album": assets.get("large_text"),
                "track_id": item.get("sync_id"),
                "album_art_url": assets.get("large_image"),
                "timestamps": stamps,
            }
            break
    if not track:
        return None
    if data.get("listening_to_spotify") is False and not data.get("spotify"):
        return None
    track_id = track.get("track_id")
    song = clean(track.get("song"), 80)
    if not isinstance(track_id, str) or not TRACK_ID.match(track_id) or not song:
        return None
    stamps = track.get("timestamps") if isinstance(track.get("timestamps"), dict) else {}
    try:
        started_at = int(stamps.get("start") or 0)
    except (TypeError, ValueError):
        started_at = 0
    if started_at <= 0:
        started_at = int(time.time() * 1000)
    return {
        "track_id": track_id,
        "song": song,
        "artist": clean(track.get("artist"), 80),
        "album": clean(track.get("album"), 80),
        "album_art_url": safe_art(track.get("album_art_url")),
        "started_at": started_at,
    }


def week_counts(tracks, now_ms):
    counts = {}
    order = []
    for item in tracks:
        if now_ms - item["started_at"] > WEEK_MS:
            continue
        key = item["track_id"]
        if key not in counts:
            counts[key] = {
                "track_id": key,
                "song": item["song"],
                "artist": item["artist"],
                "album": item["album"],
                "album_art_url": item["album_art_url"],
                "count": 0,
            }
            order.append(key)
        counts[key]["count"] += 1
        counts[key]["song"] = item["song"]
        counts[key]["artist"] = item["artist"]
        counts[key]["album_art_url"] = item["album_art_url"] or counts[key]["album_art_url"]
    ranked = [counts[key] for key in order]
    ranked.sort(key=lambda row: (-row["count"], row["song"]))
    return ranked


def read_payload():
    try:
        with open(HISTORY_PATH, "r", encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def write_history(tracks):
    now_ms = int(time.time() * 1000)
    payload = {
        "updated_at": now_ms,
        "tracks": tracks[:MAX_TRACKS],
        "week": week_counts(tracks, now_ms),
    }
    previous = read_payload()
    if previous.get("tracks") == payload["tracks"] and previous.get("week") == payload["week"]:
        print("history unchanged")
        return previous
    tmp = HISTORY_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    os.replace(tmp, HISTORY_PATH)
    return payload


def main():
    tracks = load_history()
    try:
        presence = fetch_presence()
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError) as err:
        print("lanyard fetch failed:", err, file=sys.stderr)
        return 1
    track = current_track(presence)
    changed = False
    if track:
        last_id = tracks[0]["track_id"] if tracks else ""
        if track["track_id"] != last_id:
            tracks.insert(0, track)
            tracks = tracks[:MAX_TRACKS]
            changed = True
            print("appended", track["track_id"], track["song"])
        else:
            print("same track still playing:", track["track_id"])
    else:
        print("no spotify track right now")
    # Always refresh week window so 7-day counts stay current.
    payload = write_history(tracks)
    if not changed:
        print("history refreshed;", len(payload["tracks"]), "tracks")
    return 0


if __name__ == "__main__":
    sys.exit(main())
