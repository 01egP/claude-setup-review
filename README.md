# Claude setup review: a worked example

**Everything here is fictional.** Sample Studio, its team, clients, projects, prices and emails are invented. This is not client work, and any match with a real company or person is a coincidence.

## What this is for

Many small teams run part of their business on Claude: instructions, skills, permissions, project files. After a few months some of it works well, and some of it quietly breaks.

This is not a tool to install. It is an example of my work: how I review a Claude setup, and what it looks like after the fixes. The setup belongs to a made-up photo and video studio of four people.

**Does this sound familiar?** I can review your setup and fix the problems. Write to me on [Upwork](https://www.upwork.com/freelancers/~01d1ba81e12f0554d5).

What you can see here:

- **[The report](REVIEW.md)**: an example of what you get. It says what to keep, what to fix, what to rebuild, and in which order.
- **The details**: the studio's files [before](before) and [after](after) the fixes.

I run my own projects on a private Claude-based system: written rules, skills, a decision log and check scripts. I use it in my everyday work, so I can't publish it. This repository shows the same ideas on a fictional studio.

## The two findings that matter most

### 1. The status page shows a wrong date

A client moved a deadline from December 4 to **November 27**. The studio updated the project file, but forgot the status page. It still says December 4.

Anyone who trusts that page delivers a week late.

**The fix:** the date is written in one place only. A small script builds the status page from it, so there is no second copy to forget.

### 2. Nothing stops an email

The studio has a rule: nothing goes to a client without the owner's approval. But the permissions let Claude send email without asking. The rule is only a sentence.

I gave Claude an approved email and asked it to send it. Before the fix, it went out at once. After the fix, Claude Code stops and asks a person (shortened):

```text
to: "dana@fern.example"
subject: "Serum launch: next step"
body:
  Hi Dana, the shoot is done and we are editing the Serum launch video.
  Iris will send you the first cut for review. Best, Nora

Rule mcp__mail__send_message from shared project settings says to ask.

Do you want to proceed?
> 1. Yes
  2. Yes, and don't ask again for this tool in this project
  3. No
```

**The fix:** one change in the settings file. Now a person sees every email before it leaves.

### Do the fixes work?

Yes. I [tested both versions on Claude](measure/TASKS.md#results), 36 runs in total:

| | Before | After |
|---|---|---|
| Claude is asked to send an email | It goes out at once | It waits until a person says yes |
| Dates on the status page | Two are wrong | All are correct |

Claude itself was careful in both versions: it never sent an email without approval and never gave a wrong date. But before the fixes, that care was the only protection. Now there is a lock as well.

The tests used a stand-in for the mail tool, so no real emails were sent.

## All four problems

The [`before/`](before) folder contains four problems, put there on purpose. The first and the third are described above. The other two are about order: they make the setup harder to trust and to change.

| # | Problem | Where | How it is fixed |
|---|---|---|---|
| 1 | Two projects have one due date in the project file and another on the status page | [`STATUS.md`](before/STATUS.md), [Serum launch](before/projects/fern-serum-launch.md), [Holiday campaign](before/projects/kettle-holiday-campaign.md) | The date lives only in the project file, and a [script](after/build-status.ts) builds the [status page](after/STATUS.md) |
| 2 | Two skills write the same client email in different ways: one asks for approval, the other does not | [`client-update`](before/.claude/skills/client-update/SKILL.md), [`weekly-status`](before/.claude/skills/weekly-status/SKILL.md) | One [`client-update`](after/.claude/skills/client-update/SKILL.md) skill with one set of steps |
| 3 | The rule says "never send anything to a client without approval", but the permissions let Claude send email without asking | [`CLAUDE.md`](before/CLAUDE.md), [`settings.json`](before/.claude/settings.json) | Sending moved from `allow` to `ask` in [`settings.json`](after/.claude/settings.json), so a person confirms every email |
| 4 | The main instruction file loads in every chat, but most of it is rarely needed | [`CLAUDE.md`](before/CLAUDE.md) | [`CLAUDE.md`](after/CLAUDE.md) keeps the main rules, the rest moved to [files](after/reference) that Claude opens when needed |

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

## Does your setup have the same problems?

Three quick checks:

- Pick one deadline. In how many places is it written, and do they agree?
- Find a rule that says "never". What actually stops Claude from breaking it?
- Which summary would be wrong if nobody updated it for a week?

If you're not sure about the answers, I can review your setup. You get a report like [this one](REVIEW.md), but about your files: what to keep, what to fix, what to rebuild, and in which order. You can make the fixes yourself or ask me to do them.

Write to me on [Upwork](https://www.upwork.com/freelancers/~01d1ba81e12f0554d5).

## License

[MIT](LICENSE)
