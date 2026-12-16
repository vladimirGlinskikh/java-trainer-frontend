# java-trainer-frontend

The Java trainer interface. The home page is the course catalog. A course shows its modules, lessons, and the progress of that course. A lesson is the explanation and the exercises: pick an answer, predict the output, fill a blank in code, or write a class in the editor. The answer goes to the server at once, and the explanation appears under the card. A new course added to the backend catalog shows up here without editing these pages.

The server is the sibling app `backend`. It listens on port 8080. The API, the courses, and the sandbox are described in its `README.md`.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- A running backend at `http://127.0.0.1:8080`

Exercises where the learner writes code also need the backend image `java-trainer-runner:1`. The other three types work without Docker.

## Run

```bash
npm install
npm run dev
```

Vite opens the interface at http://localhost:5173 and proxies `/api` to `http://127.0.0.1:8080`. The browser talks only to the interface port. The code does not set a separate API address.

If the backend does not answer, the outline keeps the server message or the line `Error <code>`.

The header has an `RU` / `EN` switch. The choice is stored in `localStorage` under `trainer-locale`. With no saved choice, the language comes from the browser: English when the browser language starts with `en`, otherwise Russian. API requests send `Accept-Language`. Learner progress does not depend on the language.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with the `/api` proxy |
| `npm run build` | TypeScript check and a build into `dist` |
| `npm run preview` | Serves `dist` on port 5173, with the same proxy |
| `npm run lint` | Runs `oxlint` |

`preview` listens on every interface and allows any `Host`. The same is how the interface starts inside the application image: the container runs `npm run build`, then `npm run preview`.

## Pages

| Path | Screen |
| --- | --- |
| `/` | Course catalog |
| `/courses/:id` | Course outline |
| `/lessons/:id` | Lesson |
| anything else | The same catalog |

On the catalog the header shows only the trainer name and the language switch. Inside a course or a lesson the header shows that course’s title and a bar: how many exercises are solved out of all of them. While the course list is loading, there is no bar.

### Catalog

A card takes the title, the summary, the level, and the color from `GET /api/courses`. The color is the `accent` field: `blue`, `teal`, `amber`, or `violet`. If the course continues another one, the card has the line “Continues the course …”. The button opens the outline: “Open course”, “Continue”, or “Review lessons”, depending on how many exercises are already solved.

### Outline

A large block names the course and counts the solved exercises. The button opens the first lesson that still has an exercise left:

- when none are solved — the server’s `startLabel`, or “Open course” if it is missing;
- when all are solved — “Open the first lesson”;
- otherwise — “Continue”.

“Reset progress” appears after the first solved exercise of this course. The browser asks for confirmation, then the interface calls `DELETE /api/courses/{id}/progress` and clears the marks of this course only.

Below that are the module cards. Each one has a number, a short summary, and the lesson list. A green mark sits on a lesson whose exercises are all solved.

### Lesson

On the left is a sticky list of the current course’s lessons, with the current one highlighted. On the right are the course title, the module, the heading, the theory, and the exercise cards. At the bottom are “Previous lesson” and “Next lesson”. The neighbor is taken inside the same course. On the last lesson the second link goes back to that course’s outline.

Theory, prompts, and explanations are Markdown, including GitHub Flavored Markdown tables and strikethrough. Code fragments in the theory are drawn as a dark monospace block.

While the lesson loads, the page shows the spinner “Opening the lesson…”. An unknown id shows the server’s error text.

Changing the language requests the lesson again, and the page opens at the top.

## Exercises

A card is numbered from one inside the lesson. An exercise that is already solved arrives with a “Solved” badge and an explanation. After a new correct submission the explanation appears in the same place, and the mark in the lesson list and the counter in the header update at once.

| Type | What the learner sees | What is sent in `answer` |
| --- | --- | --- |
| `CHOICE` | Options as a radio group. A line of code is shown in monospace | `{ "choiceId": "b" }` |
| `PREDICT` | The fragment and an output field. Each line is as `println` prints it | `{ "text": "3" }` |
| `FILL` | A template line, with an input where `___` was | `{ "blanks": ["2026"] }` |
| `CODE` | A Monaco editor with the starter and the file name | `{ "code": "..." }` |

“Check” stays disabled while the answer is empty: no option is selected, the output field is only spaces, some blank is empty, or the editor has no text. During the request the button shows a spinner. For a `CODE` exercise the label changes to “Checking…”.

The editor uses a dark theme, the Java language, a tab of four spaces, and the JetBrains Mono font. “Restore starter” puts back the `starter` from the server. A solution can be sent with the button or with Ctrl+Enter (Cmd+Enter on macOS). Under the editor a note says the class and the method signatures stay as in the starter.

A correct answer is highlighted green, a wrong one red. The text comes from `message`. The `explanation` is rendered under it with the same Markdown. A network error, a 400, and a 503 are shown in a separate red block. For the sandbox that is, for example, “Sandbox image was not found” or “The sandbox is busy”.

## Progress

On the first visit the browser creates a UUID and stores it in `localStorage` under `jt-learner`. Requests for the catalog, a course, a lesson, progress, and a check send that UUID in the `X-Learner-Id` header.

On startup the interface reads the catalog and the progress in parallel. A course outline is loaded when the course page or a lesson page opens. Memory keeps the set of solved exercise ids. Clearing site data, or another browser, starts progress over: the server remembers records by UUID, and the UUID lives only in this browser.

Changing the language requests the catalog and the outlines again. The set of solved exercises stays the same: the ids do not depend on the language.

## Layout

```
src/
  main.tsx          entry point, router, and store
  App.tsx           header and routes
  i18n.tsx          interface strings and the RU / EN switch
  api.ts            requests to /api
  learner.ts        UUID in localStorage
  store.tsx         catalog, course outlines, solved set, reset
  types.ts          shapes of the server responses
  pages/            catalog, outline, and lesson
  components/       lesson list, exercise cards, Markdown
```

A new exercise type starts with a type in `types.ts` and a branch in `components/Tasks.tsx`. Button labels and screen headings are edited in `i18n.tsx`. Course wording is edited in `backend`: Russian text in `content/courses/`, English text in `content/i18n/en/`.
