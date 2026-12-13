# Caltech Simulator

- Push tested changes directly to `main` unless Robert explicitly requests another workflow. Skip feature branches and pull requests by default.
- Check the latest remote `main` before pushing. Preserve concurrent edits and never force-push.
- Run `npm test` and `npm run build` before pushing.
- After pushing, check the GitHub Pages deployment and the [live simulator](https://robertboy18.github.io/caltech-simulator/). Report whether the update is live, pending, or blocked.
