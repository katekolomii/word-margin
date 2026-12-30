# Design: The annotated page

English learners read, listen, write and speak here, and keep the words they meet.
A learner meets a word while reading, and its meaning appears in the margin.

- **Character:** bookish, attentive, plain.
- **Moments:** the text being studied, and the learner's own saved words. Everything else stays quiet.
- **Signature:** the pen line under a saved word: dotted, half filled, then solid.

Tokens live in `app/globals.css`. Use them; don't write raw colors, radii or shadows in a screen.
The product is called Wordmargin. The name and logo text live in `lib/brand.ts`; never type the name into a screen: use `APP_NAME` or `<Logo />`. Page titles get it from the root layout.

## Rules

1. Playfair is for titles of 24px or more. Literata is for passages, saved words and definitions. Lato is for everything else, including smaller titles.
2. Burgundy is the only brand accent, and never means an error. Green means correct and orange means mistake; neither is decoration. Both always come with an icon or a word.
3. The word line shows a stage by shape, never by color alone. It is never used on a link.
4. Text contrast is at least 4.5:1; field borders and meaningful graphics at least 3:1.
5. Everything works with a keyboard, with a screen reader and at 320px wide.
6. No gradients, glows, emoji icons or looping animation.
7. Keep every feature. Never invent user data: hide an empty field, and say so in the interface when something could not be loaded.
8. Short sentences, no idioms, no shouting. "12 words are ready to review", not "Your streak is in danger!"

## Color

| Token | Value | Use |
| --- | --- | --- |
| `bg`, `bg2` | `#ffffff` | Page, reading surfaces, cards, fields |
| `bg3` | `#fdf3f5` | Quiet areas, hover |
| `bg4` | `#e6d5da` | Progress track, empty chart day. Never behind text |
| `text` | `#1f1418` | Ink: titles, body, figures |
| `text2`, `text3` | `#66545b` | Soft ink: secondary text, captions, icons |
| `field` | `#66545b` | Outline of a form field |
| `border`, `border2`, `border3` | `#e6d5da` | Dividers. 1.4:1, so never the outline of a field |
| `bar` | `#b9788b` | Quiet chart bars, 3:1 |
| `rose` | `#7a1533` | Accent: logo, main button, links, selection, today, the word line |
| `rose-dim`, `rose-line` | `#f8dde4`, `#d3a3b1` | Selected word or surface, and its border |
| `indigo` | `#4c0b1f` | Accent, hovered |
| `error` | `#b23a00` | Mistakes, errors, destructive actions |
| `green` | `#0b6652` | Correct answers, additions |
| `amber` | `#8a6100` | Warnings. On white only: 4.3:1 on `rose-dim` is too low |

`violet` is an old name for the accent. Use `rose` in new code.

The accent covers a few percent of a screen. Six planner sections do not get six colors: they differ by icon and name.

## Type

| Use | Family | Size / line | Weight |
| --- | --- | --- | --- |
| Page title, any title of 24px or more | Playfair | 40 / 1.15, phone 32 | 600 |
| Card or section title | Lato | 18 / 28 | 700 |
| Passage, transcript | Literata | 18 / 32, phone 17 / 30, at most 68 characters wide | 400 |
| Saved word | Literata | 20 / 28 | 400 |
| Main figure | Lato, tabular | 32 / 32, phone 24 / 32 | 400 |
| Body, fields | Lato | 16 / 24 | 400 |
| Interface, buttons, labels | Lato | 14 / 20 | 400, 700 for buttons and the active item |
| Caption | Lato | 13 / 18 | 400 |

- Titles use Playfair 600. The 400 weight stays loaded only until the last sections with small serif text are redone.
- The part of speech is in italics (Literata) and stands apart from the definition.
- 13px is the minimum (`text-xs`). Lato is loaded in 400 and 700 only; 500 and 600 don't exist in it.
- Sentence case, no wide tracking, no uppercase labels, no italic for emphasis. Titles are one color.
- Tailwind: `font-serif` (Playfair), `font-reading` (Literata), `font-sans` (Lato), sizes `text-xs`, `sm`, `base`, `lg`, `xl`.

## Spacing and shape

- 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48.
- Page: `PageShell`, 1120px wide, 16px side padding on phones, 24 from 640px, 40 from 1024px. The app shell keeps room for the menu; don't add bottom padding.
- Reading and Listening share `Study` and `useStudy`: one step at a time (add, read or listen, quiz, tutor). Learners can reopen any step they have reached. After step 1 the form becomes one line with "Change".
- Text (560 to 680px) and margin (280px) are centered together. Use `MarginLayout`; put a `MarginNote` straight after the line it explains. Without room for 560px of text, the note opens under that line.
- The margin holds word meanings. Leave it empty when there is nothing to explain.
- Menu: one floating, fully rounded bar at the bottom, on every screen size: Home, Skills, Practice, Profile. Only the current page is pink. The last three open a list above their own button, and an open list's button has a thin outline. `--nav-clearance` keeps the end of every page and focused controls clear of the bar. This replaces the side menu in BRAND.md.
- Card padding 20 on phones, 24 above. 16 between cards, 40 between sections.
- Radius: 4 for boxes, fields and pop-up lists. Buttons, choices, the menu bar, the login bar and login fields are fully rounded.
- The Dashboard keeps its first design: 900px wide, folders with a cut tab (`Folder`) and four tilted photos (`.snapshot`). Tabs and tilt stay on the Dashboard. Elsewhere, prefer space and thin lines. A box is a thin line without a shadow; only photos and things floating over the page (navigation, menus, dialogs) have one.
- Login, signup and password pages use `AuthPage`: still dots around a `NotebookPage`, and fully rounded fields (`PillField`).
- Multi-column layouts stack below 1024px, in reading order. Nothing scrolls sideways.

## The word line

`<WordMark stage="reviewing">canopy</WordMark>` in `components/ui/WordMark.tsx`.

| Stage | Line | Spoken |
| --- | --- | --- |
| `new` | Dotted | "canopy, saved word, new" |
| `reviewing` | Thin line, thick for the first half | "canopy, saved word, reviewing" |
| `mastered` | Solid, thick | "canopy, saved word, mastered" |

- Text on one line gets the drawn pen line. Text that wraps gets a CSS underline with the same shapes; "half filled" is half of the whole phrase. The component chooses.
- It redraws in 320ms when the stage changes while the word is on screen, never on page load. Pass `draw` for a word the learner has just saved. Wrapped text changes without motion.
- In a list, give each word its own `key`, or one word's line redraws for another.
- Text keeps its own color. The line is burgundy and sits below the letters.
- Always show the stage as text near the word too.
- Links are the reverse: burgundy text, bold, no underline. So a line always means "saved word" and burgundy text always means "goes somewhere".
- Only saved words get a line. The app doesn't suggest words.
- Pass `labelled` when the stage is written beside the word, so it isn't read twice.
- Stages come from the data: new, reviewing, mastered. "Mark as reviewing" in a word's note moves a new word on. In Review, right answers on three different days make a word mastered, and a wrong one starts the count again (`lib/flashcards/stage.ts`).

## Components

| Component | File | Use |
| --- | --- | --- |
| `PageShell`, `PageHeader`, `SectionTitle` | `components/ui/PageHeader.tsx` | Every page has one `h1`; cards use `h2` |
| `Button`, `ButtonLink` | `components/skills/Button.tsx` | 44px, `sm` 36px. One `primary` per view, `outline` next to it, `soft` for a lone secondary action |
| `ChoiceGroup` | `components/ui/ChoiceGroup.tsx` | Level, genre, week/month, filters |
| `Notice`, `AiError` | `components/ui/Notice.tsx`, `components/skills/AiError.tsx` | Every inline message |
| `ProgressBar` | `components/ui/ProgressBar.tsx` | Print the figure next to it |
| `Stepper` | `components/skills/Stepper.tsx` | Skill screens. It carries the numbering; titles don't repeat it |
| `WordMark` | `components/ui/WordMark.tsx` | Saved words |
| `MarginLayout`, `MarginNote` | `components/ui/MarginLayout.tsx` | Text with a margin |
| `LookupText`, `WordCard` | `components/skills/` | A text whose words open a note. One Tab stop, arrow keys inside |
| `Flashcard` | `components/flashcards/Flashcard.tsx` | Review. A burgundy cover that opens like a page. What it hides can't be read or focused until it opens |
| `BlankNotebook` | `components/ui/BlankNotebook.tsx` | Empty screens. Keep the drawing and its license together, unedited |
| `Logo` | `components/ui/Logo.tsx` | The name with a margin rule, 24px. Reads its text from `lib/brand.ts` |
| `Icon` | `components/skills/Icon.tsx` | One line set, 18px (14–16 inside small controls), stroke 1.5, text color |

Icons keep one meaning: play, pause and stop for sound, chat for the tutor, quiz for questions, flame for the streak, trash for delete, x for close.

Card: `rounded-xl border border-border2 bg-bg2`.

Field: visible label above, `bg2`, 1px `field` border, at least 44px high, 16px text on phones. The error sits under the field and is tied to it with `aria-describedby`.

Empty screen: the blank notebook, one sentence and one burgundy button.

## Accessibility

- Use real buttons, links, labels and headings. An icon-only button has an `aria-label`.
- The global focus ring is 2px burgundy. Don't remove it.
- Targets are 44px high for main controls, 24px at the very least.
- A choice exposes `aria-pressed`; the current page or step exposes `aria-current`.
- Results that appear after an action are announced with `role="status"`, errors with `role="alert"`.
- Nothing is reachable only by hover. Deleting asks first or can be undone.

## Motion

Color and opacity changes, 150–200ms, one curve (`--ease`). No entrance animation on load. Reduced motion is handled globally.
The word line is drawn with `clip-path` in 320ms, only when the learner changes the stage.
A page turns in 420ms, only from adding a text to studying it, from the email to the password (`PageTurn`), and when a flashcard opens (`Flashcard`). A new flashcard appears closed, without a turn.
