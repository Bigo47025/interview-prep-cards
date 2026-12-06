<div align="center">

<a href="https://bigo47025.github.io/interview-prep-cards/"><img src="docs/hero.png" alt="Interview Prep Cards deck of behavioral questions" width="100%"></a>

# Interview Prep Cards

**104 common interview questions, a STAR answer builder, a practice timer, and saved answers you can print or export.**

<a href="https://bigo47025.github.io/interview-prep-cards/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="No sign-up" src="https://img.shields.io/badge/No_sign--up-0f172a?style=for-the-badge">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/interview-prep-cards/)

</div>

A free deck of interview flashcards that helps you prepare real answers, not just read questions. Each card says what the interviewer is usually looking for. Write your answer with the STAR builder (Situation, Task, Action, Result), hear how long it would take to say, then practice against a timer and rate yourself. Everything stays in your browser.

## Features

| Area | What it does |
| --- | --- |
| **The deck** | 104 questions: 13 openers ("Tell me about yourself"), 20 behavioral, 12 situational, 48 role-specific and 11 questions to ask them. Every card has a "what they're looking for" tip |
| **Role starter sets** | Software & IT, Data & analytics, Customer service & retail, Sales, Healthcare, Warehouse & skilled trades, Office & admin, and Managers & team leads |
| **STAR builder** | Four guided boxes with examples, a live "how it sounds" preview, word count, time to say it out loud, and gentle hints (say what *you* did, add a number to the result, trim a long setup) |
| **Practice mode** | One card at a time, a countdown ring (1 to 3 minutes), shuffle, show your saved answer, rate it (needs work, getting there, nailed it), keyboard shortcuts |
| **Find cards fast** | Filter by category, role, answered, not answered or starred, plus search; shuffle the deck; add your own questions |
| **Saved answers** | Saved automatically in your browser. Download as Markdown, back up and restore as JSON, or print a clean answer sheet |

## Screenshots

Real headless-Chrome captures. The sample answer is made up.

| STAR builder | Practice mode |
| :---: | :---: |
| <img src="docs/screenshots/star-builder.png" width="440" alt="STAR answer builder with live preview and speaking time"> | <img src="docs/screenshots/practice.png" width="440" alt="Practice card with countdown timer and rating buttons"> |

| My answers | On a phone |
| :---: | :---: |
| <img src="docs/screenshots/answers.png" width="440" alt="Saved answers list with export buttons"> | <img src="docs/screenshots/mobile-practice.png" width="220" alt="Practice mode on a phone"> |

## How it works

```js
// assets/js/prep.js: the four STAR boxes become one spoken story, timed at a relaxed 140 words a minute
function starText(a) {
  const parts = [a.s, a.t, a.a, a.r].map((x) => String(x || '').trim()).filter(Boolean);
  return parts.map((p) => (/[.!?]$/.test(p) ? p : p + '.')).join(' ');
}
```

## Privacy

No account and no server. Answers, stars and your own questions are saved in your browser's local storage. The page has a strict Content Security Policy with `connect-src 'none'`, so nothing can be sent anywhere. Use **Backup (.json)** to move your answers to another device.

## Tech

Plain JavaScript, HTML and CSS with native `<dialog>` and an SVG timer ring. No frameworks, no build step.

## Run locally

```bash
python3 -m http.server 8080   # then open http://localhost:8080
npm test                      # 7 unit tests (question bank, STAR text, timing, filters, export, backup checks)
npm install && npm run test:e2e   # desktop and phone browser test (needs Chrome)
```

## Project structure

```
interview-prep-cards/
├── assets/
│   ├── css/
│   │   ├── app.css
│   │   └── base.css  # shared look of the free career toolkit
│   ├── img/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon.svg
│   └── js/
│       ├── app.js  # the page: deck, editor, practice mode, answers
│       ├── prep.js  # STAR text, speaking time, filters, export, backup checks (unit-tested)
│       └── questions.js  # the 104 questions, categories and roles
├── docs/  # README images
│   ├── screenshots/  (8 files)
│   ├── hero.png
│   └── social-preview.png
├── tests/
│   ├── e2e.cjs  # desktop and phone browser test
│   └── prep.test.js  # unit tests
├── index.html  # the app (GitHub Pages serves it from the repo root)
├── LICENSE
└── package.json
```

## Notes and limits

- The questions are common, general interview questions written for this project. Real interviews vary by company and field.
- Answers live in one browser. Private-browsing windows erase them when closed, so download a backup.

## Part of the free career toolkit

[Resume Builder](https://bigo47025.github.io/resume-builder/) · [Cover Letter Builder](https://bigo47025.github.io/cover-letter-builder/) · [Job Application Tracker](https://bigo47025.github.io/job-application-tracker/) · [Job Finder Extension](https://bigo47025.github.io/job-finder-extension/) · [Job Post Decoder](https://bigo47025.github.io/job-post-decoder/) · **Interview Prep Cards**

## License

[MIT](LICENSE). Free to use, copy and change.
