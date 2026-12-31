# Pattern quiz

The pattern quiz is a fast second mode. It shows only the problem and asks you to pick its pattern from 4 choices. Each card takes about 10 seconds, so you can do many on a short trip. Later part: not in version 1 of the panel.

**As** the person who practises LeetCode on the commute,
**I want** to name the pattern of many problems quickly,
**so that** I can recognise a pattern in an interview in less than 2 minutes.

## Acceptance criteria

### 1. Start a quiz

- **Given** I am on any page
- **When** I open `Pattern quiz`
- **Then** I see the front of a card and 4 pattern choices under it

### 2. Pick a pattern

- **Given** I see a quiz card
- **When** I tap a pattern
- **Then** I see if my pick was right
- **And** I see the right pattern and its one-line key

### 3. Go to the next card

- **Given** I picked a pattern on a quiz card
- **When** I tap `Next`
- **Then** I see a different card and 4 new choices

### 4. See my score

- **Given** I picked a pattern on some quiz cards
- **When** I end the quiz
- **Then** I see how many I got right out of how many I tried

### 5. Quiz picks only use cards I saw

- **Given** I start a quiz
- **When** the site picks a card
- **Then** the card is one that I already saw in a practice session

### 6. The quiz does not change the schedule

- **Given** I did a quiz
- **When** I open `Practice`
- **Then** the due cards for today are the same as before the quiz

### 7. Nothing to quiz

- **Given** I did not see any card in a practice session yet
- **When** I open `Pattern quiz`
- **Then** I see the message `Practise some cards first`

## Decisions

- **The quiz is in.** You chose this on 20 Nov 2026.
- **The name `Pattern quiz`.** You chose this name on 26 Nov 2026, over `Drill`.
- **Only cards you saw.** You agreed on 6 Dec 2026. A quiz on cards you never saw tests guessing, not recall.
- **The quiz does not change the schedule.** You agreed to this on 6 Dec 2026.
- **The labels `Next` and `Practise some cards first`.** You agreed to these on 6 Dec 2026.
