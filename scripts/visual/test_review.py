"""Tests for review.py against a stub OpenAI-compatible server.

Run: python3 -m unittest discover -s scripts/visual -p "test_*.py"
"""

import base64
import contextlib
import copy
import io
import json
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import review  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"first-image"
JPEG = b"\xff\xd8\xff" + b"second-image"


def completion(text, finish="stop"):
    return {
        "choices": [{"message": {"role": "assistant", "content": text}, "finish_reason": finish}],
        "usage": {"prompt_tokens": 321, "completion_tokens": 4},
    }


def question_of(payload):
    return payload["messages"][-1]["content"][-1]["text"]


class Stub:
    """Serves /v1/chat/completions from responder(payload, attempt) -> (status, body)."""

    def __init__(self, responder, delay=0.0):
        self.requests = []
        self.paths = []
        self.max_in_flight = 0
        self._in_flight = 0
        self._lock = threading.Lock()
        stub = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                with stub._lock:
                    stub.requests.append(payload)
                    stub.paths.append(self.path)
                    stub._in_flight += 1
                    stub.max_in_flight = max(stub.max_in_flight, stub._in_flight)
                    attempt = sum(1 for seen in stub.requests if question_of(seen) == question_of(payload))
                time.sleep(delay)
                status, body = responder(payload, attempt)
                raw = body.encode() if isinstance(body, str) else json.dumps(body).encode()
                with stub._lock:
                    stub._in_flight -= 1
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}"

    def __enter__(self):
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *exc):
        self.server.shutdown()
        self.server.server_close()


class ParseChoiceTest(unittest.TestCase):
    def test_accepts_clear_answers(self):
        cases = [
            ("yes", "yes"),
            ("Yes.", "yes"),
            ('  "no"  ', "no"),
            ("**yes**", "yes"),
            ("Answer: no", "no"),
            ("Looking at the facade.\nANSWER: yes", "yes"),
            ("The answer is no.", "no"),
            ("Yes, the arches are visible.", "yes"),
            ("<think>maybe no</think>\nyes", "yes"),
            ('{"choice": "no"}', "no"),
        ]
        for text, expected in cases:
            with self.subTest(text=text):
                self.assertEqual(review.parse_choice(text, ["yes", "no"]), expected)

    def test_returns_the_choice_as_written(self):
        self.assertEqual(review.parse_choice("red tile.", ["Red Tile", "Flat"]), "Red Tile")
        self.assertEqual(review.parse_choice("4.", ["3", "4", "5"]), "4")
        self.assertEqual(review.parse_choice("C) stone", ["brick", "C) stone"]), "C) stone")

    def test_unparsable_is_none_never_a_default(self):
        cases = [
            "",
            "I cannot see an image.",
            "yes or no",
            "Yes, or possibly no.",
            "not yes",
            "The answer is not yes",
            "maybe",
            "yesterday",
            "<think>yes",
            "Answer: yes\nAnswer: no",
        ]
        for text in cases:
            with self.subTest(text=text):
                self.assertIsNone(review.parse_choice(text, ["yes", "no"]))
        self.assertIsNone(review.parse_choice(None, ["yes", "no"]))
        self.assertIsNone(review.parse_choice("4.5", ["3", "4", "5"]))
        self.assertIsNone(review.parse_choice("There are 3 or 4", ["3", "4"]))


class RunnerCase(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        (self.root / "data" / "images").mkdir(parents=True)
        (self.root / "data" / "images" / "a.png").write_bytes(PNG)
        (self.root / "data" / "images" / "b.jpg").write_bytes(JPEG)
        self.items_path = self.root / "data" / "items.jsonl"
        self.out = self.root / "out" / "results.jsonl"

    def item(self, identifier, **extra):
        return {
            "id": identifier,
            "type": "match",
            "images": ["images/a.png"],
            "question": f"Question {identifier}?",
            "choices": ["yes", "no"],
            **extra,
        }

    def write_items(self, *items):
        self.items_path.write_text("".join(json.dumps(item) + "\n" for item in items))

    def run_main(self, url, *extra, model="stub-model"):
        stream = io.StringIO()
        with contextlib.redirect_stderr(stream), contextlib.redirect_stdout(stream):
            code = review.main([
                "--items", str(self.items_path), "--base-url", url, "--model", model,
                "--out", str(self.out), "--retry-delay", "0", *extra,
            ])
        self.log = stream.getvalue()
        return code

    def results(self):
        records = [json.loads(line) for line in self.out.read_text().splitlines()]
        self.assertEqual(len(records), len({record["id"] for record in records}), "one record per item")
        return {record["id"]: record for record in records}


class RequestTest(RunnerCase):
    def test_sends_every_image_and_hides_the_expected_answer(self):
        self.write_items(self.item("one", images=["images/a.png", "images/b.jpg"], answer="no"))
        with Stub(lambda payload, attempt: (200, completion("no"))) as stub:
            self.assertEqual(self.run_main(stub.url), 0)
        payload = stub.requests[0]
        self.assertEqual(stub.paths[0], "/v1/chat/completions")
        self.assertEqual(payload["model"], "stub-model")
        self.assertEqual(payload["temperature"], 0)
        content = payload["messages"][-1]["content"]
        self.assertEqual([part["type"] for part in content], ["text", "image_url", "text", "image_url", "text"])
        self.assertEqual([content[0]["text"], content[2]["text"]], ["Image 1:", "Image 2:"])
        self.assertEqual(
            [content[1]["image_url"]["url"], content[3]["image_url"]["url"]],
            [
                "data:image/png;base64," + base64.b64encode(PNG).decode(),
                "data:image/jpeg;base64," + base64.b64encode(JPEG).decode(),
            ],
        )
        self.assertIn("Question one?", content[4]["text"])
        self.assertIn("- yes\n- no", content[4]["text"])
        self.assertNotIn("answer", json.dumps(payload).lower().replace("assistant", ""))

    def test_base_url_may_already_end_in_v1(self):
        self.write_items(self.item("one"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.assertEqual(self.run_main(stub.url + "/v1/"), 0)
        self.assertEqual(stub.paths, ["/v1/chat/completions"])


class ResultTest(RunnerCase):
    def test_records_raw_text_choice_latency_and_score(self):
        self.write_items(
            self.item("right", answer="yes"),
            self.item("wrong", answer="yes"),
            self.item("vague", answer="yes"),
            self.item("open"),
        )
        replies = {"right": "Yes.", "wrong": "no", "vague": "Hard to say.", "open": "no"}

        def responder(payload, attempt):
            name = question_of(payload).split("Question ")[1].split("?")[0]
            return 200, completion(replies[name])

        with Stub(responder) as stub:
            self.assertEqual(self.run_main(stub.url), 0)
        records = self.results()
        self.assertEqual(records["right"]["raw"], "Yes.")
        self.assertEqual(records["right"]["choice"], "yes")
        self.assertIs(records["right"]["correct"], True)
        self.assertIs(records["wrong"]["correct"], False)
        self.assertIsNone(records["vague"]["choice"])
        self.assertIs(records["vague"]["correct"], False)
        self.assertIsNone(records["open"]["correct"])
        for record in records.values():
            self.assertIsNone(record["error"])
            self.assertEqual(record["type"], "match")
            self.assertEqual(record["model"], "stub-model")
            self.assertEqual(record["prompt_tokens"], 321)
            self.assertEqual(record["attempts"], 1)
            self.assertGreaterEqual(record["latency_s"], 0)

    def test_retries_transient_failures(self):
        self.write_items(self.item("flaky"))

        def responder(payload, attempt):
            if attempt == 1:
                return 503, {"error": "busy"}
            if attempt == 2:
                return 200, completion("")
            return 200, completion("yes")

        with Stub(responder) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "2"), 0)
        record = self.results()["flaky"]
        self.assertEqual((record["choice"], record["error"], record["attempts"]), ("yes", None, 3))

    def test_an_answer_cut_off_before_any_text_is_not_repeated(self):
        self.write_items(self.item("long"))
        with Stub(lambda payload, attempt: (200, completion("", finish="length"))) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "2"), 1)
        self.assertEqual(len(stub.requests), 1)
        self.assertIn("--max-tokens", self.results()["long"]["error"])

    def test_refuses_to_overwrite_a_file_that_is_not_a_results_file(self):
        self.write_items(self.item("one"))
        before = self.items_path.read_text()
        self.out = self.items_path
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.assertEqual(self.run_main(stub.url), 2)
        self.assertEqual(stub.requests, [])
        self.assertEqual(self.items_path.read_text(), before)

    def test_reports_an_error_after_the_last_retry(self):
        self.write_items(self.item("down"))
        with Stub(lambda payload, attempt: (500, "boom")) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "1"), 1)
        record = self.results()["down"]
        self.assertEqual(len(stub.requests), 2)
        self.assertIsNone(record["choice"])
        self.assertIsNone(record["raw"])
        self.assertIsNone(record["correct"])
        self.assertIn("500", record["error"])
        self.assertIn("boom", record["error"])

    def test_does_not_retry_a_rejected_request(self):
        self.write_items(self.item("bad"))
        with Stub(lambda payload, attempt: (400, {"error": "no such model"})) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "3"), 1)
        self.assertEqual(len(stub.requests), 1)
        self.assertIn("no such model", self.results()["bad"]["error"])

    def test_malformed_and_timed_out_responses_are_errors(self):
        self.write_items(self.item("garbled"))
        with Stub(lambda payload, attempt: (200, "<html>")) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "0"), 1)
        self.assertTrue(self.results()["garbled"]["error"])
        self.write_items(self.item("slow"))
        with Stub(lambda payload, attempt: (200, completion("yes")), delay=0.5) as stub:
            self.assertEqual(self.run_main(stub.url, "--retries", "0", "--timeout", "0.1"), 1)
        self.assertIn("timed out", self.results()["slow"]["error"].lower())

    def test_missing_image_is_an_item_error_without_a_request(self):
        self.write_items(self.item("gone", images=["images/none.png"]), self.item("here"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.assertEqual(self.run_main(stub.url), 1)
        self.assertEqual(len(stub.requests), 1)
        self.assertIn("none.png", self.results()["gone"]["error"])
        self.assertEqual(self.results()["here"]["choice"], "yes")

    def test_runs_items_concurrently_up_to_the_limit(self):
        self.write_items(*[self.item(f"n{index}") for index in range(8)])
        with Stub(lambda payload, attempt: (200, completion("yes")), delay=0.1) as stub:
            self.assertEqual(self.run_main(stub.url, "--concurrency", "3"), 0)
        self.assertEqual(len(self.results()), 8)
        self.assertEqual(stub.max_in_flight, 3)


class ResumeTest(RunnerCase):
    def test_only_unfinished_items_are_asked_again(self):
        self.write_items(self.item("done"), self.item("failed"), self.item("new"))

        def first(payload, attempt):
            if "Question failed?" in question_of(payload):
                return 500, "boom"
            return 200, completion("yes")

        with Stub(first) as stub:
            self.run_main(stub.url, "--retries", "0")
        lines = self.out.read_text().splitlines()
        kept = [line for line in lines if json.loads(line)["id"] != "new"]
        self.out.write_text("\n".join(kept) + '\n{"id": "new", "cho')  # killed mid-write
        with Stub(lambda payload, attempt: (200, completion("no"))) as stub:
            self.assertEqual(self.run_main(stub.url), 0)
        self.assertEqual(
            sorted(question_of(payload).split("\n")[0] for payload in stub.requests),
            ["Question failed?", "Question new?"],
        )
        records = self.results()
        self.assertEqual(records["done"]["choice"], "yes")
        self.assertEqual(records["failed"]["choice"], "no")
        self.assertEqual(records["new"]["choice"], "no")

    def test_a_changed_image_or_question_is_asked_again(self):
        self.write_items(self.item("one"), self.item("two", images=["images/b.jpg"]))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.run_main(stub.url)
        (self.root / "data" / "images" / "b.jpg").write_bytes(JPEG + b"re-rendered")
        with Stub(lambda payload, attempt: (200, completion("no"))) as stub:
            self.assertEqual(self.run_main(stub.url), 0)
        self.assertEqual(len(stub.requests), 1)
        self.assertEqual(self.results()["one"]["choice"], "yes")
        self.assertEqual(self.results()["two"]["choice"], "no")

    def test_a_changed_answer_is_scored_again_without_asking_again(self):
        self.write_items(self.item("one", answer="yes"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.run_main(stub.url)
            self.assertIs(self.results()["one"]["correct"], True)
            for answer, correct in (("no", False), (None, None), ("yes", True)):
                with self.subTest(answer=answer):
                    self.write_items(self.item("one", answer=answer))
                    self.assertEqual(self.run_main(stub.url), 0)
                    record = self.results()["one"]
                    self.assertEqual(record["answer"], answer)
                    self.assertIs(record["correct"], correct)
                    summary = json.loads(self.log.strip().splitlines()[-1])
                    self.assertEqual(summary["correct"], int(correct is True))
                    self.assertEqual(summary["scored"], int(answer is not None))
        self.assertEqual(len(stub.requests), 1)

    def test_a_changed_prompt_template_is_asked_again(self):
        self.write_items(self.item("one"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.run_main(stub.url)
        original = review.build_payload

        def reworded(item, base, settings):
            payload = copy.deepcopy(original(item, base, settings))
            payload["messages"][-1]["content"][-1]["text"] += "\nLook carefully."
            return payload

        with mock.patch.object(review, "build_payload", reworded):
            with Stub(lambda payload, attempt: (200, completion("no"))) as stub:
                self.assertEqual(self.run_main(stub.url), 0)
        self.assertEqual(len(stub.requests), 1)
        self.assertEqual(self.results()["one"]["choice"], "no")

    def test_a_changed_token_limit_is_asked_again(self):
        self.write_items(self.item("one"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.run_main(stub.url, "--max-tokens", "64")
        with Stub(lambda payload, attempt: (200, completion("no"))) as stub:
            self.assertEqual(self.run_main(stub.url, "--max-tokens", "128"), 0)
            self.assertEqual(self.run_main(stub.url, "--max-tokens", "128"), 0)
        self.assertEqual(len(stub.requests), 1)
        self.assertEqual(self.results()["one"]["choice"], "no")

    def test_unicode_line_separators_stay_inside_one_record(self):
        odd = self.item("odd", question="Question odd?\u2028More detail.")
        self.items_path.write_text(json.dumps(odd, ensure_ascii=False) + "\n", encoding="utf-8")
        with Stub(lambda payload, attempt: (200, completion("yes\u2028"))) as stub:
            self.assertEqual(self.run_main(stub.url), 0)
            self.assertEqual(self.run_main(stub.url), 0)
        self.assertEqual(len(stub.requests), 1)
        self.assertEqual(self.results()["odd"]["raw"], "yes\u2028")

    def test_refuses_to_mix_models_in_one_file(self):
        self.write_items(self.item("one"))
        with Stub(lambda payload, attempt: (200, completion("yes"))) as stub:
            self.run_main(stub.url)
            before = self.out.read_text()
            self.assertEqual(self.run_main(stub.url, model="other-model"), 2)
        self.assertEqual(self.out.read_text(), before)
        self.assertIn("stub-model", self.log)


class ValidationTest(RunnerCase):
    def test_rejects_invalid_item_files_before_any_request(self):
        broken = [
            [self.item("dup"), self.item("dup")],
            [self.item("x", choices=[])],
            [self.item("x", choices=["yes", "Yes."])],
            [self.item("x", images=[])],
            [self.item("x", answer="perhaps")],
            [{"id": "x"}],
        ]
        for items in broken:
            with self.subTest(items=items), Stub(lambda p, a: (200, completion("yes"))) as stub:
                self.write_items(*items)
                self.assertEqual(self.run_main(stub.url), 2)
                self.assertEqual(stub.requests, [])
        self.items_path.write_text("{not json\n")
        with Stub(lambda p, a: (200, completion("yes"))) as stub:
            self.assertEqual(self.run_main(stub.url), 2)
        self.assertIn("line 1", self.log)


@unittest.skipUnless(shutil.which("node"), "node is not installed")
class RenderArgumentsTest(unittest.TestCase):
    """render.mjs must never pick an output folder itself: it once overwrote the baseline."""

    SCRIPT = Path(__file__).resolve().parent / "render.mjs"

    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)

    def render(self, *args):
        # --site names a missing build, so no run here can start Chrome or write a picture.
        return subprocess.run(
            ["node", str(self.SCRIPT), "--site", str(self.root / "no-build"), *args],
            capture_output=True, text=True, timeout=60)

    def test_refuses_to_run_without_out(self):
        for args in ([], ["016"], ["--replay", str(self.root / "manifest.json")], ["--out="]):
            with self.subTest(args=args):
                done = self.render(*args)
                self.assertNotEqual(done.returncode, 0)
                self.assertIn("--out <dir> is required", done.stderr)

    def test_an_explicit_out_is_accepted(self):
        done = self.render("--out", str(self.root / "views"))
        self.assertIn("No build in", done.stderr)
        self.assertFalse((self.root / "views").exists())


if __name__ == "__main__":
    unittest.main()
