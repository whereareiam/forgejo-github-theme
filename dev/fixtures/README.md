# Preview fixtures

Everything the local Forgejo preview shows comes from this folder. The content is invented; do not add exports from a
real instance.

```text
dev/fixtures/
  owner.json                 users, organizations and teams
  repository/
    <owner>-<name>/
      repository.json        description, labels, milestones, issues, pull requests, releases, packages
      history.json           commits, branches and tags
      commit/<id>/           the files a commit adds or changes
      action/<run>.json      one finished workflow run and its artifacts
      action/<run>.log       that run's log
```

## Change what the preview shows

Edit the files, then seed an empty volume. A repository that already exists in the preview is left as it is.

```bash
bun dev:forgejo:reset
bun dev:forgejo
```

Seeding stops with a message naming the fixture when something does not line up, for example a pull request from a
branch that `history.json` never creates. `bun vitest` runs the same checks without Docker.

## Sign in as another user

The preview signs in as `alex` / `preview` by itself. Every other user in `owner.json`, such as `sam`, has the password
`preview-fixture` (`FIXTURES.userPassword` in `dev/preview/config/constants.ts`). To sign in as `sam`, turn the
automatic sign-in off:

```bash
FORGEJO_PREVIEW_AUTO_LOGIN=false bun dev:forgejo:sync
```

Then sign out from the avatar menu and sign in as `sam` / `preview-fixture`. Start the watcher with the same variable to
keep it off while editing. A later sync without it turns the automatic sign-in back on, which only acts while nobody is
signed in, so `sam` stays signed in until signing out.

## Times

Every time is written as `daysAgo`, optionally with a `time` of day in UTC, and is resolved when the preview is seeded.
A time later than the moment of seeding is clamped to it.

## Add a repository

Create a folder under `repository/` with `repository.json` and `history.json`. Use an empty list for anything the
repository should not have; `alex-notes` is the smallest example. `acme-design-system` is the large one: its open pull
request changes 360 files over several diff pages, for checking large diffs and how fast they load. The owner must be a
user or organization in `owner.json`.

## History

Each entry in `history.json` becomes one commit. Its `id` names a folder under `commit/` whose files are copied over the
working tree, so a commit only contains what it adds or changes. Commits are applied in list order. A `branch` seen for
the first time starts at the default branch's tip at that point in the list; later commits on the same branch continue
it. Tags name a commit `id`.

A commit can also list `generated` entries, which the seeder writes after copying the commit's folder. Use them for what
the theme's own checkout should not hold:

- `{ "files": "pkg-{00..39}/file_{000..049}.ts", "content": "..." }` writes one file per path. Each `{first..last}`
  range is padded to the width of `first`. `alex-big-monorepo` uses this for 50,000 files, to check how fast the code
  view's file tree loads.
- `{ "symlink": "linked-lib", "target": "lib" }` adds a symlink.
- `{ "submodule": "vendor/docs", "commit": "<40 hex digits>" }` adds a submodule entry. Nothing is cloned; add a
  `.gitmodules` to the commit's folder for its URL.

`alex-tree-edge-cases` shows every kind, plus dotfiles and a file name with spaces, `&` and `<>`.

Commit hashes differ between seeds because the dates do. Refer to commits by `id`, never by hash.

## Issues, pull requests and releases

- `author`, `assignees` and comment authors are user logins from `owner.json`.
- `labels` and `milestone` must be declared in the same `repository.json`.
- An issue's optional `renamedFrom` is the title it is opened with; the seeder then renames it to `title`, which adds a
  title change to its timeline.
- A pull request's optional `retargetedFrom` is a branch from `history.json` it is opened against; the seeder then
  retargets it to the default branch, which adds a target branch change to its timeline. `deleteBranch` on a merged pull
  request deletes its branch with the merge, which adds a branch deletion.
- A pull request's `head` is a branch from `history.json`. Its `state` is `open`, `closed` or `merged`; a title starting
  with `WIP:` makes it a draft. A branch that starts before a later commit on the default branch is behind it, and one
  that changes the same lines as that commit conflicts with it. One that makes the same change as that commit adds
  nothing, so Forgejo would merge it as an empty commit, as `acme-webapp`'s `chore/version-bump` does.
- A pull request's `reviews` come from users other than its author. A `state` of `approved`, `changes_requested` or
  `commented` submits a review with its `body`, which only an approval may leave empty, and each of its `comments` opens
  an unresolved conversation on a `line` of the new file at `path`. `requested` asks the user for a review that has not
  come yet, so it only fits an open pull request and takes an empty `body` and no `comments`. Reviews are submitted
  before a pull request is merged or closed.
- `branchProtections` protect a branch with `requiredApprovals` and the `statusChecks` its pull requests must pass. A
  workflow run's job reports the check `<run name> / <job id> (<event>)`, such as `CI / test (pull_request)`; a required
  check that no run reports stays pending. `protectedFiles` lists glob patterns, such as `.forgejo/workflows/*.yml`, of
  files that only an administrator may merge changes to. The rules are added after the last pull request that is merged
  or closed, so they never block it, and before the open ones, which Forgejo tests against them when they are opened;
  list open pull requests after the merged and closed ones.
- `mergeScheduledBy` names the user who scheduled the merge for when the checks succeed. The checks reach the database
  after seeding, so Forgejo schedules the merge instead of merging; the pull request's required checks must not all
  pass.
- Issues, pull requests and comments list their `reactions`, each a `content` from Forgejo's default reactions (`+1`,
  `-1`, `laugh`, `hooray`, `confused`, `heart`, `rocket`, `eyes`) and the `users` who reacted with it. Reactions by
  `alex` show as the signed-in user's own.
- A release's `tag` may be one from `history.json` or a new one, which a draft usually wants. Each entry in `assets` is
  uploaded as a file with the given text content.
- Packages are generic packages owned by the repository's owner.

## Workflow runs

Forgejo's API cannot create a finished run, so runs are written into the database. Each `action/<run>.json` lists its
jobs and their steps with a status of `success`, `failure`, `cancelled` or `skipped` and a duration in seconds. The
run's `commit` is a commit `id`, and for a `pull_request` event its `ref` is the pull request's branch. Each job also
reports a commit status, which is what shows as the check mark beside the commit.

The log beside it supplies the lines for every step:

```text
::job build
::step Set up job
docker(version:v9.1.0) received task of job build
::step bun run build
built in 412ms
```

`Set up job` and `Complete job` are steps Forgejo adds to every job by itself. List them to give them log lines and a
duration; they are not stored as steps.

A run's `artifacts` lists what it uploaded, which the run page lists by name; use `[]` for a run without any. Each
artifact holds one file, its `path` inside the archive and its text `content`, and downloads from the run page as a zip.
A kept artifact lasts Forgejo's default 90 days from its run. One with `expired: true` expired a day after its run, so
its run must be at least a day old; Forgejo still lists it, without a download link, and its file is gone.

## After a Forgejo upgrade

The database rows for timestamps, the activity feed, workflow runs and commit statuses follow the schema of the Forgejo
version pinned in `dev/docker-compose.yml`. When a column they write is missing or a new required column appears,
seeding stops and names the table and column. Adjust the writers under `dev/preview/fixtures/database/`.
