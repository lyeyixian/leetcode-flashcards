"""Copy the Flashcards panel into flashcards-panel/ from a committed version.

Usage: python3 scripts/copy_panel.py WORKSPACE COMMIT [repository root]

This repository is public. places.ts holds the private folders, so a
placeholder takes its place, and the manifest loses its origin. The script
searches every file of the copy first and writes nothing if it finds a private
detail. The README.md of the copy is kept by hand, and is searched too.
"""

import ipaddress
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

SOURCE = "flashcards"
COPY = "flashcards-panel"
README = "README.md"

HOME_PATH = re.compile(
    r"/(?:home|Users)/[^/\s\"'`]+|(?<![\w/.])/root/|~/[\w.-]{2,}"
    r"|\$\{?HOME\}?/|[A-Za-z]:[\\/]+Users[\\/]"
)
EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}")
# Candidates only: ipaddress decides whether each one is an address.
ADDRESSES = (
    re.compile(r"(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?!\w|\.\d)"),
    re.compile(r"(?<![\w:.])[0-9A-Fa-f]{0,4}(?::[0-9A-Fa-f]{0,4}){2,7}(?![\w:])"),
)
PLACE = re.compile(r'export const (\w+) = "(/[^"\\]+)";')
# The folder of the private repository's entries, named in places.ts.
ENTRIES = "LEARNED"
# Runs of this many words from an entry are searched for. Shorter runs, such as
# headings, also occur in ordinary code and in the made-up fixtures.
ENTRY_WORDS = 7
WORD = re.compile(r"[a-z0-9]+")
TAG = re.compile(r"<style.*?</style>|<[^>]*>", re.IGNORECASE | re.DOTALL)
# A date, with its time when it has one. A run of words never crosses one, so entries
# that share a date and format words such as learned or suggested are not linked.
DATE = re.compile(r"\d{4}-\d{2}-\d{2}(?:T[\d:]+)?")


def git(workspace, *args):
    done = subprocess.run(["git", "-C", str(workspace), *args], capture_output=True)
    if done.returncode:
        sys.exit(done.stderr.decode(errors="replace").strip())
    return done.stdout


def committed(workspace, commit):
    """The panel's files at that commit, as {path inside the panel: bytes}."""
    files = {}
    for entry in git(workspace, "ls-tree", "-r", "-z", commit, "--", SOURCE + "/").split(b"\0"):
        if not entry:
            continue
        meta, path = entry.split(b"\t", 1)
        mode, _, blob = meta.decode().split()
        name = path.decode().removeprefix(SOURCE + "/")
        if not mode.startswith("100"):
            sys.exit(f"{name} is a link or a submodule, so it cannot be copied")
        files[name] = git(workspace, "cat-file", "blob", blob)
    return files


def places(text):
    """{name: folder} from places.ts, which may hold only comments and plain folders."""
    found = {}
    for line in text.splitlines():
        if not line.strip() or line.lstrip().startswith("//"):
            continue
        place = PLACE.fullmatch(line.strip())
        if not place:
            sys.exit('places.ts has a line that is not: export const NAME = "/folder";')
        found[place[1]] = place[2]
    if not found:
        sys.exit("places.ts names no folder, so there is nothing to search for")
    return found


def private_names(folders):
    """Each folder, the account name, and each two folder names that are side by side."""
    names = set()
    for folder in folders:
        parts = [part for part in folder.split("/") if part]
        names.add(folder.rstrip("/"))
        if parts[0] in ("home", "Users") and len(parts) > 1:
            names.add(parts[1])
            parts = parts[2:]
        # One folder name alone, such as "content", is an ordinary word.
        names.update("/".join(pair) for pair in zip(parts, parts[1:]))
    return {name.lower() for name in names}


def entry_runs(folder):
    """Each run of ENTRY_WORDS words in the entries' .md and .html files, as a tuple of lower-case words.

    An HTML file's tags and styles are dropped, so only its text counts. Everything
    else counts as written, front matter keys included, because a copied file
    may paste them. Dates end a run, on both sides of the check.
    """
    if not folder.is_dir():
        sys.exit(f"The {ENTRIES} folder in places.ts is not a folder, so entry text cannot be searched for")
    runs = set()
    for path in folder.rglob("*"):
        if path.suffix not in (".md", ".html") or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".html":
            text = TAG.sub(" ", text)
        runs.update(words for words, _ in word_runs(text))
    return runs


def word_runs(text):
    """Each run of ENTRY_WORDS words in the text that holds no date, with the line where it starts."""
    tokens = []
    for number, line in enumerate(text.splitlines(), 1):
        for i, piece in enumerate(DATE.split(line.lower())):
            if i:
                tokens.append((None, number))
            tokens.extend((word, number) for word in WORD.findall(piece))
    for i in range(len(tokens) - ENTRY_WORDS + 1):
        window = tokens[i:i + ENTRY_WORDS]
        words = tuple(word for word, _ in window)
        if None not in words:
            yield words, window[0][1]


def entry_run_lines(text, runs):
    """The line numbers where a run from an entry starts in the text."""
    return {line for words, line in word_runs(text) if words in runs}


def is_address(candidate):
    if not any(c.isdigit() for c in candidate):
        return False
    try:
        ipaddress.ip_address(candidate)
    except ValueError:
        return False
    return True


def private_details(name, data, names, runs):
    """Yield one line for each private detail in a file, without repeating it."""
    where = f"{COPY}/{name}"
    if any(private in name.lower() for private in names):
        yield f"{where}: a private name from places.ts in the file name"
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        text = "\0"
    if "\0" in text:
        yield f"{where}: not a text file, so it cannot be searched"
        return
    for number, line in enumerate(text.splitlines(), 1):
        at = f"{where}:{number}:"
        if any(private in line.lower() for private in names):
            yield f"{at} a private name from places.ts"
        if HOME_PATH.search(line):
            yield f"{at} a home folder path"
        # A licence must keep its author's copyright line, address and all.
        author = name.startswith("vendor/licences/") and line.startswith("Copyright ")
        if EMAIL.search(line) and not author:
            yield f"{at} an email address"
        if any(is_address(m[0]) for pattern in ADDRESSES for m in pattern.finditer(line)):
            yield f"{at} an IP address"
    for number in sorted(entry_run_lines(text, runs)):
        yield f"{where}:{number}: a run of {ENTRY_WORDS} words from an entry"


def main(workspace, commit, root):
    commit = git(workspace, "rev-parse", "--verify", commit + "^{commit}").decode().strip()
    files = committed(workspace, commit)
    if "places.ts" not in files or "manifest.json" not in files:
        sys.exit(f"{SOURCE}/ at {commit} has no places.ts or no manifest.json")
    if README in files:
        sys.exit(f"{SOURCE}/{README} would take the place of the copy's own {README}")

    folders = places(files["places.ts"].decode("utf-8"))
    if ENTRIES not in folders:
        sys.exit(f"places.ts names no {ENTRIES} folder, so entry text cannot be searched for")
    names = private_names(folders.values())
    runs = entry_runs(Path(folders[ENTRIES]))
    files["places.ts"] = (
        "// Placeholders. Put the folder of the cards, the folder for the ratings and the folder of the entries here.\n"
        + "".join(f'export const {key} = "/path/to/{key.lower()}";\n' for key in folders)
    ).encode()
    manifest = json.loads(files["manifest.json"])
    manifest.pop("origin", None)
    files["manifest.json"] = (json.dumps(manifest, indent=2) + "\n").encode()

    copy = Path(root, COPY)
    kept = copy / README
    searched = {**files, README: kept.read_bytes()} if kept.exists() else files
    found = [line for name in sorted(searched) for line in private_details(name, searched[name], names, runs)]
    if found:
        print(*found, sep="\n")
        print(f"Nothing was copied: {len(found)} private details in {SOURCE}/ at {commit}")
        return 1

    if copy.exists():
        for old in copy.iterdir():
            if old.name == README:
                continue
            shutil.rmtree(old) if old.is_dir() and not old.is_symlink() else old.unlink()
    for name, data in files.items():
        path = copy / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    print(f"Copied {len(files)} files from {SOURCE}/ at {commit} into {COPY}/")
    print(f"Found no private name, home folder path, email address, IP address or entry text, searched {len(runs)} runs of {ENTRY_WORDS} words from the entries")
    return 0


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else Path(__file__).parents[1]))
