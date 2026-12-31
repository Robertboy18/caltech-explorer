# Documentation gardener

Keep the [developer map](../ARCHITECTURE.md) useful to someone opening the project for the first time. Preserve the [player guide](README.md) and keep [AGENTS.md](../AGENTS.md) short. Link to a single maintained explanation for each topic.

## Review routine

1. Use a dedicated docs worktree. Check `git status --short --branch` and the [coordination record](local-integration.md#coordination). For a local handoff, use `git diff --name-status <last-reviewed-sha> <candidate-sha>` and `node scripts/docs-gardener.mjs <candidate-sha>`. For a main review, fetch the latest main and use `origin/main` as the target. On the first pass, check the developer map against the current tree.
2. Review only affected documentation. Verify paths, headings, test names and package scripts against that revision. Check that someone can locate the implementation, reference and test for a task such as moving a café register or adding a shared room action.
3. Batch small Markdown fixes for the lead. Record the reviewed SHA and unresolved questions in the worktree's ignored `.cache/` directory. If nothing changed, leave tracked files alone.

A daily pass is sufficient. Keep this off the merge path and avoid full browser or inference runs. Leave policy changes, code moves, merges and deployment to the lead. Preserve other worktrees and concurrent edits.

## Optional local checks

After fetching, run `node scripts/docs-gardener.mjs origin/main` from the repository root. Use `HEAD` for a committed feature branch. The command reads the selected Git tree, including its package scripts. It reports missing files, common path and command references, and likely broken heading links in the three root guides. Check outgoing links in affected nested guides separately. A missing root guide is a finding. Uncommitted copies never fill gaps. This pass runs without inference or a checkpoint.

For a changed revision, a reviewer with the free local Swift route available can run `node scripts/docs-gardener.mjs origin/main --local`. It requests one cited claim per available root guide through the read-only ALBLR launcher. The script verifies that the quotes exist in distinct tracked files at that commit. Read the evidence before acting. Matching quotes alone cannot establish that a claim is true.

The last complete report and its commit share one ignored file at `.cache/gardener/checked.json`. A checksum detects edits to the validated quotes or guide list before a repeated commit can skip the model. A failed, partial or unsupported review leaves the previous report intact. If an interrupted process leaves `.cache/gardener/running/` behind, confirm no review is active and move the draft aside before retrying. Preserve an invalid report separately for investigation. Neither command installs a job, edits documentation, publishes results or replaces an existing launcher.
