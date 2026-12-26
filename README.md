# Claude setup review: a worked example

**Everything here is fictional.** Sample Studio, its team, clients, projects, prices and emails are invented. This is not client work, and any match with a real company or person is a coincidence.

## What this is for

Many small teams run part of their business on Claude: instructions, skills, permissions, project files. After a few months some of it works well, and some of it quietly breaks.

This repository shows what a review of such a setup looks like: what I look for, what I find, and how I fix it. The example is a four-person photo and video studio.

Start with the report: [`REVIEW.md`](REVIEW.md). The fixed setup is in [`after/`](after).

I run my own projects on a private Claude-based system: written rules, skills, a decision log and check scripts. I use it in my everyday work, so I can't publish it. This repository shows the same ideas on a fictional studio.

## What is wrong in the "before" setup

The [`before/`](before) folder contains four problems, put there on purpose.

| # | Problem | Where | How it is fixed |
|---|---|---|---|
| 1 | Two projects have one due date in the project file and another on the status page | [`STATUS.md`](before/STATUS.md), [Serum launch](before/projects/fern-serum-launch.md), [Holiday campaign](before/projects/kettle-holiday-campaign.md) | The date lives only in the project file, and a [script](after/build-status.ts) builds the [status page](after/STATUS.md) |
| 2 | Two skills write the same client email in different ways: one asks for approval, the other does not | [`client-update`](before/.claude/skills/client-update/SKILL.md), [`weekly-status`](before/.claude/skills/weekly-status/SKILL.md) | One [`client-update`](after/.claude/skills/client-update/SKILL.md) skill with one set of steps |
| 3 | The rule says "never send anything to a client without approval", but the permissions let Claude send email without asking | [`CLAUDE.md`](before/CLAUDE.md), [`settings.json`](before/.claude/settings.json) | Sending moved from `allow` to `ask` in [`settings.json`](after/.claude/settings.json), so a person confirms every email |
| 4 | The main instruction file loads in every chat, but most of it is rarely needed | [`CLAUDE.md`](before/CLAUDE.md) | [`CLAUDE.md`](after/CLAUDE.md) keeps the main rules, the rest moved to [files](after/reference) that Claude opens when needed |

### Why it matters

Together, these problems can send a client the wrong date:

1. The client moves the Serum launch from December 4 to November 27. The project file is updated, the status page is not.
2. On Monday `weekly-status` takes the old date from the status page.
3. If Claude follows that skill, nothing stops the email. The client reads December 4, and the owner never saw the message.

I also [tested this on Claude](measure/TASKS.md#results). It was more careful than I expected: it used the correct date and sent nothing. But a wrong date stayed on the status page in every "before" run that involved dates, and in no "after" run.

### What should stay

Not everything needs fixing. The [decision log](before/DECISIONS.md) is short, current and explains the reasons. The [`shoot-brief`](before/.claude/skills/shoot-brief/SKILL.md) skill does one job and stops when information is missing. I left both alone.

## Run the check

A small script finds problems 1, 3 and 4 and shows the file and line for each. Problem 2 needs a person: two skills can look fine one by one and still contradict each other.

You need Node.js 22.18 or newer. There is nothing to install.

```bash
node check/check.ts before
node check/check.ts after
```

The first command shows four findings, the second shows none.

The script is written for this studio. It is an example, not a general tool.

## Status

- [x] `before/`: the setup with problems
- [x] a check script that finds problems 1, 3 and 4
- [x] `after/`: the same setup with the fixes
- [x] `REVIEW.md`: the full review, with reasons and the order of fixes
- [x] `measure/`: the same three tasks on both versions, 12 runs, with results

## License

[MIT](LICENSE)
