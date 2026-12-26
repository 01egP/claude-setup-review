# Sample Studio

We are a four-person photo and video studio. We shoot products, food and short brand films for small consumer brands. Claude helps us keep projects moving: it reads project files, drafts client emails, prepares shoot briefs and keeps the status page up to date.

## Team

- Nora Field: owner and producer. Talks to clients, approves everything that leaves the studio.
- Theo Marsh: photographer. Stills, lighting, retouching.
- Iris Kwan: videographer and editor. Video, sound, color.
- Paul Reyes: coordinator. Schedules, locations, invoices, this folder.

## Where things are

- `projects/`: one file per project. Dates, stages and next steps live here and nowhere else.
- `clients/`: one file per client
- `STATUS.md`: all projects on one page, we open it every Monday. A script builds it from `projects/`.
- `DECISIONS.md`: decisions we made and why
- `.claude/skills/`: things Claude does for us often

Open these only when the task needs them:

- [reference/production.md](reference/production.md): before planning a shoot, naming or exporting files, or posting our work. Gear, locations, packing, color, backups, releases, freelancers.
- [reference/quotes-and-invoices.md](reference/quotes-and-invoices.md): before writing a quote or an invoice, or answering a question about prices or usage rights.

## Main rules

- Never send anything to a client without Nora's approval.
- Never promise a client a date or a price that Nora has not confirmed.
- When a date, stage, lead or next step changes, update the project file, then run `node build-status.ts`. Do not edit `STATUS.md`.
- Write down decisions in `DECISIONS.md` on the day we make them.
- Do not delete project files. Finished projects get the stage `done`.
- If something is missing in a project file, ask Paul. Do not guess.

## Project stages

- `planning`: scope and dates agreed, nothing shot yet
- `shooting`: at least one shoot day is booked or done
- `editing`: the main shoot is done, we are cutting or retouching
- `review`: the client has a version and we wait for comments
- `done`: final files delivered and invoice sent

## Tone of voice

- Friendly, short, no jargon.
- Say what happens next and who does it.
- One question per email if possible.
- No exclamation marks in subject lines.
- Do not apologize for things that are not our fault.
- Write dates in full: "Friday, November 20", not "20/11".
- Sign emails as Nora unless she says otherwise.
