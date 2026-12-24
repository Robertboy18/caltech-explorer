#!/usr/bin/env python3
"""Ask a local vision model a multiple-choice question about many sets of images.

    python3 scripts/visual/review.py --items items.jsonl --out results.jsonl \\
        --base-url http://127.0.0.1:8123 --model NAME --concurrency 3

Items are JSONL: {"id", "type", "images": [...], "question", "choices": [...], "answer"?}.
Image paths are relative to the items file. The expected answer is never sent.
Results are JSONL, one line per item, written as each one finishes. "choice" is null when
the reply does not clearly name one choice. Running again with the same --out keeps the
finished items and asks again only for failed, new or changed ones (anything in the request:
prompt wording, question, choices, image bytes, --max-tokens; or the item type). A changed
expected answer only scores the kept reply again.

Exit status: 0 all items answered, 1 some items have an error, 2 the input was refused.
Standard library only.
"""

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from http.client import HTTPException
from pathlib import Path

USER_AGENT = "campus-visual-research/0.1"
# Images must reach the local server directly, never through a proxy from the environment.
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
SIGNATURES = ((b"\x89PNG\r\n\x1a\n", "image/png"), (b"\xff\xd8\xff", "image/jpeg"),
              (b"GIF8", "image/gif"), (b"BM", "image/bmp"))
RETRY_STATUS = {408, 409, 425, 429}
# "Answer: x", "The final answer is x" at the start of a line or sentence.
MARKER = re.compile(
    r"(?:^|[.!?]\s+)[\s>*_#-]*(?:so,?\s+)?(?:the\s+)?(?:final\s+)?answer\b(?:\s+is\b)?[\s*_]*:?(.*)$",
    re.IGNORECASE)


class InputError(ValueError):
    """The items file or the out file cannot be used."""


class RequestFailed(Exception):
    def __init__(self, message, retry=True):
        super().__init__(message)
        self.retry = retry


@dataclass(frozen=True)
class Settings:
    url: str
    model: str
    concurrency: int
    retries: int
    retry_delay: float
    timeout: float
    max_tokens: int


# Reading the reply -----------------------------------------------------------

def normalize(text):
    collapsed = re.sub(r"\s+", " ", text).strip()
    return collapsed.strip(" \"'`*_.!,;:()[]\u2018\u2019\u201c\u201d").casefold()


def leading_choice(segment, known):
    """The choice a segment is, or starts with before punctuation ("Yes, because ...")."""
    if normalize(segment) in known:
        return known[normalize(segment)]
    text = segment.lstrip(" \t\n\"'`*_(")
    for key in sorted(known, key=len, reverse=True):
        start = re.match(
            re.escape(key) + r"[\"'`*_)]*[ \t]*(?:[,;:!(\u2013\u2014]|\.(?=\s|$)|\s-\s|\n)",
            text, re.IGNORECASE)
        if not start:
            continue
        rest = text[start.end():]
        rivals = (other for other in known if other != key)
        if any(re.search(rf"(?<!\w){re.escape(r)}(?!\w)", rest, re.IGNORECASE) for r in rivals):
            return None
        return known[key]
    return None


def marked_answers(text):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    found = []
    for index, line in enumerate(lines):
        match = MARKER.search(line)
        if match:
            value = match.group(1).strip(" *_")
            found.append(value or "".join(lines[index + 1:index + 2]))
    return found


def json_answer(text):
    body = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    try:
        data = json.loads(body)
    except ValueError:
        return None
    if not isinstance(data, dict):
        return None
    value = data.get("choice", data.get("answer"))
    return None if value is None else str(value)


def parse_choice(text, choices):
    """Return the one choice the reply clearly names, else None. Never guesses a default."""
    if not isinstance(text, str):
        return None
    text = re.sub(r"(?s)<think>.*?</think>", "", text).split("</think>")[-1].strip()
    if not text or "<think>" in text:
        return None
    known = {normalize(choice): choice for choice in choices}
    structured = json_answer(text)
    if structured is not None:
        return known.get(normalize(structured))
    marked = marked_answers(text)
    if marked:
        picked = {leading_choice(value, known) for value in marked}
    else:
        paragraphs = re.split(r"\n\s*\n", text)
        closing = known.get(normalize(paragraphs[-1])) if len(paragraphs) > 1 else None
        picked = {leading_choice(text, known), closing} - {None}
    return picked.pop() if len(picked) == 1 else None


# Items -----------------------------------------------------------------------

def is_text(value):
    return isinstance(value, str) and bool(value.strip())


def item_problem(item):
    if not isinstance(item, dict):
        return "an item must be a JSON object"
    for key in ("id", "type", "question"):
        if not is_text(item.get(key)):
            return f"'{key}' must be a non-empty string"
    for key in ("images", "choices"):
        values = item.get(key)
        if not isinstance(values, list) or not values or not all(map(is_text, values)):
            return f"'{key}' must be a non-empty list of strings"
    keys = [normalize(choice) for choice in item["choices"]]
    if "" in keys or len(set(keys)) != len(keys):
        return "'choices' must differ from each other ignoring case and punctuation"
    if item.get("answer") is not None and item["answer"] not in item["choices"]:
        return "'answer' must be one of 'choices'"
    return None


def load_items(path):
    items, seen = [], set()
    # Split on newlines only: splitlines() would also cut at U+2028 inside a string.
    for number, line in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        if not line.strip():
            continue
        try:
            item = json.loads(line)
        except ValueError as error:
            raise InputError(f"{path} line {number}: not JSON ({error})") from error
        problem = item_problem(item)
        if problem is None and item["id"] in seen:
            problem = f"duplicate id '{item['id']}'"
        if problem:
            raise InputError(f"{path} line {number}: {problem}")
        seen.add(item["id"])
        items.append(item)
    if not items:
        raise InputError(f"{path}: no items")
    return items


# The request -----------------------------------------------------------------

def data_url(path):
    data = path.read_bytes()
    mime = next((kind for magic, kind in SIGNATURES if data.startswith(magic)), None)
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        mime = "image/webp"
    if mime is None:
        raise ValueError(f"unsupported image format: {path}")
    return f"data:{mime};base64,{base64.b64encode(data).decode()}"


def build_payload(item, base, settings):
    content = []
    for number, name in enumerate(item["images"], 1):
        if len(item["images"]) > 1:
            content.append({"type": "text", "text": f"Image {number}:"})
        content.append({"type": "image_url", "image_url": {"url": data_url(base / name)}})
    listed = "\n".join(f"- {choice}" for choice in item["choices"])
    prompt = (f"{item['question']}\n\nChoices:\n{listed}\n\n"
              "Reply with exactly one of the choices, copied as written, and nothing else.")
    content.append({"type": "text", "text": prompt})
    return {"model": settings.model, "temperature": 0, "max_tokens": settings.max_tokens,
            "messages": [{"role": "user", "content": content}]}


def fingerprint(item, base, settings):
    """Changes with the item type or anything in the request. None if an image is unusable."""
    try:
        payload = build_payload(item, base, settings)
    except (OSError, ValueError):
        return None
    asked = json.dumps([item["type"], payload], sort_keys=True)
    return hashlib.sha256(asked.encode()).hexdigest()[:16]


def post(url, payload, timeout):
    request = urllib.request.Request(
        url, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "User-Agent": USER_AGENT})
    try:
        with OPENER.open(request, timeout=timeout) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:500]
        retry = error.code >= 500 or error.code in RETRY_STATUS
        raise RequestFailed(f"HTTP {error.code}: {detail}", retry) from error
    except (OSError, HTTPException, ValueError) as error:
        raise RequestFailed(f"{type(error).__name__}: {error}") from error


def read_reply(body):
    try:
        first = body["choices"][0]
        text = first["message"].get("content")
        finish = first.get("finish_reason")
    except (KeyError, IndexError, TypeError, AttributeError) as error:
        raise RequestFailed(f"unexpected response: {json.dumps(body)[:300]}") from error
    if not is_text(text):
        if finish == "length":
            raise RequestFailed("no text before the token limit; raise --max-tokens", retry=False)
        raise RequestFailed(f"empty response (finish_reason={finish})")
    usage = body.get("usage") or {}
    # A prompt token count that is tiny for an image means the server dropped the image.
    tokens = usage.get("prompt_tokens", usage.get("input_tokens"))
    return {"raw": text, "finish_reason": finish, "prompt_tokens": tokens}


def ask(payload, settings):
    """Return the reply fields, retrying failures that can pass on a second try."""
    for attempt in range(1, settings.retries + 2):
        started = time.monotonic()
        try:
            reply = read_reply(post(settings.url, payload, settings.timeout))
            error = None
        except RequestFailed as failure:
            reply, error = {}, str(failure)
            if failure.retry and attempt <= settings.retries:
                time.sleep(settings.retry_delay * 2 ** (attempt - 1))
                continue
        latency = round(time.monotonic() - started, 3)
        return {**reply, "error": error, "attempts": attempt, "latency_s": latency}


def score(record, item):
    """The record with the item's current expected answer applied to its choice."""
    answer = item.get("answer")
    unscored = answer is None or record["error"] is not None
    return {**record, "answer": answer,
            "correct": None if unscored else record["choice"] == answer}


def review_item(item, base, settings, mark):
    record = {"id": item["id"], "type": item["type"], "model": settings.model,
              "fingerprint": mark, "choice": None, "raw": None, "latency_s": None,
              "error": None, "attempts": 0, "finish_reason": None, "prompt_tokens": None,
              "answer": item.get("answer"), "correct": None}
    try:
        payload = build_payload(item, base, settings)
    except (OSError, ValueError) as error:
        return {**record, "error": f"{type(error).__name__}: {error}"}
    record = {**record, **ask(payload, settings)}
    if record["error"] is not None:
        return record
    return score({**record, "choice": parse_choice(record["raw"], item["choices"])}, item)


# The out file ----------------------------------------------------------------

def read_results(path):
    """Earlier records. A half-written last line is dropped; anything else is refused."""
    if not path.exists():
        return []
    lines = [line for line in path.read_text(encoding="utf-8").split("\n") if line.strip()]
    records = []
    for number, line in enumerate(lines, 1):
        try:
            record = json.loads(line)
        except ValueError as error:
            if number == len(lines) and records:
                break
            raise InputError(f"{path} is not a results file (line {number})") from error
        if not isinstance(record, dict) or not {"id", "model", "error"} <= record.keys():
            raise InputError(f"{path} is not a results file (line {number})")
        records.append(record)
    return records


def to_line(record):
    return json.dumps(record) + "\n"  # ASCII, so no reader can split a record


def prepare_out(path, settings, items, marks):
    """Keep finished records, drop the ones to ask again, and return the finished ones."""
    earlier = read_results(path)
    models = {r["model"] for r in earlier if r["error"] is None} - {settings.model}
    if models:
        raise InputError(f"{path} holds results from {', '.join(sorted(models))}; "
                         "choose another --out")
    current = {item["id"]: item for item in items}
    done = {r["id"]: score(r, current[r["id"]]) for r in earlier
            if r["id"] in marks and r["error"] is None and r.get("fingerprint") == marks[r["id"]]}
    others = [r for r in earlier if r["id"] not in marks]
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".tmp")
    partial.write_text("".join(map(to_line, [*others, *done.values()])), encoding="utf-8")
    os.replace(partial, path)
    return done


def run(items_path, out_path, settings):
    items = load_items(items_path)
    base = items_path.parent
    marks = {item["id"]: fingerprint(item, base, settings) for item in items}
    done = prepare_out(out_path, settings, items, marks)
    pending = [item for item in items if item["id"] not in done]
    records = list(done.values())
    pool = ThreadPoolExecutor(max_workers=settings.concurrency)
    try:
        with out_path.open("a", encoding="utf-8") as out:
            futures = [pool.submit(review_item, item, base, settings, marks[item["id"]])
                       for item in pending]
            for count, future in enumerate(as_completed(futures), 1):
                record = future.result()
                out.write(to_line(record))
                out.flush()
                records.append(record)
                print(f"[{count}/{len(pending)}] {record['id']}: "
                      f"{record['error'] or record['choice']} ({record['latency_s']} s)",
                      file=sys.stderr)
    finally:
        pool.shutdown(cancel_futures=True)
    return summarize(records, len(done))


def summarize(records, resumed):
    answered = [r for r in records if r["error"] is None]
    scored = [r for r in answered if r["answer"] is not None]
    return {"items": len(records), "resumed": resumed,
            "errors": len(records) - len(answered),
            "unparsable": sum(r["choice"] is None for r in answered),
            "correct": sum(bool(r["correct"]) for r in scored), "scored": len(scored)}


def parse_args(argv):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--items", type=Path, required=True)
    parser.add_argument("--base-url", required=True, help="server root, with or without /v1")
    parser.add_argument("--model", required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--concurrency", type=int, default=1)
    parser.add_argument("--retries", type=int, default=2)
    parser.add_argument("--retry-delay", type=float, default=2.0, help="seconds, then doubled")
    parser.add_argument("--timeout", type=float, default=600.0, help="seconds per request")
    parser.add_argument("--max-tokens", type=int, default=512)
    args = parser.parse_args(argv)
    if args.concurrency < 1 or args.retries < 0 or args.max_tokens < 1:
        parser.error("--concurrency and --max-tokens start at 1, --retries at 0")
    return args


def main(argv=None):
    args = parse_args(argv)
    root = args.base_url.rstrip("/").removesuffix("/v1")
    settings = Settings(
        url=f"{root}/v1/chat/completions", model=args.model, concurrency=args.concurrency,
        retries=args.retries, retry_delay=args.retry_delay, timeout=args.timeout,
        max_tokens=args.max_tokens)
    try:
        summary = run(args.items, args.out, settings)
    except (InputError, OSError) as error:
        print(f"review.py: {error}", file=sys.stderr)
        return 2
    print(json.dumps(summary), file=sys.stderr)
    return 1 if summary["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
