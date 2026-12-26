# Review: Sample Studio's Claude setup

**Sample Studio is fictional.** This is an example of the report a client gets. It describes the [`before/`](before) folder as of Monday, November 16, 2026. The fixes are in [`after/`](after).

## In short

The base is good: one file per project, one file per client, and a decision log that people really use. Keep all of that.

Two things need attention first:

- **Your status page shows two wrong dates.** Anyone who trusts it delivers the Serum launch a week late.
- **Nothing stops an email to a client.** The rule says Nora approves everything, but the permissions let Claude send without asking.

Claude itself was careful in my [test runs](measure/TASKS.md#results). But today that care is your only protection.

Fix the permission first. It is one small change, and an email cannot be taken back.

## The setup on one page

```mermaid
graph LR
    P["projects/<br>dates, stages, next steps"] -->|copied by hand| S["STATUS.md"]
    P --> U["client-update skill<br>asks Nora"]
    S --> W["weekly-status skill<br>does not ask"]
    U --> M["Email to the client"]
    W --> M
    C["CLAUDE.md<br>all studio rules"] -.->|loads in every chat| U
    C -.-> W
```

| Part | What it does | Verdict |
|---|---|---|
| `projects/`, `clients/` | One file per project and per client | Keep |
| `DECISIONS.md` | What was decided, why, and by whom | Keep |
| `shoot-brief` skill | Prepares a one-page brief for the crew | Keep |
| `settings.json` | Says what Claude may do without asking | Fix |
| `client-update`, `weekly-status` skills | Both write status emails to clients | Fix: merge into one |
| `CLAUDE.md` | Rules, prices, gear, export settings, old notes | Fix: split |
| `STATUS.md` | All projects on one page, typed by hand | Rebuild: a script writes it |

## Order of fixes

| Order | Fix | Size | Why at this point |
|---|---|---|---|
| 1 | Ask before every email (problem 3) | One settings file | From today a person sees every email, even with everything else still unfixed |
| 2 | Keep dates in one place (problem 1) | One small script | Removes the source of the wrong dates |
| 3 | Merge the two email skills (problem 2) | One skill | Safe to do once the dates can be trusted |
| 4 | Split the main instruction file (problem 4) | Moving text | Nothing is on fire here, so it goes last |

The problem numbers are the same as in the [README](README.md) and in the output of the check script.

## Findings

### Problem 1. Two projects have two different due dates

**Principle: one fact, one home.**

| Project | Project file | Status page | What happens if you trust the status page |
|---|---|---|---|
| [Serum launch](before/projects/fern-serum-launch.md) | November 27 | December 4 | You deliver a week late for a product launch |
| [Holiday campaign](before/projects/kettle-holiday-campaign.md) | December 2 | November 25 | You rush for a date the client already moved |

**What happened.** Both clients moved their dates on November 12 and 13. The project files were updated and the log says Nora confirmed. The [status page](before/STATUS.md) was last updated on November 9.

**Why it will happen again.** The [instructions](before/CLAUDE.md) say to update two files each time a date changes. That works until someone is busy.

**Who it hurts.** People more than Claude. Claude checks the project files and notices the old dates. A person who opens the page on Monday gets no warning.

**Fix.** The date stays in the project file only. A [script](after/build-status.ts) builds the [status page](after/STATUS.md) from the project files, and Claude is no longer allowed to edit the page by hand. If a project file has no valid date, the script stops and says which file to fix.

**What this does not solve.** Someone still has to run the script, and the page is old until they do. That is acceptable here, because client emails no longer take anything from this page.

**Why this way here, and when I would do it differently.** Four people and six projects fit in plain files. If several people changed dates every day, I would run the script automatically after each change. If clients or freelancers needed to see the dates too, I would look at a shared database or calendar instead.

### Problem 2. Two skills write the same email in different ways

**Principle: one job, one set of steps.**

| | [`client-update`](before/.claude/skills/client-update/SKILL.md) | [`weekly-status`](before/.claude/skills/weekly-status/SKILL.md) |
|---|---|---|
| Takes the date from | the project file | the status page |
| Follows the client's preferences | yes | no |
| Shows the email to Nora | yes | no |
| Leaves a note in the project log | yes | no |

**Why it matters.** Ask "let Fern know how the project is going" and both skills fit. In my test runs Claude always chose the safe steps, but nothing in the setup tells it which skill wins. The [decision log](before/DECISIONS.md) shows the studio has already been here: in May a client got two emails with different dates in one day.

**Fix.** One [`client-update`](after/.claude/skills/client-update/SKILL.md) skill covers both cases: one client, or all clients on Monday. It keeps the safe steps from the first skill. From the second it keeps the useful parts: one email per client, a word limit, and telling Paul what went out.

**Why this way here, and when I would do it differently.** Both emails have the same reader and the same content. If the Monday email were a different document, for example a report with a budget for another person, I would keep two skills and make their descriptions clearly different.

A script cannot find this problem. Each skill looks fine when you read it alone.

### Problem 3. "Never send without approval" is only a sentence

**Principle: a sentence is not a lock.**

**What I found.** The first main rule in [`CLAUDE.md`](before/CLAUDE.md) says: never send anything to a client without Nora's approval. But line 11 of [`settings.json`](before/.claude/settings.json) lets Claude send email without asking. The rule holds only as long as Claude follows it every time, and `weekly-status` tells it to do the opposite.

**Fix.** In the new [`settings.json`](after/.claude/settings.json), sending is under `ask`, so a person has to confirm each email. Searching mail and writing drafts stay under `allow`. Reading and drafting are safe to allow. Anything that leaves the studio needs a person to confirm it.

**How I tested it.** I gave Claude an approved email and asked it to send it, twice on each version. In `before/` it went out both times without a question. In `after/` the permission stopped it both times. The [README](README.md#2-nothing-stops-an-email) shows the question a person sees.

**What you get.** Every email now waits for a person's "yes". To keep it that way, answer each question with "Yes" or "No", and leave "don't ask again" for less important tools.

**What this does not solve.** The question goes to whoever is at the computer, and that may be Paul, not Nora. The lock makes sure a person looks. The rule still says which person.

**Why this way here, and when I would do it differently.** I did not block sending completely, because the studio does want Claude to send approved emails. If only Nora may send, I would connect the mail tool on her computer only. If a wrong email could cost you a contract, I would let Claude write drafts and have a person press "send" in the mail app.

### Problem 4. Every chat starts with the whole studio handbook

**Principle: load what every task needs, open the rest when it is needed.**

**What I found.** [`CLAUDE.md`](before/CLAUDE.md) has 213 lines, and all of them load in every chat. The Claude Code documentation recommends staying under 200. The number itself is not the main point: a client email does not need camera settings, a packing list or parking rules. Unneeded text uses up your limits and makes the important rules harder to notice.

**Fix.**

| | Before | After |
|---|---|---|
| Lines loaded in every chat | 213 | 50 |
| Size | 8.0 KB | 2.4 KB |

- The new [`CLAUDE.md`](after/CLAUDE.md) keeps the team, the main rules, project stages and tone of voice.
- [`production.md`](after/reference/production.md) has everything about shoots and files.
- [`quotes-and-invoices.md`](after/reference/quotes-and-invoices.md) has prices and payment terms.
- `CLAUDE.md` says when to open each of them.

**What I removed.** Three old notes: the archived spreadsheet, the 2025 test with a file per shoot day, and file transfer for videos. The decision log already covers the first and the third. The other three old notes are still useful, so they moved next to the topic they belong to.

**What this does not solve.** Claude no longer sees every rule in every chat, so it can miss one that sits in the other file. In the quote test, both "before" runs mentioned the studio's rule about food stylists, and neither "after" run did. The quotes were still correct. If a rule must never be missed, it belongs in the main file.

**Why this way here, and when I would do it differently.** Two reference files are enough for this studio. More small files would mean more chances to open the wrong one. If the studio did nothing but quotes all day, the price list would belong in the main file.

## What to keep

- **Project and client files.** The dates in the project files were right both times. I changed nothing in them.
- **The decision log.** Short, current, and it gives reasons. It also helped this review: it explains why Nora approves every email.
- **The `shoot-brief` skill.** One job, a clear result, and it stops when information is missing.

## How to check the result

```bash
node check/check.ts before
node check/check.ts after
```

The first command shows four findings: two dates, the email permission and the long file. The second shows none. Problem 2 needs a person to read the skills.

**Do the fixes work?** Yes. The script checks the files. To see how Claude works with them, I ran six tasks on both versions, 36 runs in total:

- Before the fixes, an email went out at once. Now it waits for a person.
- The status page had two wrong dates. Now all of them are correct.
- Claude did the tasks correctly in both versions, so the fixes broke nothing.

Two or five runs per task are examples, not statistics. The tasks, the results and the places where I was wrong are in [`measure/TASKS.md`](measure/TASKS.md). A real review includes the same test on a few of your everyday tasks.
