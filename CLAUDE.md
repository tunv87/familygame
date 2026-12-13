# Trò chơi gia đình (familygame)

Web + app iOS/Android: React + Vite + TypeScript, Firebase Realtime Database (online rooms),
PWA, Capacitor. Games in `src/games/` (caro, numbers, coganh, oanquan, noitu, cangua, caudo),
online code in `src/online/`, rules in `database.rules.json`.

## Working with the owner

- Reply in Vietnamese, short and plain (the owner is not a developer). Steps for the owner
  go as numbered lists with the exact place to click.
- Never ask for secrets in chat; the owner types tokens into GitHub/Google/Cloudflare.
- Commit and push only to the branch the session was given. Create a PR and merge it only when the
  owner says so ("tạo PR và gộp", "PR & merge"). After a squash merge, sync the branch with
  `git fetch -q origin main && git merge -q -s ours origin/main -m "Merge main (squash of #N, same tree)"`
  and stop watching the PR.
- Never skip or disable tests; re-run a flaky CI job at most once.
- The Browsers workflow runs only on main and by hand (saves Actions minutes): for a PR that
  changes screens, start it on the PR branch (`gh api -X POST repos/tunv87/familygame/actions/workflows/browsers.yml/dispatches -f ref=<branch>`).
- Merge only what has no errors: every CI check on the PR's last commit is green, and no run of
  that commit failed (a "flaky" failure counts). If one failed, even on main too, find the cause,
  fix it in the PR and wait for green before merging.
- When `database.rules.json` changes, tell the owner to paste it into Firebase Console.
- Progress sheet "Familygame – Tiến độ dự án" (Google Sheet id
  `1eutkdPr7W6zX-IuyXDa9LwesCOMoXSb-a63A9uMdzaE`): tab `Công việc` (ID, Giai đoạn, Công việc,
  Người làm, Trạng thái = Xong/Chưa làm/Chờ, Chờ việc, Ngày xong, Ghi chú). Read only the rows needed.
  Tabs `Test_Cases` and `Bug_Report` hold owner-reported cases/bugs.

## Commands

Unset the agent proxy for anything that starts the Firebase emulators:
`env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy <cmd>`.

- Unit: `npx vitest run` · rules: `npm run test:rules` · e2e: `npm run e2e`
- QA suite: `npx firebase emulators:exec --only auth,database --project demo-familygame "npx playwright test --config qa/playwright.qa.config.ts <files> --trace off"`
- Mobile browsers: `--config qa/playwright.browsers.config.ts --project=mobile-chrome|mobile-safari`
- Store screenshots: `npm run store:screenshots`; build: `npm run build`
- Regenerated `qa/evidence` screenshots: discard with `git checkout -- qa/evidence` unless wanted.

## Keeping token use low

- Keep command output short: pipe through `tail -n 30` / `grep`, use `--reporter=line` (or `dot`)
  for Playwright, read only the failing part of CI logs.
- Delegate long test runs and CI-log digging to the `qa-runner` agent (cheaper model); it returns
  only a summary.
- Read files by range; don't re-read files just edited.
- Do not create recurring scheduled check-ins; the owner messages when there is work.

## Hosting

Branches: `main` = daily work, deployed only to the test copy (Firebase preview channel `staging`);
`production` = live site. Release = workflow "Lên production" (PR `release/*` → `production` whose
tree equals main); hotfix = cherry-pick (`-x`) onto `release/*` from `origin/production`. Merge release
PRs only when the owner says so and checks are green. Never force-push production. See `docs/release-flow.md`.
Deploy workflow: GitHub Pages unless repo variable `HOSTING=firebase`, then Firebase Hosting
(project `vb1-familygame`, secret `FIREBASE_SERVICE_ACCOUNT`), domain trochoigiadinh.com.
See `docs/hosting-firebase.md`. Post-deploy QA (`qa/post-deploy.mjs`) writes to the sheet.

## Game rules worth remembering

- Cờ cá ngựa: two dice used one by one (one horse takes both or two horses one each, `used`
  bitmask); 56-cell track through the 4 centre corner cells; start cell next to the stable;
  leave the stable with 1 or 6; bonus roll on 1-1, 1-6, 6-6; home steps 1–6 climbed with the
  exact next number. Edge cases: `src/qa/rules-audit.test.ts`.
- Online rooms: everyone presses Ready (`rooms/{code}/ready/{uid}`) before a game starts;
  reactions at `rooms/{code}/reactions/{uid}`.
- Đố dân gian (`caudo`): riddles in `data/caudo/*.json` → `node scripts/build-caudo.mjs` builds
  `src/games/caudo/riddles.json` (answers base64). Online 2–4 players, first right answer = 1 point.
