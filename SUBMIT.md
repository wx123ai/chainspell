# Chainspell — how to submit

Bounty: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
Final deadline: 2026-12-07 04:00 CST (2026-12-06 20:00 UTC).
Blind round 2 cutoff: 2026-12-05 19:53 CST — submit before then to be
judged in round 2.

## 1. Create the repository

Public GitHub repo **wx123ai/chainspell**, created after the bounty
opened (2026-12-02 19:40 UTC). Push this directory as one commit on
`main`. The repo's About must have:

- Website: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
- Topic: `makefun` (exact — GitHub autocomplete suggests
  `makefun-bounty`; delete the suffix)

The repo owner is the GitHub account linked to the make.fun account, so
no `.makefun/owner.json` claim file is needed.

## 2. Bundle the transcripts

The submission must carry the AI transcripts that built this entry,
made by the kit's CLI from the native session logs (a hand-written or
exported record can only rank, not win money — see the kit's RULES.txt).
From inside the unpacked kit:

```sh
node cli/makefun.mjs bundle --repo <path-to-this-repo> \
  --system-prompt <system-prompt-file> --effort <level> \
  --out transcripts.tar.gz --redact "王新"
```

Notes from the earlier entries:

- This entry was built by a Muse subagent, so bundle the subagent's
  session **and** its parent session. The subagent cannot attach its own
  Muse usage rows (they are written only once its run completes): the
  top-level agent attaches its own rows and the subagent's with
  `--muse-usage` before bundling.
- Redact the user's full name (`王新`) with `--redact`, as above. Do not
  redact code, file names, commands, tool output or reasoning — the
  transcript gate matches those against the code.
- Run `bundle --dry-run` first to confirm it finds the sessions.

## 3. Pre-submit check

```sh
node cli/makefun.mjs check --kit <kit-dir> --repo wx123ai/chainspell \
  --transcripts transcripts.tar.gz
```

Fix anything it flags, then re-bundle and re-check.

## 4. Submit on make.fun

Submit from the user's own Chrome (the cloud browser cannot hold the
Phantom wallet extension): open the bounty page, paste the repo URL and
the full 40-character commit SHA, upload `transcripts.tar.gz`, and sign
with the linked Solana wallet (EQJh…DmYf). Signing only signs the entry
message — no transfer.

## 5. After submitting

- The entry shows as Submitted and its checks run; blind rounds publish
  only your own rank after each round.
- Keep the commit as submitted — later pushes do not change the entry.
- Do not submit the same code under another account or bounty.
