# Documentation gardener

Keep the [developer map](../ARCHITECTURE.md) useful to someone opening the project for the first time. Preserve the [player guide](README.md) and keep [AGENTS.md](../AGENTS.md) short. Link to a single maintained explanation for each topic.

## Review routine

1. Use a dedicated docs worktree. Check `git status --short --branch` and fetch the latest main. Compare the last reviewed main commit with `origin/main` using `git diff --name-status <last-reviewed-sha> origin/main`. On the first pass, check the developer map against the current tree.
2. Review only affected documentation. Verify paths, headings, test names and package scripts against that revision. Check that someone can locate the implementation, reference and test for a task such as moving a café register or adding a shared room action.
3. Batch small Markdown fixes for the lead. Record the reviewed SHA and unresolved questions in the worktree's ignored `.cache/` directory. If nothing changed, leave tracked files alone.

A daily pass is sufficient. Keep this off the merge path and avoid full browser or inference runs. Leave policy changes, code moves, merges and deployment to the lead. Preserve other worktrees and concurrent edits.
