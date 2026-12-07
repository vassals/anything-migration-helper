# Anything Migration Helper

A small, independent ZIP inventory and cutover guide for people moving their Anything apps to GitHub, Vercel, or a local setup. **[Open the browser checker](https://vassals.github.io/anything-migration-helper/).** No upload, sign-in or dependencies.

## What to do now

1. Sign in at [anything.com/migrate](https://www.anything.com/migrate), choose **Export**, select your projects, and download the emailed ZIP. Save a private backup. The editor’s **Code → Download Project** gives you the source only. [Anything’s export docs](https://www.anything.com/docs/share/export) say to push that code to GitHub yourself.
2. Select your export in the browser checker. It inventories app manifests and lockfiles, SQL dump candidates, secret-like filenames, and asset directories. If you see `EXPORT_NOTES.md`, read it locally. Check nested ZIPs separately. If your app uses PostgreSQL, verify you have the right database; the [separate database export](https://www.anything.com/docs/apps/databases#export) includes `development.sql` and `production.sql`.
3. Extract a trusted copy into a new private directory. Find the web package and workspace root. Review `package.json` before running scripts. Use the same Node version and package manager as the project. For an npm project with a lockfile and `dev`/`build` scripts, use `npm ci`, `npm run dev`, and `npm run build`; for other stacks, use their equivalent commands. Restore a reviewed dump into an empty **test** database, check counts, and test files and sign-in. Never run unknown code or SQL on your production system.
4. Copy only reviewed source files into a new private GitHub repo. Keep the export, `.env*`, credentials, SQL dumps and user uploads outside Git. Prefer staging specific files instead of `git add .`; review `git diff --cached --name-only` and the staged diff. Configure credentials separately in the host’s environment settings. If a credential was committed, rotate it; deleting the file from the latest commit is not enough.
5. [Import into Vercel](https://vercel.com/docs/git/vercel-for-github) if it supports your framework. Set the correct app root and verify a preview with a test database, object storage and auth settings. Update OAuth callbacks, API base URLs, webhooks and DNS only after testing. Plan a final data export or write freeze for an app with live users. GitHub stores source; GitHub Pages does not run a backend. Don’t release Stripe from Anything until the replacement is live.

### Dates from [Anything’s closure notice](https://www.anything.com/docs/closure)

| Date | What changes |
| --- | --- |
| Dec 11, 2026 | Editor turns off; published apps stay live. Last day to request a free move of an Anything-purchased domain to your own name.com account. |
| Dec 28, 2026 | Start a transfer to another registrar by this date; eligibility rules apply. |
| Jan 4, 2027 | Hosting ends; `.created.app` addresses can stop working. |
| Mar 4, 2027 | Unexported and unmigrated data is permanently deleted. |

## How the checker works

The static page reads the ZIP central directory using the browser File API. It does not read entry contents, run or extract anything, transmit data, store files, or display filenames. It reports filename-based hints, not a verified backup, secret scan or deployment test. ZIP64 and split archives are not supported. For a large export, list the files locally with your archive manager and use the same checklist. An unfamiliar layout can produce false negatives.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`, then open `http://127.0.0.1:8000`. Only serve the `docs` folder; keep real exports somewhere else. For tests, use `node --test` (Node.js 22+). Fixtures are synthetic and contain no real data.

## Thanks and urgent help

Thanks for using this tool. Bug reports and improvements are welcome.

Need urgent migration help? [Open an Issue](https://github.com/vassals/anything-migration-helper/issues/new) with your framework, target host, what fails, and a redacted error. Don’t attach an export, database or credentials. This is a community project, not official Anything support.

## Support this project

If the helper saved you time, tips are welcome and entirely optional. Double-check the asset, network and address before sending. Copy an address from a code block or use the buttons on the [live support page](https://vassals.github.io/anything-migration-helper/#support).

**EVM — ETH / BNB / USDC / USDT** · [Copy on the site](https://vassals.github.io/anything-migration-helper/#wallet-evm)

```text
0x4270576a87DA56553394cB18f83893d076db7037
```

**Solana — SOL / USDC (SPL)** · [Copy on the site](https://vassals.github.io/anything-migration-helper/#wallet-solana)

```text
C77QsYWRUedfQ1US7CrQWzsEkR6WrHhEFeVWYrxEdjVt
```

**Tron — USDT (TRC-20)** · [Copy on the site](https://vassals.github.io/anything-migration-helper/#wallet-tron)

```text
TEm6brM8ah5VPL2Hn3q69EUWmozxrqGjBm
```

**Bitcoin — BTC (mainnet)** · [Copy on the site](https://vassals.github.io/anything-migration-helper/#wallet-bitcoin)

```text
bc1q6pmkcmmsg6txjhcqfnqqz03ag40qdx5kmsel83
```
