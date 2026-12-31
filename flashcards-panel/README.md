# Flashcards panel

This folder is a copy of the code and tests of the Flashcards panel, an Infinitary panel for practising the cards in `content/`. The running panel lives in the Infinitary Personal workspace, in `flashcards/`. Nothing runs from this copy, and it holds no ratings.

This repository is public, so two files differ from the running panel. `places.ts` holds placeholder folders, and `manifest.json` has no `origin`. To run the panel from this copy, put your own folders in `places.ts`: the cards, the ratings and the entries.

The four packages in `vendor/` are kept as files, with their licence texts in `vendor/licences/`.

## Copy the next version

Run the script from the root of this repository, on the computer that holds the workspace. It takes the files from a commit, so work that is not committed stays out. Set `panel` to the folder of the workspace. In the last line, put the commit that the line before it printed in place of `COMMIT`.

```sh
panel=/path/to/personal-workspace
git -C "$panel" log -1 --format=%H -- flashcards
python3 scripts/copy_panel.py "$panel" COMMIT
```

The script replaces everything in this folder except this README. It searches every file first, this README too. If it finds one of these, it names the file and line and copies nothing:

- a folder named in `places.ts`, two folder names from it side by side, or the account name in it
- a line of 25 characters or more from an entry in the entries folder that `places.ts` names as `LEARNED`. Shorter lines, such as headings, are not searched.
- a home folder path, an email address or an IP address
- a file that is not text, such as a database

If `places.ts` names no `LEARNED` folder, or that folder is not there, the script copies nothing, because it cannot search for entry text.

A copyright line in `vendor/licences/` may hold its author's email address, because the licence requires that line.

The script does not look for people's names, computer names, web addresses, passwords, keys, ratings typed into a file, or entry text that is shorter than 25 characters or reworded. Read the whole change for those before you commit it.

## Run the tests

You need Node 24. From the root of this repository:

```sh
CARDS=content node --test 'flashcards-panel/tests/*.test.ts'
```

The tests use made-up databases in temporary folders and read the cards in `content/`. GitHub runs them on every pull request.

The screen tests skip here. They need the iPhone app's page code, which is not in this repository, so they run only on the home server. `tests/README.md` gives their setup, with the folder names of the running panel.
