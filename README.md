# Idea Voting

A learning project: a website where people can see ideas, vote on them and say why they matter. It runs only on your own computer and uses made-up data.

So far it is a skeleton. The page checks that it can reach the API, and nothing else.

## Set up

1. Install [Node.js](https://nodejs.org/) 26. The exact version used by the automated checks is in `.nvmrc`.
2. In this folder, run:

   ```sh
   npm install
   npx playwright install chromium
   ```

   The second command downloads the browser used by the browser tests.

## Run the app

```sh
npm run dev
```

Then open:

- the page: <http://127.0.0.1:5173>. It should say "Connected to the API."
- the Swagger page, which describes the API: <http://127.0.0.1:5173/api/docs/>

Press `Ctrl+C` to stop.

To see what happens when the API is down, run only the page with `npm run dev -w @idea-voting/web`.

## Check your changes

| Command            | What it does                                                   |
| ------------------ | -------------------------------------------------------------- |
| `npm run check`    | Checks formatting, linting and types, then runs the tests      |
| `npm run test:e2e` | Runs the browser tests. It starts the app if it is not running |
| `npm run format`   | Fixes the formatting                                           |

The same checks run on every pull request.

## The database

The app keeps its data in one file, `apps/api/data/idea-voting.db`. It is created with made-up people and votes the first time you run the app, and it is never added to Git.

To delete it and start again, stop the app and run `npm run db:reset`.

## If something goes wrong

- **"Unsupported engine":** you have a different version of Node. Install version 26.
- **"Port 5173 is already in use" or "EADDRINUSE":** the app is already running in another window. Stop that one first.

## Settings

There are no secrets, and the app runs without any settings.

| Setting         | Default                        | What it does                                                                       |
| --------------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| `JIRA_MODE`     | `fake`                         | Which Jira to use. Only the fake one exists, so the API refuses to start on `real` |
| `DATABASE_FILE` | `apps/api/data/idea-voting.db` | Where the database is kept                                                         |
| `PORT`          | `3001`                         | The API's port. Leave it alone, because the page expects the API there             |
