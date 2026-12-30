# LangSpace design: The annotated page

English learners read, listen, write and speak here, and keep the words they meet.
The app looks like a well-used reader with notes in its margin.

- **Character:** bookish, attentive, warm.
- **Moments:** the text being studied, and the learner's own saved words. Everything else stays quiet.
- **Signature:** the pen line under a saved word, inked in as the word is learned.

Tokens live in `app/globals.css`. Use them; don't write raw colors, radii or shadows in a screen.

## Rules

1. Playfair is for titles only. Lato is for the interface. Literata is for the learner's texts and words.
2. Burgundy is the only brand accent. Error, success and warning have their own colors and always come with an icon or a word.
3. The word line shows a stage by shape, never by color alone. It is never used on a link.
4. Text contrast is at least 4.5:1; field borders and meaningful graphics at least 3:1.
5. Everything works with a keyboard, with a screen reader and at 320px wide.
6. No gradients, glows, emoji icons or decorative animation.
7. Keep every feature, wording and the order of sections. Never invent user data: if something is missing, say so in the interface.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#f7f6f4` | Page |
| `bg2` | `#ffffff` | Cards, fields |
| `bg3` | `#efedea` | Hover, raised rows |
| `bg4` | `#e4e1dc` | Progress track, empty chart day. Never behind text |
| `text` | `#1f1d1b` | Titles, body, figures |
| `text2` | `#54504b` | Secondary text |
| `text3` | `#6b655f` | Captions and icons, 4.9:1 or better |
| `field` | `#8a847d` | Field borders, quiet chart bars, 3:1 |
| `border`, `border2`, `border3` | ink at 16, 10, 6% | Hairlines between things |
| `rose` | `#7c1f35` | Accent: main button, links, selection, today, the word line |
| `rose-dim`, `rose-line` | accent at 8, 30% | Selected surface and its border |
| `indigo` | `#5c1622` | Accent, hovered |
| `error` | `#a83c14` | Errors, destructive actions |
| `green` | `#4f6b3a` | Success, correct |
| `amber` | `#80590c` | Warnings, limits |

`violet` is an old name for the accent. Use `rose` in new code.

The accent covers a few percent of a screen. Six planner sections do not get six colors: they differ by icon and name.

## Type

| Use | Family | Size / line | Weight |
| --- | --- | --- | --- |
| Page title | Playfair | 40 / 1.15, phone 32 | 400 |
| Card or section title | Playfair | 20 / 28 | 400 |
| Passage, transcript | Literata | 18 / 32, phone 17 / 30, at most 68 characters wide | 400 |
| Saved word | Literata | 20 / 28 | 400 |
| Main figure | Lato, tabular | 32 / 32, phone 24 / 32 | 400 |
| Body, fields | Lato | 16 / 24 | 400 |
| Interface, buttons, labels | Lato | 14 / 20 | 400, 700 for buttons and the active item |
| Caption | Lato | 12 / 16 | 400 |

- 12px is the minimum. Lato is loaded in 400 and 700 only; 500 and 600 don't exist in it.
- Sentence case, no wide tracking, no uppercase labels, no italic for emphasis. Titles are one color.
- Tailwind: `font-serif` (Playfair), `font-reading` (Literata), `font-sans` (Lato), sizes `text-xs`, `sm`, `base`, `lg`, `xl`.

## Spacing and shape

- 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48.
- Page: `PageShell`, 1120px wide, 16px side padding on phones, 24 from 640px, 48 from 1024px. The app shell already keeps 112px free for the navigation; don't add more bottom padding.
- Card padding 20 on phones, 24 above. 16 between cards, 40 between sections.
- Radius: tag 4, control 8, card 12. Full circles only for step numbers, the record button and progress bars.
- Cards are flat: a hairline and `shadow-card`. Only things floating over the page (navigation, menus, dialogs) use `shadow-float`.
- Multi-column layouts stack below 1024px, in reading order. Nothing scrolls sideways.

## The word line

`<WordMark stage="reviewing">canopy</WordMark>` in `components/ui/WordMark.tsx`.

| Stage | Line | Spoken |
| --- | --- | --- |
| `new` | Dots | "canopy, saved word, new" |
| `reviewing` | Left half inked, dots after it | "canopy, saved word, reviewing" |
| `mastered` | One full pen stroke | "canopy, saved word, mastered" |

- Text keeps its own color. The line is burgundy, 2–3px, and sits below the letters.
- Links are the reverse: burgundy text, bold, no underline. So a line always means "saved word" and burgundy text always means "goes somewhere".
- Only saved words get a line. Words the app merely suggests get a `bg3` background, no line.
- Pass `labelled` when the stage is written beside the word, so it isn't read twice.
- Stages come from the data: new, reviewing, mastered. Mastered needs a 21-day interval and three repetitions.

## Components

| Component | File | Use |
| --- | --- | --- |
| `PageShell`, `PageHeader`, `SectionTitle` | `components/ui/PageHeader.tsx` | Every page has one `h1`; cards use `h2` |
| `Button`, `ButtonLink` | `components/skills/Button.tsx` | 44px, `sm` 36px. One `primary` per view, `outline` next to it, `soft` for a lone secondary action |
| `ChoiceGroup` | `components/ui/ChoiceGroup.tsx` | Level, genre, week/month, filters |
| `Notice`, `AiError` | `components/ui/Notice.tsx`, `components/skills/AiError.tsx` | Every inline message |
| `ProgressBar` | `components/ui/ProgressBar.tsx` | Print the figure next to it |
| `Stepper` | `components/skills/Stepper.tsx` | Skill screens. It carries the numbering |
| `WordMark` | `components/ui/WordMark.tsx` | Saved words |
| `Icon` | `components/skills/Icon.tsx` | One line set, 18px (14–16 inside small controls), stroke 1.5, text color |

Icons keep one meaning: play, pause and stop for sound, chat for the tutor, quiz for questions, flame for the streak, trash for delete, x for close.

Card: `rounded-xl border border-border2 bg-bg2 shadow-card`.

Field: visible label above, `bg2`, 1px `field` border, radius 8, at least 44px high, 16px text on phones. The error sits under the field and is tied to it with `aria-describedby`.

Empty state: one line that says what is missing, one that says how to fill it, one button.

## Accessibility

- Use real buttons, links, labels and headings. An icon-only button has an `aria-label`.
- The global focus ring is 2px burgundy. Don't remove it.
- Targets are 44px high for main controls, 24px at the very least.
- A choice exposes `aria-pressed`; the current page or step exposes `aria-current`.
- Results that appear after an action are announced with `role="status"`, errors with `role="alert"`.
- Nothing is reachable only by hover. Deleting asks first or can be undone.

## Motion

Color and opacity changes, 150–200ms, one curve (`--ease`). No entrance animation on load. Reduced motion is handled globally.
The word line will be the one drawn motion: its ink is revealed with `clip-path`, under 400ms.
