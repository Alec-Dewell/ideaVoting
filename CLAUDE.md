# Idea Voting

## Purpose

A learning project for vibe coding. People see ideas, vote on them and say why they matter. It runs on one computer with made-up data and a stand-in for Jira.

Explain choices in plain English, keep changes small, and help the owner understand the code.

This repository is public. Keep the detailed plan and anything about the organisation in Jira.

## Architecture

```text
Browser (React)  ->  API (Express)  ->  Database (SQLite)
                          |
                          ->  Jira interface  ->  fake Jira, later the real one
```

- The web page holds no security rules, because anyone can change what runs in their own browser. The API makes every decision.
- The app talks to Jira only through the interface in `apps/api/src/jira/client.ts`. `JIRA_MODE` picks the version, and only the fake exists. Any version must pass the tests in `contract.ts`.
- All database code is in `apps/api/src/db`. Keep it there, because it must be rewritten for Azure SQL if the app goes live.
- `apps/api/src/ideas` copies ideas from Jira and decides which ones people see. The status map for each board is in `board-statuses.ts`.
- The ideas table is only a copy of Jira. Votes and comments are not linked to it, so it can be rebuilt without losing them. Votes live only in this database.
- The approved build plan and data model are in the description of IV-14.

## Folders

```text
apps/web          the React page
apps/api          the Express API
packages/shared   data shapes used by both, written as Zod schemas
e2e               browser tests
```

## Commands

- `npm run dev`: run the app
- `npm run check`: formatting, linting, types and tests
- `npm run test:e2e`: browser tests
- `npm run format`: fix formatting
- `npm run db:reset`: delete the local database and create it again with made-up data
- `npm run db:generate`: write a migration after changing `schema.ts`. Never edit a migration that has been merged

Run `npm run check` and `npm run test:e2e` before opening a pull request.

## Code conventions

- Node runs the TypeScript files directly, so imports include the `.ts` extension, and enums and other syntax that needs compiling are not allowed.
- Check every request body with `validateBody`, and every answer the page receives with a schema from `packages/shared`.
- Add each new route to `apps/api/src/openapi.ts`, using the same schema that checks it.
- `apps/api/src/ideas/present.ts` lists every field about an idea that the page receives. Add a field there only when people should see it.
- Only `apps/api/src/current-user.ts` decides who is asking. Routes use `currentUser(res)`, and every route in `routes.ts` needs a known user.
- Voting is the bold part of the design: the card on For you, and the vote circle with a dot for each voter. Keep everything else quiet and use the colours at the top of `index.css`. Do not add points, badges or leaderboards. The reasons are in IV-36 and IV-37.
- Always show an idea's status in words, not by colour alone. A card leaves to the left only when it is skipped.
- `apps/web/src/BoardPages.tsx` loads a board's ideas once and shares them with its pages. An open idea, the filters and the search are kept in the page address, so links and the back button work.
- Staff see plain names for value areas, from `apps/web/src/areas.ts`. The data keeps the official names.
- The API listens on 127.0.0.1 only. Do not change this.
- TypeScript stays on version 6.0 until `typescript-eslint` supports version 7.

## How tickets move

Tickets are in the Jira project IV.

| Column      | Meaning                                                                                      | Who moves a ticket out                  |
| ----------- | -------------------------------------------------------------------------------------------- | --------------------------------------- |
| Scoping     | A question is open, and the answer would change what gets built or whether it is done at all | A person, once the question is answered |
| To Do       | The ticket is clear enough to start once its blockers are done                               | Whoever picks it up                     |
| In Progress | Someone is working on it, or it is waiting for review                                        | A person, after approving the work      |
| Done        | A person has approved it and any code is merged                                              | Nobody. Raise a new ticket instead      |

Scoping is about whether a ticket is clear. Labels are about who does the work. A ticket that is clear but waiting for another ticket stays in To Do.

### Labels

- `claude-code`: Claude Code does the work
- `needs-human`: a person does the work
- `in-review`: the work is finished and waiting for a person to approve it
- `needs-shaping`: the idea itself is not agreed yet

### Rules for Scoping

1. Every ticket in Scoping has an "Input needed" comment listing the open questions and who can answer them.
2. Claude Code may read, research and suggest answers in a comment. It must not build, or treat its own suggestion as the answer.
3. When a question is answered, update the description so it holds the decision.
4. A person moves the ticket to To Do when no questions are left.
5. If a question comes up during a build, stop. Comment with the exact question and who can answer it, move the ticket to Scoping and pick up another ready ticket.
6. New tickets start in Scoping unless they have no open questions.

### Rules for Claude Code

1. Pick up a ticket only if it is in To Do, is labelled `claude-code` and every ticket blocking it is in Done. Ignore five old links: IV-10 blocks IV-12, IV-10 blocks IV-14, IV-15 blocks IV-16, IV-2 blocks IV-18, and IV-3 blocks IV-4.
2. Check the column by its name. Jira counts Scoping as "in progress" in its status category.
3. Work on one round at a time. A round is one or more tickets that add up to something a person can try in the app. Agree which tickets are in it before building. Move them to In Progress and add a short plan as a comment on each.
4. Use one branch and one pull request for a round, with a separate commit for each ticket. Put the ticket keys in the pull request title and the ticket key in each commit. Use Conventional Commits. Do not start the next round until this one is merged. Give anything risky, such as sign-in or the real Jira connection, its own round.
5. When a round is ready, open the pull request. Explain what changed and why in plain English, and give the test results. Include a "Test it yourself" list: numbered steps to follow in the app, each with what should happen. Then comment on each ticket with the link and add `in-review` to it. For work without code, put the result in a comment on that ticket and add `in-review`.
6. A person tests the round and says whether it passes. If it fails, fix it in the same pull request. Never pass or merge your own work. Move the tickets to Done only after a person has passed the round and merged any code.
7. Do not widen a ticket. Raise a new one.
8. For `needs-human` tickets, draft material if asked. Do not move them.
9. Do not edit IV-1. Do not read from or write to live JPD boards.
10. Never put secrets, or staff, candidate or client data, in code, tickets or test data.
