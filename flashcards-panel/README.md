# Flashcards panel

This folder is a copy of the code and tests of the Flashcards panel, an Infinitary panel for practising the cards in `content/`. The running panel lives in the Infinitary Personal workspace, in `flashcards/`. Nothing runs from this copy, and it holds no ratings.

This repository is public, so two files differ from the running panel. `places.ts` holds placeholder folders, and `manifest.json` has no `origin`. To run the panel from this copy, put your own two folders in `places.ts`.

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
- a home folder path, an email address or an IP address
- a file that is not text, such as a database

A copyright line in `vendor/licences/` may hold its author's email address, because the licence requires that line.

The script does not look for people's names, computer names, web addresses, passwords, keys or ratings typed into a file. Read the whole change for those before you commit it.

## Run the tests

You need Node 24. From the root of this repository:

```sh
CARDS=content node --test 'flashcards-panel/tests/*.test.ts'
```

The tests use made-up databases in temporary folders and read the cards in `content/`. GitHub runs them on every pull request.

The screen tests skip here. They need the iPhone app's page code, which is not in this repository, so they run only on the home server. `tests/README.md` gives their setup, with the folder names of the running panel.
