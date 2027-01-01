# ADR-0029: Copy the panel's code to this repo with a script

**Status:** Accepted (2027-01-01)

## Context

The panel runs from the Personal workspace, because only that program runs a panel with its own server, and the ratings file needs it. This repo is public, so the panel's code also goes here as a copy. The owner chose a copy in this repo, next to the cards and the specs (plan of 28 December 2026, decision 10).

Options: a copy in this repo made by a script, commands in a README that a person follows, no copy on GitHub.

## Decision

A Python script makes the copy. It replaces `places.ts` with made-up folders, then searches every other file for a private folder, the owner's account name, or an e-mail or IP address. It stops with no copy if it finds one. Otherwise it writes the copy, and a pull request carries it.

## Consequences

- The repo is public, so the panel's code is public too.
- The two private folder names stay in `places.ts`, which never goes to GitHub. A fresh copy from GitHub needs that file written again.
- A check finds what a reminder misses, but the script only finds what it searches for.
- ADR-0014 is superseded by this record.
- A README of commands lost, because it leaves the check to a person reading by eye.
