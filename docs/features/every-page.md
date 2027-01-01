# Every page

These criteria apply to every page of the flashcards. The other feature files do not repeat them. You use the flashcards on your phone on a train.

**As** the person who practises LeetCode on the commute,
**I want** the flashcards to work on my phone and keep every rating,
**so that** I can practise for the full trip and keep my progress.

## Acceptance criteria

### 1. Read every page on a phone

- **Given** I open any page on my phone
- **When** I look at the page
- **Then** I can read all the text and code without zooming
- **And** the page does not scroll sideways, except inside a code block

### 2. Do everything with taps

- **Given** I am on any page
- **When** I do a task on the page
- **Then** I can do it with taps only
- **And** no page asks me to type text

### 3. Open the flashcards from Infinitary

- **Given** I open Infinitary on my iPhone
- **When** I tap Panels, then Flashcards
- **Then** I see the practice session

### 4. Use the flashcards with a connection

- **Given** my phone has a signal
- **When** I open Flashcards in Infinitary
- **Then** I see the practice session and all the cards that are due

### 5. Open the flashcards with no connection

- **Given** my phone has no signal
- **When** I open Flashcards
- **Then** I see the message `No connection. Check your signal.`

### 6. Keep a rating when the signal drops

- **Given** I rated a card and the rating did not reach the server
- **When** I look at the card
- **Then** the card stays on the screen, and I see `Not sent`
- **When** I tap the same rating again
- **Then** the rating is saved once, and I do not lose it

### 7. See the same progress on every device

- **Given** I rated cards on my phone
- **When** I open the flashcards on my laptop
- **Then** I see the same due cards, ratings and settings as on my phone

### 8. Go between the main pages (later part)

Version 1 has no menu. The menu comes with the later parts.

## Decisions

- **Progress is the same on all devices.** You chose this on 20 Nov 2026, over progress that stays only on the phone.
- **The flashcards need a connection.** You chose this on 6 Dec 2026, because your phone has a signal most of the time. This replaces "the website works with no signal" from 20 Nov 2026.
- **The label `No connection. Check your signal and Tailscale.`** You agreed to this on 6 Dec 2026.
- **No typing.** You said on 20 Nov 2026 that you do not want to type on the commute.
- **Only you use the flashcards in this version.** You said on 26 Nov 2026 that you are the only person for now. Opening it to other people is for a later version.
- **The menu labels.** You agreed on 26 Nov 2026 to `Practice`, `Pattern quiz`, `Patterns` and `Settings`. You chose `Pattern quiz` over `Drill`.
- **The new problem controls are in `Settings`.** You agreed to this on 26 Nov 2026.
- **The panel, not the website.** You chose this on 28 Dec 2026 (plan of 28 Dec 2026). Version 1 has no home screen icon and no page menu. Both are later parts.
- **The label `No connection. Check your signal.`** It replaces the website's label, which named Tailscale. You accepted it on 30 Dec 2026, with the other words of this change.
- **The desk list has its own page in the menu.** You chose this on 26 Nov 2026, over a link inside `Practice`.
