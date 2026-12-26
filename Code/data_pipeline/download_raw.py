"""Tải và chuẩn bị 72 tệp gốc độc lập (12 tệp x 6 loại) vào Code/sandbox/raw/.

Ghi đầy đủ siêu dữ liệu nguồn, URL, giấy phép, ngày tải, kích thước, SHA-256
và ghi chú thay thế vào Code/sandbox/raw_sources.csv.
"""

from __future__ import annotations

import bz2
import csv
import hashlib
import os
import re
import shutil
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable
from urllib.parse import quote

import httpx
import yaml

ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT / "Code" / "config.yaml"

USER_AGENT = "DT083-Repro/1.0 (academic research; contact: student-project)"

# Danh sách 66 Gutenberg book ID độc lập cỡ lớn (Public Domain)
GUTENBERG_IDS = [
    100, 2600, 135, 10, 145, 1184, 28054, 1399, 2701, 4300,
    996, 1250, 2554, 1400, 766, 98, 1342, 1661, 345, 84,
    74, 76, 174, 219, 1080, 1232, 3207, 45, 55, 120,
    140, 244, 36, 35, 5200, 1952, 205, 16, 11, 12,
    2814, 158, 161, 1260, 768, 2591, 2680, 408, 1023, 580,
    967, 730, 786, 821, 917, 139, 1259, 2641, 4363, 1998,
    2148, 3600, 4217, 514, 1727, 6130, 8800, 2000, 16328, 3296,
]

RAW_COLUMNS = [
    "source_id",
    "file_type",
    "local_path",
    "source_name",
    "source_url",
    "license",
    "download_date",
    "size_bytes",
    "sha256",
    "substitution_note",
]


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def bz2_size(data: bytes) -> int:
    return len(bz2.compress(data, compresslevel=9))


def today_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def fetch_with_retry(
    client: httpx.Client,
    url: str,
    max_retries: int = 3,
    min_bytes: int = 1,
    max_bytes: int | None = None,
) -> bytes | None:
    for attempt in range(1, max_retries + 1):
        try:
            with client.stream("GET", url) as resp:
                if resp.status_code == 404 or resp.status_code == 403:
                    return None
                if resp.status_code == 429:
                    wait = 2.0 * attempt
                    time.sleep(wait)
                    continue
                resp.raise_for_status()
                cl = resp.headers.get("content-length")
                if cl and cl.isdigit():
                    size_hdr = int(cl)
                    if size_hdr < min_bytes:
                        return None
                    if max_bytes is not None and size_hdr > max_bytes:
                        return None
                chunks = []
                total = 0
                for chunk in resp.iter_bytes(chunk_size=1 << 17):
                    total += len(chunk)
                    if max_bytes is not None and total > max_bytes:
                        return None
                    chunks.append(chunk)
                if total < min_bytes:
                    return None
                return b"".join(chunks)
        except Exception as exc:
            print(f"    [retry {attempt}/{max_retries}] {url}: {exc}", flush=True)
            time.sleep(1.5 * attempt)
    return None


def prepare_bin(
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Sao chép READ-ONLY 12 tệp DLL từ %SystemRoot%\\System32."""
    print("\n[1/6] Preparing BIN (Windows System32 DLL, read-only copy)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    sys32 = Path(os.environ.get("SystemRoot", r"C:\Windows")) / "System32"
    candidates = sorted(
        (p for p in sys32.glob("*.dll") if 4_000_000 <= p.stat().st_size <= 12_000_000),
        key=lambda p: p.name.lower(),
    )
    records: list[dict] = []
    # Resume existing valid entries
    used_names: set[str] = set()
    for i in range(1, count + 1):
        sid = f"bin_{i:02d}"
        dest = out_dir / f"{sid}.dll"
        if sid in existing and dest.exists():
            rec = existing[sid]
            records.append(rec)
            m = re.search(r"local://System32/(.+)$", rec["source_url"])
            if m:
                used_names.add(m.group(1).lower())

    idx = len(records) + 1
    for p in candidates:
        if len(records) >= count:
            break
        if p.name.lower() in used_names:
            continue
        try:
            data = p.read_bytes()
        except OSError:
            continue
        if bz2_size(data) < min_bz2:
            continue
        sid = f"bin_{idx:02d}"
        dest = out_dir / f"{sid}.dll"
        shutil.copyfile(p, dest)
        h = sha256_file(dest)
        rec = {
            "source_id": sid,
            "file_type": "bin",
            "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
            "source_name": "Windows System32 DLL",
            "source_url": f"local://System32/{p.name}",
            "license": "Microsoft Windows System Binary (local read-only copy, academic use)",
            "download_date": today_iso(),
            "size_bytes": str(dest.stat().st_size),
            "sha256": h,
            "substitution_note": "None (khop Bang 2: %SystemRoot%\\System32)",
        }
        records.append(rec)
        used_names.add(p.name.lower())
        print(f"  + {sid} <- {p.name} ({len(data)/1e6:.2f} MB)", flush=True)
        idx += 1

    if len(records) < count:
        raise RuntimeError(f"Only prepared {len(records)}/{count} bin files.")
    return records


def prepare_txt(
    client: httpx.Client,
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Tải sách Project Gutenberg độc lập và ghép không chồng lấn thành 12 tệp txt."""
    print("\n[2/6] Preparing TXT (Project Gutenberg)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    used_book_ids: set[str] = set()
    for i in range(1, count + 1):
        sid = f"txt_{i:02d}"
        dest = out_dir / f"{sid}.txt"
        if sid in existing and dest.exists() and dest.stat().st_size >= 4_000_000:
            rec = existing[sid]
            records.append(rec)
            used_book_ids.update(re.findall(r"epub/(\d+)/", rec["source_url"]))

    if len(records) >= count:
        print(f"  Reused {len(records)} existing txt files.", flush=True)
        return records

    book_iter = iter(GUTENBERG_IDS)
    idx = len(records) + 1
    while len(records) < count:
        buf = bytearray()
        group_ids: list[str] = []
        exhausted = False
        while bz2_size(bytes(buf)) < min_bz2:
            try:
                gid = str(next(book_iter))
            except StopIteration:
                exhausted = True
                break
            if gid in used_book_ids:
                continue
            url = f"https://www.gutenberg.org/cache/epub/{gid}/pg{gid}.txt"
            data = fetch_with_retry(client, url, max_retries=2, min_bytes=50_000, max_bytes=12_000_000)
            if not data:
                continue
            used_book_ids.add(gid)
            group_ids.append(gid)
            buf.extend(b"\n\n")
            buf.extend(data)
            print(f"    fetched pg{gid}.txt ({len(data)/1e6:.2f} MB), group raw={len(buf)/1e6:.2f} MB", flush=True)
            time.sleep(0.15)
        if exhausted and bz2_size(bytes(buf)) < min_bz2:
            raise RuntimeError(f"Exhausted Gutenberg IDs at txt_{idx:02d} ({len(records)}/{count}).")
        sid = f"txt_{idx:02d}"
        dest = out_dir / f"{sid}.txt"
        dest.write_bytes(bytes(buf))
        h = sha256_file(dest)
        urls = ";".join(f"https://www.gutenberg.org/cache/epub/{g}/pg{g}.txt" for g in group_ids)
        bsz = bz2_size(bytes(buf))
        rec = {
            "source_id": sid,
            "file_type": "txt",
            "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
            "source_name": "Project Gutenberg",
            "source_url": urls,
            "license": "Public Domain / Project Gutenberg License",
            "download_date": today_iso(),
            "size_bytes": str(len(buf)),
            "sha256": h,
            "substitution_note": (
                "Khop Bang 2 (Project Gutenberg); ghep nhieu tac pham doc lap khong trung "
                "vao moi tep nguon (~5-6 MB) de ban nen BZIP2 dat >= 1024 KB."
            ),
        }
        records.append(rec)
        print(f"  + {sid} <- pg[{','.join(group_ids)}] raw={len(buf)/1e6:.2f} MB, bz2={bsz/1e6:.2f} MB", flush=True)
        idx += 1
    return records


def prepare_pdf(
    client: httpx.Client,
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Tải 12 bài PDF >= 2.2 MB từ arXiv.org (cs.CV)."""
    print("\n[3/6] Preparing PDF (arXiv.org e-Print Archive)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    used_urls: set[str] = set()
    for i in range(1, count + 1):
        sid = f"pdf_{i:02d}"
        dest = out_dir / f"{sid}.pdf"
        if sid in existing and dest.exists() and dest.stat().st_size >= 2_000_000:
            records.append(existing[sid])
            used_urls.add(existing[sid]["source_url"])

    if len(records) >= count:
        print(f"  Reused {len(records)} existing pdf files.", flush=True)
        return records

    api_url = "https://export.arxiv.org/api/query?search_query=cat:cs.CV&start=0&max_results=80"
    resp = client.get(api_url)
    resp.raise_for_status()
    arx_ids = re.findall(r"<id>http://arxiv\.org/abs/([^<]+)</id>", resp.text)
    # Deduplicate preserving order
    seen: set[str] = set()
    unique_ids = []
    for aid in arx_ids:
        if aid not in seen:
            seen.add(aid)
            unique_ids.append(aid)

    idx = len(records) + 1
    for aid in unique_ids:
        if len(records) >= count:
            break
        url = f"https://arxiv.org/pdf/{aid}.pdf"
        if url in used_urls:
            continue
        data = fetch_with_retry(client, url, max_retries=2, min_bytes=2_200_000, max_bytes=12_000_000)
        if not data or not data.startswith(b"%PDF-"):
            continue
        bsz = bz2_size(data)
        if bsz < min_bz2:
            continue
        sid = f"pdf_{idx:02d}"
        dest = out_dir / f"{sid}.pdf"
        dest.write_bytes(data)
        rec = {
            "source_id": sid,
            "file_type": "pdf",
            "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
            "source_name": "arXiv.org e-Print Archive",
            "source_url": url,
            "license": "arXiv.org perpetual non-exclusive license",
            "download_date": today_iso(),
            "size_bytes": str(len(data)),
            "sha256": sha256_bytes(data),
            "substitution_note": "None (khop Bang 2: ArXiv.org e-Print Archive)",
        }
        records.append(rec)
        used_urls.add(url)
        print(f"  + {sid} <- {aid}.pdf raw={len(data)/1e6:.2f} MB, bz2={bsz/1e6:.2f} MB", flush=True)
        idx += 1
        time.sleep(0.35)

    if len(records) < count:
        raise RuntimeError(f"Only prepared {len(records)}/{count} pdf files.")
    return records


def prepare_mp3(
    client: httpx.Client,
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Tải 12 tệp MP3 nhạc cổ điển từ Archive.org MusopenCollectionAsFlac."""
    print("\n[4/6] Preparing MP3 (Archive.org Musopen Classical Music)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    used_urls: set[str] = set()
    for i in range(1, count + 1):
        sid = f"mp3_{i:02d}"
        dest = out_dir / f"{sid}.mp3"
        if sid in existing and dest.exists() and dest.stat().st_size >= 2_500_000:
            records.append(existing[sid])
            used_urls.add(existing[sid]["source_url"])

    if len(records) >= count:
        print(f"  Reused {len(records)} existing mp3 files.", flush=True)
        return records

    meta = client.get("https://archive.org/metadata/MusopenCollectionAsFlac").json()
    mp3_files = [
        f for f in meta.get("files", [])
        if f.get("name", "").lower().endswith(".mp3")
        and 3_000_000 <= int(f.get("size", 0) or 0) <= 8_000_000
    ]
    # Ưu tiên đa dạng thư mục/tác giả bằng cách lấy vòng tròn theo folder cha
    by_folder: dict[str, list[dict]] = {}
    for f in sorted(mp3_files, key=lambda x: x["name"]):
        folder = f["name"].split("/")[0] if "/" in f["name"] else "root"
        by_folder.setdefault(folder, []).append(f)

    ordered: list[dict] = []
    while any(by_folder.values()):
        for folder in sorted(list(by_folder.keys())):
            lst = by_folder[folder]
            if lst:
                ordered.append(lst.pop(0))

    idx = len(records) + 1
    for f in ordered:
        if len(records) >= count:
            break
        name = f["name"]
        url = f"https://archive.org/download/MusopenCollectionAsFlac/{quote(name, safe='/')}"
        if url in used_urls:
            continue
        data = fetch_with_retry(client, url, max_retries=2, min_bytes=2_500_000, max_bytes=9_000_000)
        if not data:
            continue
        bsz = bz2_size(data)
        if bsz < min_bz2:
            continue
        sid = f"mp3_{idx:02d}"
        dest = out_dir / f"{sid}.mp3"
        dest.write_bytes(data)
        rec = {
            "source_id": sid,
            "file_type": "mp3",
            "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
            "source_name": "Archive.org Musopen Classical Music Collection",
            "source_url": url,
            "license": "Public Domain / CC0",
            "download_date": today_iso(),
            "size_bytes": str(len(data)),
            "sha256": sha256_bytes(data),
            "substitution_note": (
                "Khop mo ta Bang 2 (Classical music symphonies) su dung bo suu tap "
                "nhac co dien cong khai Musopen tren Archive.org."
            ),
        }
        records.append(rec)
        used_urls.add(url)
        print(f"  + {sid} <- {name} raw={len(data)/1e6:.2f} MB, bz2={bsz/1e6:.2f} MB", flush=True)
        idx += 1
        time.sleep(0.2)

    if len(records) < count:
        raise RuntimeError(f"Only prepared {len(records)}/{count} mp3 files.")
    return records


def prepare_img(
    client: httpx.Client,
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Tải 12 ảnh JPEG (2.2-8 MB) từ Wikimedia Commons Featured Pictures."""
    print("\n[5/6] Preparing IMG (Wikimedia Commons Featured Pictures)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    used_urls: set[str] = set()
    for i in range(1, count + 1):
        sid = f"img_{i:02d}"
        dest = out_dir / f"{sid}.jpg"
        if sid in existing and dest.exists() and dest.stat().st_size >= 2_000_000:
            records.append(existing[sid])
            used_urls.add(existing[sid]["source_url"])

    if len(records) >= count:
        print(f"  Reused {len(records)} existing img files.", flush=True)
        return records

    base_api = "https://commons.wikimedia.org/w/api.php"
    cont: str | None = None
    idx = len(records) + 1
    for page_no in range(10):
        if len(records) >= count:
            break
        params = {
            "action": "query",
            "generator": "categorymembers",
            "gcmtitle": "Category:Featured_pictures_on_Wikimedia_Commons",
            "gcmtype": "file",
            "gcmlimit": "50",
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "format": "json",
        }
        if cont:
            params["gcmcontinue"] = cont
        resp = client.get(base_api, params=params)
        resp.raise_for_status()
        payload = resp.json()
        pages = list(payload.get("query", {}).get("pages", {}).values())
        pages.sort(key=lambda p: p.get("title", ""))
        for p in pages:
            if len(records) >= count:
                break
            ii = (p.get("imageinfo") or [{}])[0]
            if ii.get("mime") != "image/jpeg":
                continue
            sz = int(ii.get("size", 0) or 0)
            if not (2_200_000 <= sz <= 8_000_000):
                continue
            url = ii.get("url", "")
            if not url or url in used_urls:
                continue
            # Strip query params added by Wikimedia if any, keep original clean URL
            clean_url = url.split("?")[0]
            if clean_url in used_urls:
                continue
            lic = (
                ii.get("extmetadata", {})
                .get("LicenseShortName", {})
                .get("value", "Wikimedia Commons License")
            )
            data = fetch_with_retry(client, clean_url, max_retries=2, min_bytes=2_000_000, max_bytes=8_500_000)
            if not data or not data.startswith(b"\xff\xd8\xff"):
                continue
            bsz = bz2_size(data)
            if bsz < min_bz2:
                continue
            sid = f"img_{idx:02d}"
            dest = out_dir / f"{sid}.jpg"
            dest.write_bytes(data)
            rec = {
                "source_id": sid,
                "file_type": "img",
                "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
                "source_name": "Wikimedia Commons Featured Pictures",
                "source_url": clean_url,
                "license": str(lic).strip() or "Wikimedia Commons License",
                "download_date": today_iso(),
                "size_bytes": str(len(data)),
                "sha256": sha256_bytes(data),
                "substitution_note": (
                    "Thay the COCO/Microsoft 7-Scenes (endpoint COCO loi SSL va anh trung binh "
                    "~150 KB qua nho so voi doan 1024 KB; 7-Scenes dung luong rat lon) bang anh "
                    "JPEG do phan giai cao cong khai tu Wikimedia Commons."
                ),
            }
            records.append(rec)
            used_urls.add(clean_url)
            print(f"  + {sid} <- {p.get('title','')[:60]} raw={len(data)/1e6:.2f} MB, bz2={bsz/1e6:.2f} MB ({lic})", flush=True)
            idx += 1
            time.sleep(0.3)
        cont = payload.get("continue", {}).get("gcmcontinue")
        if not cont:
            break

    if len(records) < count:
        raise RuntimeError(f"Only prepared {len(records)}/{count} img files.")
    return records


def prepare_video(
    client: httpx.Client,
    out_dir: Path,
    count: int,
    min_bz2: int,
    existing: dict[str, dict],
) -> list[dict]:
    """Tải 12 video MP4 Public Domain từ Archive.org (NASA, bổ sung Prelinger nếu thiếu)."""
    print("\n[6/6] Preparing VIDEO (Archive.org NASA / Prelinger Public Domain)...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    records: list[dict] = []
    used_urls: set[str] = set()
    for i in range(1, count + 1):
        sid = f"video_{i:02d}"
        dest = out_dir / f"{sid}.mp4"
        if sid in existing and dest.exists() and dest.stat().st_size >= 2_000_000:
            records.append(existing[sid])
            used_urls.add(existing[sid]["source_url"])

    if len(records) >= count:
        print(f"  Reused {len(records)} existing video files.", flush=True)
        return records

    queries = [
        ("collection:nasa AND mediatype:movies AND format:MPEG4", 120),
        ("collection:prelinger AND mediatype:movies AND format:MPEG4", 80),
    ]
    seen_ids: set[str] = set()
    idx = len(records) + 1
    for q, rows in queries:
        if len(records) >= count:
            break
        sr = client.get(
            "https://archive.org/advancedsearch.php",
            params={"q": q, "fl[]": "identifier", "rows": rows, "output": "json"},
        ).json()
        idents = [d["identifier"] for d in sr.get("response", {}).get("docs", [])]
        for ident in idents:
            if len(records) >= count:
                break
            if ident in seen_ids:
                continue
            seen_ids.add(ident)
            try:
                m = client.get(f"https://archive.org/metadata/{ident}").json()
            except Exception:
                continue
            chosen = None
            for f in m.get("files", []):
                nm = f.get("name", "")
                sz = int(f.get("size", 0) or 0)
                if nm.lower().endswith(".mp4") and 2_200_000 <= sz <= 14_000_000:
                    chosen = (nm, sz)
                    break
            if not chosen:
                continue
            nm, _ = chosen
            url = f"https://archive.org/download/{ident}/{quote(nm, safe='/')}"
            if url in used_urls:
                continue
            data = fetch_with_retry(client, url, max_retries=2, min_bytes=2_000_000, max_bytes=15_000_000)
            if not data:
                continue
            # MP4 check: ftyp box near start
            if b"ftyp" not in data[:64]:
                continue
            bsz = bz2_size(data)
            if bsz < min_bz2:
                continue
            sid = f"video_{idx:02d}"
            dest = out_dir / f"{sid}.mp4"
            dest.write_bytes(data)
            coll = "NASA" if "nasa" in q else "Prelinger"
            rec = {
                "source_id": sid,
                "file_type": "video",
                "local_path": str(dest.relative_to(ROOT)).replace("\\", "/"),
                "source_name": f"Archive.org {coll} Public Domain Videos",
                "source_url": url,
                "license": "Public Domain",
                "download_date": today_iso(),
                "size_bytes": str(len(data)),
                "sha256": sha256_bytes(data),
                "substitution_note": (
                    "Thay the YouTube-8M (bo du lieu quy mo hang TB) bang video MP4 "
                    "Public Domain tu bo suu tap NASA/Prelinger tren Archive.org."
                ),
            }
            records.append(rec)
            used_urls.add(url)
            print(f"  + {sid} <- {ident}/{nm} raw={len(data)/1e6:.2f} MB, bz2={bsz/1e6:.2f} MB", flush=True)
            idx += 1
            time.sleep(0.2)

    if len(records) < count:
        raise RuntimeError(f"Only prepared {len(records)}/{count} video files.")
    return records


def load_existing(manifest_path: Path) -> dict[str, dict]:
    if not manifest_path.exists():
        return {}
    out: dict[str, dict] = {}
    with manifest_path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            out[row["source_id"]] = row
    return out


def save_manifest(manifest_path: Path, records: list[dict]) -> None:
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    with manifest_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=RAW_COLUMNS)
        writer.writeheader()
        for r in records:
            writer.writerow({k: r.get(k, "") for k in RAW_COLUMNS})


def main() -> None:
    cfg = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))
    raw_dir = ROOT / cfg["paths"]["raw_dir"]
    raw_manifest = ROOT / cfg["paths"]["raw_manifest"]
    count = int(cfg["files_per_type"])
    min_bz2 = int(cfg["min_bzip2_bytes"])

    existing = load_existing(raw_manifest)
    all_records: list[dict] = []

    with httpx.Client(timeout=60.0, follow_redirects=True, headers={"User-Agent": USER_AGENT}) as client:
        all_records.extend(prepare_bin(raw_dir / "bin", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

        all_records.extend(prepare_txt(client, raw_dir / "txt", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

        all_records.extend(prepare_pdf(client, raw_dir / "pdf", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

        all_records.extend(prepare_mp3(client, raw_dir / "mp3", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

        all_records.extend(prepare_img(client, raw_dir / "img", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

        all_records.extend(prepare_video(client, raw_dir / "video", count, min_bz2, existing))
        save_manifest(raw_manifest, all_records)

    print(f"\nDONE! Saved {len(all_records)} raw source files -> {raw_manifest}", flush=True)


if __name__ == "__main__":
    main()
