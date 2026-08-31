#!/usr/bin/env python3
"""
Standalone diagnostic parser — no LLM, no Anthropic API calls.

Purpose: figure out whether "too few / irrelevant results" is a SOURCE
problem (not enough React/Vue Middle+/Senior postings out there) or a
FILTER problem (the LLM pipeline being too strict), by hitting the same
legitimate free job-board APIs directly and doing plain keyword matching.

Deliberately excludes HH.ru and Hirify — their robots.txt disallows
crawling and that boundary was already settled for this project.

Usage: python3 scripts/python_test_parser.py
"""

import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from html import unescape

HEADERS = {"User-Agent": "Mozilla/5.0 (job-radar test parser)"}

FRAMEWORK_RE = re.compile(r"\b(react|vue)\b", re.IGNORECASE)
JUNIOR_RE = re.compile(r"\b(junior|jr\.?|intern|trainee|entry.level)\b", re.IGNORECASE)
SENIOR_MID_RE = re.compile(r"\b(senior|sr\.?|middle|mid.level|ssr)\b", re.IGNORECASE)


def get_json(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_text(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode("utf-8")


def strip_html(text):
    return unescape(re.sub(r"<[^>]+>", " ", text or ""))


def fetch_remoteok():
    data = get_json("https://remoteok.com/api")
    out = []
    for item in data:
        if not isinstance(item, dict) or "id" not in item:
            continue
        out.append({
            "source": "remoteok",
            "title": item.get("position", ""),
            "company": item.get("company", ""),
            "url": item.get("url", ""),
            "description": strip_html(item.get("description", "")),
        })
    return out


def fetch_remotive():
    data = get_json("https://remotive.com/api/remote-jobs?category=software-dev")
    out = []
    for item in data.get("jobs", []):
        out.append({
            "source": "remotive",
            "title": item.get("title", ""),
            "company": item.get("company_name", ""),
            "url": item.get("url", ""),
            "description": strip_html(item.get("description", "")),
        })
    return out


def fetch_arbeitnow(max_pages=3):
    out = []
    url = "https://www.arbeitnow.com/api/job-board-api"
    for _ in range(max_pages):
        if not url:
            break
        data = get_json(url)
        for item in data.get("data", []):
            out.append({
                "source": "arbeitnow",
                "title": item.get("title", ""),
                "company": item.get("company_name", ""),
                "url": item.get("url", ""),
                "description": strip_html(item.get("description", "")),
            })
        url = (data.get("links") or {}).get("next")
    return out


def fetch_jobicy(count=50):
    data = get_json(f"https://jobicy.com/api/v2/remote-jobs?count={count}&tag=frontend")
    out = []
    for item in data.get("jobs", []):
        out.append({
            "source": "jobicy",
            "title": item.get("jobTitle", ""),
            "company": item.get("companyName", ""),
            "url": item.get("url", ""),
            "description": strip_html(item.get("jobExcerpt", "") or item.get("jobDescription", "")),
        })
    return out


def fetch_himalayas(limit=100):
    data = get_json(f"https://himalayas.app/jobs/api?limit={limit}")
    out = []
    for item in data.get("jobs", []):
        out.append({
            "source": "himalayas",
            "title": item.get("title", ""),
            "company": item.get("companyName") or item.get("companySlug", ""),
            "url": item.get("applicationLink") or item.get("guid", ""),
            "description": strip_html(item.get("description", "")),
        })
    return out


WWR_FEEDS = [
    "https://weworkremotely.com/categories/remote-front-end-programming-jobs.rss",
    "https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss",
    "https://weworkremotely.com/categories/remote-programming-jobs.rss",
]


def fetch_weworkremotely():
    out = []
    seen_links = set()
    for feed_url in WWR_FEEDS:
        xml_text = get_text(feed_url)
        root = ET.fromstring(xml_text)
        for item in root.iter("item"):
            link = (item.findtext("link") or "").strip()
            if link in seen_links:
                continue
            seen_links.add(link)
            title = item.findtext("title") or ""
            description = strip_html(item.findtext("description") or "")
            company = title.split(":")[0].strip() if ":" in title else ""
            out.append({
                "source": "weworkremotely",
                "title": title,
                "company": company,
                "url": link,
                "description": description,
            })
    return out


SOURCES = [
    ("remoteok", fetch_remoteok),
    ("remotive", fetch_remotive),
    ("arbeitnow", fetch_arbeitnow),
    ("jobicy", fetch_jobicy),
    ("himalayas", fetch_himalayas),
    ("weworkremotely", fetch_weworkremotely),
]


def seniority_bucket(vacancy):
    haystack = f"{vacancy['title']} {vacancy['description']}"
    if JUNIOR_RE.search(haystack):
        return "junior"
    if SENIOR_MID_RE.search(haystack):
        return "middle_or_senior"
    return "unclear"


def main():
    all_vacancies = []
    for name, fetcher in SOURCES:
        try:
            fetched = fetcher()
            print(f"[{name}] raw fetched: {len(fetched)}")
            all_vacancies.extend(fetched)
        except Exception as exc:
            print(f"[{name}] FAILED: {exc}")

    print(f"\nTotal raw across all sources: {len(all_vacancies)}\n")

    react_vue_title = [v for v in all_vacancies if FRAMEWORK_RE.search(v["title"])]
    react_vue_anywhere = [
        v for v in all_vacancies
        if FRAMEWORK_RE.search(f"{v['title']} {v['description']}")
    ]
    print(f"React/Vue in TITLE (role is actually React/Vue): {len(react_vue_title)}")
    print(f"React/Vue anywhere incl. description (mentioned in stack, noisier): {len(react_vue_anywhere)}")

    react_vue = react_vue_title

    buckets = {"junior": [], "middle_or_senior": [], "unclear": []}
    for v in react_vue:
        buckets[seniority_bucket(v)].append(v)

    print(f"  -> junior (would exclude): {len(buckets['junior'])}")
    print(f"  -> middle_or_senior: {len(buckets['middle_or_senior'])}")
    print(f"  -> unclear level (not stated): {len(buckets['unclear'])}")

    print("\n=== middle_or_senior + unclear (candidates) ===")
    for v in buckets["middle_or_senior"] + buckets["unclear"]:
        print(f"- [{v['source']}] {v['title']} @ {v['company']}\n  {v['url']}")


if __name__ == "__main__":
    main()
