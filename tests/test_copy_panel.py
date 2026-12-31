"""The copy of the Flashcards panel for this public repository comes from a
committed version, leaves out places.ts and the manifest's origin, and stops on
a private name, home folder path, email address or IP address, because the
repository is public."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "copy_panel.py"

# The shape of the panel's own files, with a made-up account and folders.
PANEL = {
    "places.ts": (
        "// The only file with private folder names. It is never copied to GitHub.\n"
        'export const CARDS = "/home/sam/.local/work/card-notes/content";\n'
        'export const RATINGS = "/home/sam/data/deck-ratings";\n'
    ),
    "manifest.json": '{ "api": 2, "title": "Flashcards", "order": 105, "origin": { "taskId": "0000aaaa" } }\n',
    "server.ts": 'import { CARDS, RATINGS } from "./places.ts";\nexport const open = () => [RATINGS, CARDS];\n',
    "engine/tree.ts": "export const pathTo = (ids: string[]) => ids.join('/');\n",
    "vendor/licences/yaml.txt": "Copyright Eemeli Aro <eemeli@gmail.com>\n\nPermission to use, copy, modify\n",
    # Lines from the real library files that look a little like private details.
    "vendor/zod.js": '// ../node_modules/.pnpm/zod@4.6.7/node_modules/zod\nx.replace(/~/g, "~0");\nconst t = "00:00:00";\n',
}


# One made-up entry of the private repository. Its answer line is searched for in the copy.
ENTRY = (
    "---\n"
    "title: How a fuse works\n"
    "topic: Home\n"
    "learned: 2027-01-02\n"
    "---\n\n"
    "Q: How a fuse works?\n\n"
    "A: A made-up answer about how a fuse works.\n\n"
    "## Key points\n\n"
    "- A made-up key point about a fuse.\n"
)
ENTRY_TEXT = "A made-up answer about how a fuse works."


def git(folder, *args):
    env = {
        **os.environ,
        "GIT_AUTHOR_NAME": "Test",
        "GIT_AUTHOR_EMAIL": "test@example.invalid",
        "GIT_COMMITTER_NAME": "Test",
        "GIT_COMMITTER_EMAIL": "test@example.invalid",
    }
    done = subprocess.run(
        ["git", "-C", str(folder), "-c", "commit.gpgsign=false", *args],
        capture_output=True, text=True, check=True, env=env,
    )
    return done.stdout.strip()


def write(folder, files):
    for name, text in files.items():
        path = Path(folder, name)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")


def read(folder):
    return {
        p.relative_to(folder).as_posix(): p.read_text(encoding="utf-8")
        for p in Path(folder).rglob("*")
        if p.is_file()
    }


class CopyPanel(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.workspace = Path(temporary.name, "workspace")
        self.repository = Path(temporary.name, "repository")
        self.copy = self.repository / "flashcards-panel"
        self.entries = Path(temporary.name, "entries")
        self.workspace.mkdir()
        self.repository.mkdir()
        self.entries.mkdir()
        write(self.entries, {"how-a-fuse-works.md": ENTRY})
        git(self.workspace, "init", "-q")

    def commit(self, changes=None):
        places = PANEL["places.ts"] + f'export const LEARNED = "{self.entries}";\n'
        write(self.workspace / "flashcards", {**PANEL, "places.ts": places, **(changes or {})})
        git(self.workspace, "add", "-A")
        git(self.workspace, "commit", "-qm", "panel")
        return git(self.workspace, "rev-parse", "HEAD")

    def run_script(self, commit):
        return subprocess.run(
            [sys.executable, str(SCRIPT), str(self.workspace), commit, str(self.repository)],
            capture_output=True, text=True,
        )

    def test_the_copy_is_the_committed_version_without_places_or_origin(self):
        commit = self.commit()
        # Work on a second deck, committed later and not yet committed.
        write(self.workspace / "flashcards", {"learned.ts": "export {};\n"})
        git(self.workspace, "add", "-A")
        git(self.workspace, "commit", "-qm", "second deck")
        write(self.workspace / "flashcards", {"server.ts": "// not committed\n"})
        write(self.copy, {"README.md": "Kept by hand.\n", "engine/removed.ts": "old\n"})

        result = self.run_script(commit)

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        got = read(self.copy)
        self.assertEqual(
            got.pop("places.ts").splitlines()[1:],
            [
                'export const CARDS = "/path/to/cards";',
                'export const RATINGS = "/path/to/ratings";',
                'export const LEARNED = "/path/to/learned";',
            ],
        )
        self.assertEqual(
            json.loads(got.pop("manifest.json")),
            {"api": 2, "title": "Flashcards", "order": 105},
        )
        kept = {name: PANEL[name] for name in PANEL if name not in ("places.ts", "manifest.json")}
        self.assertEqual(got, {**kept, "README.md": "Kept by hand.\n"})

    def test_a_private_detail_stops_the_copy_and_names_its_line(self):
        home = "a home folder path"
        name = "a private name from places.ts"
        cases = [
            ("// sam's server\n", name),
            (f"// {self.entries}\n", name),
            ("// ratings are in data/deck-ratings\n", name),
            ('const c = "work/card-notes";\n', name),
            ('const d = "/home/alex/notes";\n', home),
            ('const d = "/Users/alex/notes";\n', home),
            ("// see ~/srv/other\n", home),
            ('const d = "$HOME/notes";\n', home),
            ('const d = "C:\\\\Users\\\\alex";\n', home),
            ("// ask alex@example.org\n", "an email address"),
            ('const host = "100.101.102.103";\n', "an IP address"),
            ('const host = "fd7a:115c:a1e0::1";\n', "an IP address"),
        ]
        for line, kind in cases:
            with self.subTest(line=line):
                result = self.run_script(self.commit({"engine/tree.ts": "export {};\n" + line}))
                self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
                self.assertIn(f"flashcards-panel/engine/tree.ts:2: {kind}", result.stdout.splitlines())
                self.assertNotIn(line.strip(), result.stdout)
                self.assertFalse(self.copy.exists())

    def test_a_private_name_in_a_file_name_stops_the_copy(self):
        result = self.run_script(self.commit({"engine/sam-notes.ts": "export {};\n"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn(
            "flashcards-panel/engine/sam-notes.ts: a private name from places.ts in the file name",
            result.stdout.splitlines(),
        )
        self.assertFalse(self.copy.exists())

    def test_the_kept_readme_and_the_licences_are_searched_too(self):
        commit = self.commit({"vendor/licences/yaml.txt": "Copyright Eemeli Aro\nMail alex@example.org\n"})
        write(self.copy, {"README.md": "Sam keeps this: /home/sam/data\n"})

        result = self.run_script(commit)

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/README.md:1: a home folder path", result.stdout.splitlines())
        self.assertIn("flashcards-panel/vendor/licences/yaml.txt:2: an email address", result.stdout.splitlines())
        self.assertEqual(read(self.copy), {"README.md": "Sam keeps this: /home/sam/data\n"})

    def test_a_file_that_is_not_text_stops_the_copy(self):
        result = self.run_script(self.commit({"ratings.sqlite": "SQLite format 3\0\x10\0"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/ratings.sqlite: not a text file, so it cannot be searched", result.stdout)
        self.assertFalse(self.copy.exists())

    def test_text_from_an_entry_stops_the_copy_and_names_its_line(self):
        result = self.run_script(self.commit({"engine/tree.ts": f"export {{}};\n// {ENTRY_TEXT}\n"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/engine/tree.ts:2: a run of 7 words from an entry", result.stdout.splitlines())
        self.assertNotIn(ENTRY_TEXT, result.stdout)
        self.assertFalse(self.copy.exists())

    def test_half_of_an_entry_sentence_stops_the_copy(self):
        result = self.run_script(self.commit({"engine/tree.ts": "export {};\n// A made-up answer about how a\n"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/engine/tree.ts:2: a run of 7 words from an entry", result.stdout.splitlines())
        self.assertFalse(self.copy.exists())

    def test_an_entry_sentence_wrapped_over_two_lines_stops_the_copy_at_its_first_line(self):
        result = self.run_script(self.commit({"engine/tree.ts": "export {};\n// A made-up answer about\n// how a fuse works\n"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/engine/tree.ts:2: a run of 7 words from an entry", result.stdout.splitlines())
        self.assertFalse(self.copy.exists())

    def test_text_only_in_an_html_entry_stops_the_copy(self):
        write(self.entries, {"why-a-kettle-clicks-off.html": '<p class="answer">A made-up sentence that only the html holds.</p>\n'})
        result = self.run_script(self.commit({"engine/tree.ts": "export {};\n// A made-up sentence that only the html holds.\n"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/engine/tree.ts:2: a run of 7 words from an entry", result.stdout.splitlines())
        self.assertFalse(self.copy.exists())

    def test_a_pasted_title_block_stops_the_copy(self):
        block = "title: How a fuse works\ntopic: Home\nlearned: 2027-01-02\n"
        result = self.run_script(self.commit({"engine/tree.ts": f"export {{}};\n{block}"}))

        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn("flashcards-panel/engine/tree.ts:2: a run of 7 words from an entry", result.stdout.splitlines())
        self.assertFalse(self.copy.exists())

    def test_an_unrelated_entry_that_shares_only_a_date_and_format_words_does_not_stop_the_copy(self):
        # The made-up entries and real ones share dates and format words, but no idea.
        write(self.entries, {"why-ice-floats.md": (
            "---\ntitle: Why ice floats\ntopic: Water\nlearned: 2027-01-02\nsuggested: true\n---\n\n"
            "Q: Why does ice float on water?\n\nA: Ice is less dense than liquid water.\n"
        )})
        result = self.run_script(self.commit({"engine/tree.ts": "export {};\n// learned: 2027-01-02\n// suggested: true\n// Q: How a fuse works?\n"}))

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue((self.copy / "engine" / "tree.ts").exists())

    def test_a_heading_of_fewer_than_seven_words_does_not_stop_the_copy(self):
        result = self.run_script(self.commit({"engine/tree.ts": "export {};\n// ## Key points\n"}))

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue((self.copy / "engine" / "tree.ts").exists())

    def test_an_entries_folder_that_is_missing_or_not_named_stops_the_copy(self):
        cases = [
            ("names no LEARNED folder", PANEL["places.ts"], "places.ts names no LEARNED folder"),
            ("names a folder that is not there", PANEL["places.ts"] + f'export const LEARNED = "{self.entries}-gone";\n', "is not a folder"),
        ]
        for label, places, word in cases:
            with self.subTest(label):
                result = self.run_script(self.commit({"places.ts": places}))

                self.assertNotEqual(result.returncode, 0)
                self.assertIn(word, result.stderr)
                self.assertFalse(self.copy.exists())

    def test_a_places_file_it_cannot_read_stops_the_copy(self):
        places = PANEL["places.ts"] + 'export const NOTES = join(homedir(), "notes");\n'

        result = self.run_script(self.commit({"places.ts": places}))

        self.assertNotEqual(result.returncode, 0)
        self.assertIn("places.ts", result.stderr)
        self.assertFalse(self.copy.exists())


if __name__ == "__main__":
    unittest.main()
