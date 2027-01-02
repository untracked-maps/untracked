# Contributing guide

Thank you for wanting to improve Untracked Maps. This guide explains how to get the project, run it locally and propose a change. Why the project is built the way it is lives in the [architecture decisions](docs/decisions), and the rules the code and the tests follow in [`AGENTS.md`](AGENTS.md).

## Prerequisites

- [Node.js](https://nodejs.org) 26 or later.
- [pnpm](https://pnpm.io), at the version pinned in `package.json`.
- [Graphviz](https://graphviz.org), only to generate the architecture documentation.
- A system [Chrome](https://www.google.com/chrome/), only to run Lighthouse on Ubuntu, whose AppArmor profile refuses the sandbox of Playwright's Chromium.

The git hooks need nothing more: prek installs their tools itself.

## Get the project

```bash
git clone git@github.com:untracked-maps/untracked.git
cd untracked
.devcontainer/setup.sh
```

The setup installs the locked dependencies, the git hooks that check each commit and each commit message, with the tools they run, and Playwright's Chromium with its system libraries, which may ask for `sudo`. pnpm refuses package versions published less than ten days ago. prek installs each hook at the version `.pre-commit-config.yaml` pins, with its own toolchain, Go included: never install a hook's tool by hand.

### In a Dev Container

Open the repository in an editor that reads [Dev Containers](https://containers.dev), such as VS Code, a JetBrains IDE or GitHub Codespaces: `.devcontainer/devcontainer.json` builds an environment with Node.js 26 and pnpm, then runs the setup. CI builds the same container and runs the commit hooks inside it, whenever a pull request changes what builds it.

### Behind a filtered network

The setup and the checks reach these hosts; allow them rather than install anything by hand:

| Hosts                                                                                                                                     | For                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `registry.npmjs.org`                                                                                                                      | the dependencies                    |
| `github.com`, `codeload.github.com`, `raw.githubusercontent.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com` | the hooks' repositories             |
| `go.dev`, `dl.google.com`, `proxy.golang.org`, `sum.golang.org`                                                                           | Go, for actionlint and gitleaks     |
| `releases.astral.sh`, `pypi.org`, `files.pythonhosted.org`                                                                                | uv and Python, for zizmor and typos |
| `cdn.playwright.dev`, `playwright.download.prss.microsoft.com`                                                                            | Playwright's Chromium               |
| `nodejs.org`                                                                                                                              | Node.js 26, where it is missing     |
| `static.rust-lang.org`, `index.crates.io`, `static.crates.io`                                                                             | Rust, for mdbook-lint               |
| `tiles.openfreemap.org`                                                                                                                   | the basemap, for Lighthouse         |

### In Claude Code's cloud sessions

`.claude/cloud-session.sh` runs at the start of each cloud session: it puts Node.js 26 in front of the image's Node.js 22, for the whole session, then runs the setup. In the environment's settings, set the network access to **Limited** with **Allow package managers**, add `go.dev`, `dl.google.com`, `releases.astral.sh`, `cdn.playwright.dev`, `playwright.download.prss.microsoft.com`, `static.rust-lang.org`, `index.crates.io`, `static.crates.io` and `tiles.openfreemap.org` to the allowed domains, and give this setup script, which installs Node.js 26 in `/opt/node26` after checking its checksum:

```bash
cd /tmp
URL=https://nodejs.org/dist/latest-v26.x
curl -fsSLO "$URL/SHASUMS256.txt"
FILE=$(grep -oE 'node-v26[.0-9]+-linux-x64[.]tar[.]xz' SHASUMS256.txt)
curl -fsSLO "$URL/$FILE"
grep " $FILE\$" SHASUMS256.txt | sha256sum -c -
mkdir -p /opt/node26
tar -xJf "$FILE" -C /opt/node26 --strip-components=1
/opt/node26/bin/npm install --global corepack@0.36.0
/opt/node26/bin/corepack enable pnpm
```

Name this environment `untracked`, and check at the start of each session that it runs there: a session can start on another environment, such as `Default`, whose network refuses the hosts above.

If a hook still fails to install, report the host the session refused: it belongs in the list above.

## Run it

```bash
pnpm dev
```

serves the app with hot reload. To see what GitHub Pages serves, with the generated documentation under `/docs`:

```bash
pnpm build
pnpm docs:build
pnpm preview
```

## Commands

| Command                          | What it does                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`                       | Serves the app with hot reload                                                     |
| `pnpm build`                     | Prerenders the site into `build/`                                                  |
| `pnpm docs:build`                | Generates the architecture documentation into `build/docs/`, after `pnpm build`    |
| `pnpm preview`                   | Serves `build/`                                                                    |
| `pnpm check`                     | Type-checks TypeScript and Svelte                                                  |
| `pnpm lint`                      | Lints and checks formatting with Biome                                             |
| `pnpm lint:fix`                  | Fixes what Biome can                                                               |
| `pnpm lint:architecture`         | Checks dependencies and folders against the architecture                           |
| `pnpm lint:unused`               | Finds unused files, exports and dependencies                                       |
| `pnpm lint:generated`            | Fails when git ignores a file under `src`, where generated code never goes         |
| `pnpm lint:duplication`          | Fails on duplicated code                                                           |
| `pnpm lint:spelling`             | Checks the spelling of the French messages                                         |
| `pnpm lint:structure`            | Checks where each kind of file lies and how it is named, with alint                |
| `pnpm lint:html`                 | Validates the built pages, after `pnpm build`                                      |
| `pnpm lint:licences`             | Checks the licence of every installed package against the allow-list               |
| `pnpm test`                      | Runs unit and component tests                                                      |
| `pnpm test:unit`                 | Runs the unit tests, without a browser, with coverage file by file                 |
| `pnpm test:component`            | Runs the component tests, in Chromium                                              |
| `pnpm test:stories`              | Runs the Storybook stories, in Chromium, with coverage file by file                |
| `pnpm test:cucumber`             | Runs the abilities' Gherkin scenarios                                              |
| `pnpm test:e2e`                  | Builds the site, runs the end-to-end tests and measures the screens                |
| `pnpm test:mutation`             | Runs mutation testing                                                              |
| `pnpm test:mutation:incremental` | Same, retesting only the mutants whose code or tests changed since the last run    |
| `pnpm test:size`                 | Checks the weight of the code and of the data, after `pnpm build`                  |
| `pnpm test:lighthouse`           | Audits the built site; on Ubuntu, prefix with `CHROME_PATH=/usr/bin/google-chrome` |
| `pnpm test:lighthouse:en`        | The English pages only, audited by an English browser                              |
| `pnpm test:lighthouse:fr`        | The French pages only, audited by a French browser                                 |
| `pnpm test:lighthouse:quick`     | Every page, with one run instead of three                                          |
| `pnpm exec prek run --all-files` | Runs every hook on every file; the tests and the audit run in CI only              |

## Branches

Work on a branch named after the change's [Conventional Commits](https://www.conventionalcommits.org) type, such as `feat/search-places` or `fix/language-switcher`, with one change per pull request: as a rule, one ability, with the shape of the data it needs and their fakes. CI warns when a pull request touches several abilities. GitHub refuses any other name: only `main` and branches starting with `build/`, `chore/`, `ci/`, `docs/`, `feat/`, `fix/`, `perf/`, `refactor/`, `revert/`, `style/`, `test/` or `renovate/` can be created. These branches require a linear history; force pushes stay allowed, to rebase them.

## Commits

- Write each commit message as a Conventional Commit: a lower-case subject without a final period, a header of at most 72 characters, and a body that says why, wrapped at 72 characters. Scopes are reserved for `deps` (Renovate) and `release` (semantic-release). The messages decide the next version: a `fix` releases a patch, a `feat` a minor version.
- The hooks check each commit and each commit message, in a few seconds; nothing runs on push. Never bypass them with `--no-verify`.

## Propose a change

1. Before a large change, open an [issue](https://github.com/untracked-maps/untracked/issues) to talk about it first.
2. Write the tests first, then the code, following [`AGENTS.md`](AGENTS.md).
3. Put every text shown in `messages/`, in every language. French text follows French typography, for example a narrow no-break space before `!`.
4. When the change takes an architecture decision, as [the rules of the decisions](docs/decisions/README.md) define it, record it as a new decision in [`docs/decisions`](docs/decisions).
5. While working, run the fast checks on what you touch: the types, Biome and Vitest. The hooks check each commit, and CI runs every check on the pull request, the types, the unused code, the tests, the audit, the end-to-end tests, mutation and Lighthouse included: they need not run locally. When CI fails, fix the cause in a new commit.
6. Open a pull request against `main`, titled as a Conventional Commit. Every job of the `Checks`, `Security` and `Pull request title` workflows must be green: `main` requires them.

Use whatever tools you like, AI included. You are responsible for what you submit and must understand it; the same checks apply, whatever helped write it.

## Issues

Each issue is classified when it is opened, along the axes large projects use:

- **Category**: GitHub's issue type, `Bug`, `Feature` or `Task`, never a label that repeats it, such as `bug` or `enhancement`.
- **Area**: one or two `area: …` labels, for the part of the app or of the code it touches. An issue that touches no single part has none.
- **Priority**: a label from `P0` to `P3`, set by the maintainer or the product owner.
- **Status**: `question` while a decision is missing, removed once it is taken; `status: blocked` when the work waits for something that no issue tracks. When an issue tracks it, GitHub's « blocked by » link says so instead.

The maintainer's tickets are the ones assigned to them, and a parent ticket is one with sub-issues: neither has a label. The issues opened by CI and by Renovate are left as they are.

## Questions and rule changes

Nothing waits for the maintainer's review: a pull request that respects the rules is merged once its checks are green, and the maintainer reads it afterwards.

- A question that the rules do not answer goes to an issue labelled `question`; the work goes on meanwhile.
- A change to a rule or a setting of the repository, such as a check, a linter, the architecture's constraints or an instruction of `AGENTS.md` or of this guide, is justified in its commit message. Once it reaches `main`, CI opens an issue labelled `rule change` with that justification and the difference, which the maintainer reviews afterwards. The files it watches are those that `.github/repository-files.json` classifies under `rules`, except `package.json` when only the versions of its dependencies change.

## Weight and audits

- A size cap is raised only with a justification in the pull request that raises it. An update of a dependency is never held back by a cap: the cap follows the measure of the update, since a held-back version is the surest way to keep a vulnerability.
- A Lighthouse audit is never rerun to make it pass: the job fails on a second attempt. A failure is fixed in a new commit, and a budget is revised from the measures of the CI runner, whose reports are kept for seven days.

## Merging

Pull requests are merged with GitHub's « Squash and merge » button, once every required check is green. `main` requires the branch to be up to date: when `main` has moved on, bring the branch up to date with « Update with rebase », or rebase it locally and push it with `--force-with-lease`, which keeps the history linear.

The squash commit takes the pull request's title, or the commit's when the branch has only one, and the messages of the branch's commits, not its description: a line that must reach `main`, such as the `Requested-by` trailer, goes in a commit of the branch.

A merge to `main` that carries a `feat` or `fix` commit releases a new version and publishes the app and its documentation to GitHub Pages.
