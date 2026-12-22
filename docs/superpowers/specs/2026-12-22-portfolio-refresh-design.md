# Portfolio refresh: resume content, 14 projects, a moving showcase

Date: 2026-12-22. Branch: `feat/portfolio-refresh` (in `C:\portfolio`, so the dev server on port 5173 shows it).

## Why

Genessis is job hunting as an AI engineer. The site still tells the older "Software Engineer" story, lists 11
projects in an order that no longer matches how he presents himself, and its Featured Projects section has
large empty bands and devices that look frozen. He wants the site, the chatbot and the resume page to say
what his newest resume says, his client work to be visible, and the projects section to feel alive.

## Goals

1. Experience, tech stack, the "Hi there" bio, the chatbot's knowledge and the resume page all follow
   `Genessis_Contreras_AI_Engineer_Resume.pdf` (Downloads, 2026-12-18), **as written** (his choice).
2. Featured Projects shows 14 projects in his new order, three of them confidential client projects.
3. No dead bands in Featured Projects; something is always moving on screen.
4. Phones scroll down through the projects like desktop does; no Next button, no swipe deck.
5. New profile photo; his own name in the contact form's placeholders.
6. Mockups (not built into the site yet) for a headline with statistics and for a career-journey graph.

## Non-goals

- Building the headline statistics or the journey graph into the site. He picks from the mockups first.
- New tests, coverage, or the full test suite. He asked for a lean build: typecheck and build at the end,
  the full QA pass afterwards. Tests are only touched so the project still compiles.
- Committing or pushing. The work stays as uncommitted changes on the branch until he says so.

## Anti-goals

- The chatbot stating anything the resume does not, or stating placeholder dates as facts.
- Any link, client detail or address for the three confidential projects.
- Popping or dropping the GitHub Desktop stash on `main` (it holds an earlier edit of `experience.ts` and
  seven resume PDFs in `Claude outputs/`).

## Decisions he made (2026-12-22)

| Question | His answer |
| --- | --- |
| Which resume drives the site | The AI Engineer PDF, as is |
| Leads Management System | Keep it, after Reviva |
| Client projects | Real names, "Client Project · Confidential", no links |
| "Always running" | Everything on screen moves |

## Approaches considered

- **Content.** (a) Rewrite the shared data files from the resume and let the site, chatbot and resume page
  read them, as they already do; (b) serve the PDF only and leave the data alone; (c) keep a separate copy
  of the text per surface. Picked (a), plus the PDF itself as a download on the resume page: one source, so
  the three surfaces cannot disagree. (b) leaves the chatbot and Experience section stale; (c) drifts.
- **Animation.** (a) One live 3D stage whose devices float all the time, with a light CSS float on the
  other rows' still images; (b) a live 3D stage per visible row; (c) only the focused row moves. He picked
  "everything moves"; (a) delivers it without a second WebGL scene, which matters on this laptop (its GPU
  process has reset under load before). (b) doubles GPU work; (c) is what he said no to.
- **Dead space.** (a) Give the device cell the same shape as the 3D composition (4.6 : 3.0), so the
  devices keep their size and only the empty bands go, and trim row padding; (b) only trim padding;
  (c) shrink the devices. Picked (a). It crops the top and bottom of some backdrop scenes, the reverse of
  the taller rows he chose in November; he was told.
- **Phones.** (a) The same list as desktop, stacked, replacing the swipe deck; (b) keep the deck and add a
  list toggle. Picked (a), as he asked; the deck's files and tests are deleted, not parked.

## The design

### Content (source: the AI Engineer PDF)

- `shared/data/profile.ts`: title "AI Engineer", tagline "Generative AI, LLM Apps & Full Stack", the
  resume's summary, phone "+63 991 397 4400", portfolio URL, training (Software Engineering Bootcamp,
  AI Enablement Bootcamp, Odoo Seminar), certifications. Education on the resume is the BSIT only; the
  senior-high entry stays available to the chatbot.
- `shared/data/skills.ts`: the resume's seven groups, verbatim: AI & LLM; AI Quality & Safety; Languages;
  Frontend; Backend & Data; Cloud & DevOps; Testing & Process.
- `shared/data/experience.ts`: both roles with the resume's titles, dates and bullets, word for word
  ("Software Engineer (Lead, Flinki)", 8 bullets; "Full Stack Developer (promoted from IT Intern)",
  7 bullets). The resume says "100+ users"; the site follows it everywhere it used to say 128.
- `shared/data/journey.ts` (new): the career path for the chatbot now and the graph later: IT Intern →
  Full Stack Developer (Inner SPARC) → Hytel's Software Engineering Bootcamp, about a month, before
  joining → QA on 5 products → Software Engineer, Lead on Flinki. Each stage's dates carry a
  `confirmed` flag; only confirmed dates reach the chatbot. He will correct the rest.
- `api/chat.ts`: knowledge base rebuilt from the data above; the hard-coded role and status lines now
  come from the data; projects grouped as work, personal and client; a rule that confidential client
  projects are described only by what is listed, with no links.
- `Resume.tsx`: laid out like the PDF (summary, skills, experience, key projects, education & training),
  with a "Download PDF" button serving the PDF itself from `public/`.
- Experience intro line, "Hi there" bio: reworded from the resume's summary. Contact form placeholders:
  "Genessis Contreras" and "genessis@company.com".
- Photo: the new desk photo, cropped 4:5, fills the holo frame (`object-cover`); it is a normal photo,
  not a cut-out like the old one.

### Projects

Order (`SHOWCASE_ORDER`), 14: Commission Monitoring System, Flinki, Switchboard, CADpractice, Talent
Management System, Mythica, Reviva, Leads Management System, unwnd.cafe, Maneho.ai, Flux, JungFPS,
Carmel Coffee POS, Dental Ioúlios.

New entries: `jungfps` (laptop + phone), `carmel-coffee-pos` (laptop + tablet), `dental-ioulios`
(PC + phone). `ProjectType` gains `'client'`; `Project` gains `confidential?: boolean`. A confidential
project shows "Client Project · Confidential", a small lock pill where "Visit site" would be, and no
link anywhere. Screenshots: `public/projects/<id>.webp`, `-tablet.webp`, `-mobile.webp`. Each new
project gets a backdrop (an existing scene in its own colours), so the live stage is never see-through.
Device stills are re-rendered (`npm run stills`) once the data, the screenshots and the cell shape are in.

### Showcase behaviour

- One list at every width. From 1024px, text and devices side by side, alternating; below that, devices
  on top and text under them; under 720px a single text column with phone-sized type.
- Device cell aspect 4.6 : 3.0 (was 16 : 14); row padding trimmed; the band between the section header
  and the first row, and the one after the last row, closed up.
- The live stage's devices float continuously (a slow bob and sway, each device slightly out of phase),
  on top of the cursor lean. Frames are drawn all the time the stage is in view, and stop when it is
  not, or when the visitor prefers reduced motion.
- Still images of the other rows float lightly in CSS while on screen (off under reduced motion). The
  still under the live stage is hidden while the stage shows, so the two never double up.

### Mockups (for him to choose)

`.superpowers/brainstorm/headline-stats-options/index.html`: three headline-statistics options and three
journey-graph options, dark and light, desktop and phone width, with placeholder numbers in one `DATA`
object. Building his picks into the site is the next piece of work.

## Constraints

- Other Claude sessions and his dev server share this working tree; edit with exact replacements, and
  never run prettier over whole files.
- GPU runs (stills, screenshots) one at a time and short.
- Tailwind reads source as text: no class names glued to variables.

## Left to the builders

The exact float amplitudes and periods, the lock pill's look, which existing backdrop scene suits each
new project, how the seven skill groups lay out in the Tech Stack block, and which now-unused props and
helpers of the deck to remove.

## My calls (not his words)

Branch name; "100+ users" site-wide; the placeholder email's spelling; keeping the senior-high entry for
the chatbot only; the download button on the resume page; the cell aspect; hiding the still under the
live stage; no commits until he asks.
