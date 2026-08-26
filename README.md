# Tic Tac Toe

A responsive, accessibility-minded Tic Tac Toe game built with React and TypeScript. The player competes against a deterministic CPU, with randomized marks and starting turns on every match.

The application has no backend and stores the current player name and match only in React memory. Refreshing the page starts a new session.

## Current state

The game is a complete single-player browser experience. A player can enter a name, play a full match against the CPU, review every move, quit back to the landing page, edit their name after a finished game, and start a clean rematch. Wins, draws, illegal moves, turn ownership, and terminal-board locking are enforced by a framework-independent game module.

The current version is intentionally small in scope:

- Local single-player games against one CPU opponent
- No accounts, multiplayer, saved scores, routing, backend, or browser persistence
- A deterministic priority-based CPU that does not calculate optimal moves
- An S3-hosted static build, with optional invalidation of an externally managed CloudFront distribution

Last verified on 2026-08-26: the full `npm test` pipeline passes 21 unit tests and 5 Chromium end-to-end tests.

## Features

- Player name entry with a `Player` fallback
- Randomized X/O assignment and starting player
- Predictable, beatable CPU opponent
- Complete move history, current-turn status, win detection, and draw detection
- Locked illegal moves and terminal boards
- Editable player name and clean rematches after each game
- Keyboard-operable controls, visible focus states, screen-reader labels, and live status announcements
- Unit coverage for the game engine and Playwright coverage for full browser game loops
- Terraform-managed S3 hosting and GitHub Actions CI/CD using short-lived AWS OIDC credentials

## Technology

- React, TypeScript, and Vite
- Vitest for pure game-module tests
- Playwright with Chromium for end-to-end tests
- Terraform and AWS S3 for hosting
- GitHub Actions for continuous integration and deployment

No router, state-management library, CSS framework, component library, or runtime service is required.

## Local development

Node.js 20 or newer is required.

```bash
npm ci
npm run dev
```

Vite listens on container port 5173. Open the forwarded URL shown by VS Code, or `http://localhost:5173` when the port is forwarded to the same host port.

The included dev container installs Node.js 20, the AWS CLI, GitHub CLI, and Codex, and forwards ports 5173 and 4173. Terraform and the Playwright browser are not installed by the container definition, so install them separately when those workflows are needed.

Install Chromium and its Linux dependencies before the first Playwright run:

```bash
sudo npx playwright install --with-deps chromium
```

On a machine where the browser system libraries are already present, `npx playwright install chromium` is sufficient.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run strict TypeScript checks |
| `npm run test:unit` | Run the game-module unit suite once |
| `npm run test:unit:watch` | Run unit tests in watch mode |
| `npm run test:e2e` | Run the Playwright browser suite |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm test` | Run type-checking, unit tests, build, and Playwright |
| `npm run preview` | Serve the production build locally |
| `npm run deploy` | Build and sync to `$TIC_TAC_TOE_BUCKET` |

## Architecture and game rules

The pure game engine is in `src/game/game.ts`. Its `GameState` owns the nine-cell board, ordered move history, current turn, winner, status, human/CPU marks, and controller assignments. It has no React or browser dependencies. `src/App.tsx` owns the landing/game screen transition, session-scoped names, and the coordination of one CPU response after each accepted human move. `src/main.tsx` only mounts the application.

`createGame` accepts an optional random function. Production uses `Math.random`; unit and browser tests inject controlled values so every role and starting-turn scenario is repeatable.

Both players place marks through `playMove`, which rejects out-of-range, occupied, out-of-turn, and post-game moves without changing the existing state. After every accepted move it checks all eight winning lines, then checks for a draw. The CPU selects the first open cell in this order:

```text
center → top-left → top-right → bottom-left → bottom-right → top-middle → middle-left → middle-right → bottom-middle
```

This makes the CPU deterministic and intentionally beatable. It always chooses the first available cell in the list; it does not look ahead, block threats deliberately, or prefer an immediate win except when the priority order happens to do so.

## Testing strategy

The Vitest suite covers:

- Both random assignment boundaries
- Immutable move updates and ordered history
- Every row, column, and diagonal win
- Draws and post-game locking
- Occupied, out-of-turn, non-integer, and out-of-range moves
- CPU priority, turn ownership, and one-move-per-turn behavior

The Playwright suite controls randomness immediately before starting a match and covers:

- Landing-page greeting, custom names, and the `Player` fallback
- Name retention after quitting
- A complete human win
- A CPU opening move and complete CPU win
- Board locking, visible history, post-game name editing, and clean rematches
- Disabled occupied cells

Run everything exactly as CI does with:

```bash
npm test
```

Playwright failure artifacts are written to `test-results/`. HTML reports, when enabled, are written to `playwright-report/`. Both directories are ignored by Git.

## AWS infrastructure

The Terraform configuration in `infra/` creates:

- A globally unique S3 bucket using the project name and AWS account ID by default
- Static website configuration and a read-only public website policy
- A narrowly scoped IAM role that can synchronize only this website bucket
- A GitHub OIDC provider when the AWS account does not already have one

The selected S3 website option exposes an HTTP-only public endpoint and requires public read access to website objects. If the AWS account or organization enforces S3 Block Public Access, use CloudFront with origin access control instead. Terraform in this repository does not provision CloudFront, but the deployment workflow can invalidate an existing distribution after an upload.

### Provision once

Authenticate the AWS CLI and confirm the intended account before applying:

```bash
aws sts get-caller-identity
terraform -chdir=infra init
terraform -chdir=infra plan
terraform -chdir=infra apply
```

Defaults target `us-west-2` and the `Axian-Inc/ai-tic-tac-toe-lab` repository's `main` branch. Override values without editing committed files, for example:

```bash
terraform -chdir=infra apply \
  -var='github_owner=your-github-owner' \
  -var='github_repository=your-repository'
```

An AWS account can have only one GitHub Actions OIDC provider. If one already exists, supply it:

```bash
terraform -chdir=infra apply \
  -var='github_oidc_provider_arn=arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com'
```

Repositories that have opted into GitHub immutable OIDC subject claims can provide the exact subject with `github_oidc_subject`. The default is the standard branch-scoped subject:

```text
repo:Axian-Inc/ai-tic-tac-toe-lab:ref:refs/heads/main
```

### Configure GitHub Actions

Read the Terraform outputs:

```bash
terraform -chdir=infra output
```

Create these GitHub repository variables under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Value |
| --- | --- |
| `AWS_ROLE_ARN` | `github_deploy_role_arn` Terraform output |
| `AWS_S3_BUCKET` | `bucket_name` Terraform output |
| `AWS_REGION` | `us-west-2` |
| `AWS_CLOUDFRONT_DISTRIBUTION_ID` | Optional CloudFront distribution ID when the bucket is served through CloudFront |

These are identifiers, not long-lived credentials. The workflow requests a short-lived AWS session through GitHub OIDC.

When `AWS_CLOUDFRONT_DISTRIBUTION_ID` is set, the deployment role also needs
`cloudfront:CreateInvalidation` and `cloudfront:GetInvalidation` for that distribution. The current
production distribution is `ER31OETIW9O3K`; it is managed outside this Terraform configuration.

Pull requests targeting `main` run type-checking, unit tests, the production build, Playwright,
Terraform formatting, and Terraform validation. A successful merge produces a push to `main`,
uploads the verified `dist/` artifact, and deploys that exact artifact to S3. Hashed assets receive
long-lived immutable caching while `index.html` is configured for revalidation. Existing hashed
assets are retained so cached pages continue to work during a rollout. When a CloudFront ID is
configured, the workflow invalidates the distribution and waits for the refresh to finish.

The deployed URL is available after provisioning:

```bash
terraform -chdir=infra output -raw website_url
```

### Manual deployment

After the infrastructure exists, deploy from an authenticated local shell with:

```bash
TIC_TAC_TOE_BUCKET="$(terraform -chdir=infra output -raw bucket_name)" npm run deploy
```

Unlike the CI deployment, this command uses a single `aws s3 sync --delete`. It removes remote objects that are absent from the new build and does not apply the CI workflow's separate cache-control policies.

## Project structure

```text
src/
  main.tsx           React entry point
  App.tsx            Landing screen, game screen, and session coordination
  game/              Pure engine, public types, and unit tests
tests/e2e/            Full Playwright user journeys
infra/                S3 and GitHub OIDC Terraform
.github/workflows/    CI and main-branch deployment
.devcontainer/        Node 20 development-container definition
*.config.ts           Vite, Vitest, and Playwright configuration
```
