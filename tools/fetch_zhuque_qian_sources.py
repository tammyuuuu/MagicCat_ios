"""Fetch the traditional source texts used by the 朱雀·摇签 feature.

Sources
-------
* 关圣帝君灵签（清刊本，姑苏钮氏藏板）：中文维基文库《關聖帝君靈籤》100 页。
  https://zh.wikisource.org/wiki/關聖帝君靈籤
* 观音灵签（《觀音靈》清光緒十年 1884 刻本，天津圖書館藏本，Wikimedia Commons 掃描）：
  ZenSpace 讀本逐頁照錄并附原掃描頁碼。
  https://zenspace.victorlens.com/read/zh-hant/guanyin-1884/sources

The fetched payload is stored under tools/zhuque_qian_source/ so the build is
reproducible offline.  Run again with --refresh to re-fetch.
"""
from __future__ import annotations

import argparse
import json
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tools" / "zhuque_qian_source"
UA = "Mozilla/5.0 (zhuque-qian-data-builder; local study)"


def fetch(url: str, tries: int = 4, wait: float = 1.0) -> bytes:
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=45) as response:
                return response.read()
        except Exception as exc:  # noqa: BLE001 - retry, then report
            last = exc
            time.sleep(wait * (i + 1))
    raise RuntimeError(f"fetch failed: {url}: {last}")


def fetch_guandi() -> None:
    target = OUT / "guandi_wikitext.json"
    if target.exists():
        return
    pages: dict[str, str] = {}
    revids: dict[str, int] = {}
    for start in range(1, 101, 25):
        nums = list(range(start, min(start + 25, 101)))
        titles = "|".join(f"關聖帝君靈籤/{n}" for n in nums)
        url = ("https://zh.wikisource.org/w/api.php?action=query&format=json&formatversion=2"
               "&prop=revisions&rvslots=main&rvprop=content%7Cids&titles="
               + urllib.parse.quote(titles))
        data = json.loads(fetch(url).decode("utf-8"))
        for page in data["query"]["pages"]:
            n = int(page["title"].rsplit("/", 1)[1])
            pages[str(n)] = page["revisions"][0]["slots"]["main"]["content"]
            revids[str(n)] = page["revisions"][0].get("revid")
        print("guandi", start, "..", nums[-1], "ok")
        time.sleep(0.3)
    OUT.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps({"pages": pages, "revids": revids}, ensure_ascii=False), "utf-8")


def fetch_guanyin() -> None:
    out_hant = OUT / "guanyin_1884_zh-hant.json"
    out_hans = OUT / "guanyin_1884_zh-hans.json"
    if out_hant.exists() and out_hans.exists():
        return

    def one(item):
        lang, n = item
        url = f"https://zenspace.victorlens.com/read/{lang}/guanyin-1884/{n}/"
        return lang, n, fetch(url).decode("utf-8")

    jobs = [(lang, n) for n in range(1, 101) for lang in ("zh-hant", "zh-hans")]
    rows = {"zh-hant": {}, "zh-hans": {}}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for i, (lang, n, html) in enumerate(pool.map(one, jobs), 1):
            rows[lang][str(n)] = html
            if i % 40 == 0:
                print("guanyin", i, "/", len(jobs))
    OUT.mkdir(parents=True, exist_ok=True)
    out_hant.write_text(json.dumps(rows["zh-hant"], ensure_ascii=False), "utf-8")
    out_hans.write_text(json.dumps(rows["zh-hans"], ensure_ascii=False), "utf-8")


def fetch_zhouyi_tuan() -> None:
    target = OUT / "zhouyi_tuan.json"
    if target.exists():
        return
    names = ["乾", "坤", "屯", "蒙", "需", "訟", "師", "比", "小畜", "履", "泰", "否", "同人", "大有",
             "謙", "豫", "隨", "蠱", "臨", "觀", "噬嗑", "賁", "剝", "復", "无妄", "大畜", "頤", "大過",
             "坎", "離", "咸", "恒", "遯", "大壯", "晉", "明夷", "家人", "睽", "蹇", "解", "損", "益",
             "夬", "姤", "萃", "升", "困", "井", "革", "鼎", "震", "艮", "漸", "歸妹", "豐", "旅",
             "巽", "兌", "渙", "節", "中孚", "小過", "既濟", "未濟"]
    out = {}
    for start in range(0, 64, 16):
        chunk = names[start:start + 16]
        titles = "|".join("周易/" + n for n in chunk)
        url = ("https://zh.wikisource.org/w/api.php?action=query&format=json&formatversion=2"
               "&prop=revisions&rvslots=main&rvprop=content%7Cids&titles="
               + urllib.parse.quote(titles))
        data = json.loads(fetch(url).decode("utf-8"))
        for page in data["query"]["pages"]:
            nm = page["title"].split("/", 1)[1]
            out[nm] = {"text": page["revisions"][0]["slots"]["main"]["content"],
                       "revid": page["revisions"][0].get("revid")}
        print("zhouyi tuan", start, "ok")
        time.sleep(0.3)
    OUT.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(out, ensure_ascii=False), "utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    if args.refresh:
        for file in OUT.glob("*.json") if OUT.exists() else []:
            file.unlink()
    OUT.mkdir(parents=True, exist_ok=True)
    fetch_guandi()
    fetch_guanyin()
    fetch_zhouyi_tuan()
    print("saved to", OUT)


if __name__ == "__main__":
    main()
