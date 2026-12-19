---
description: Commit the finished work on a branch, push it, and open a pull request. Never merges.
disable-model-invocation: true
---

Invoke the git-workflow-and-versioning skill.

The person running this command, or telling you in chat to open the pull request, approves one round of commit, push and pull request for the current work. It approves nothing else: never merge, never force-push, never change repository settings.

`$ARGUMENTS`, if given, says what to include, what to leave out, or what to call the pull request.

1. **Look first.** Run `git status --short`, `git branch --show-current`, `git remote -v` and `git fetch`. Find the remote's default branch. Run `gh pr list --head <branch> --state all` to see whether this branch already has a pull request. With no remote, or with `gh` missing or signed out, stop and say what the person has to set up.
2. **Choose the files.** Include only the files that belong to this work. Leave out changes that were there before it, and name them. Never commit secrets: check the diff for keys, tokens, `.env` files and personal data. If you cannot tell whether a file belongs, ask. If there is nothing to commit and nothing to push, say so and stop.
3. **Check it.** Run the project's tests, plus lint and type checks where they exist. If tests fail, stop and report. If the code changed after the last review, say so in the pull request.
4. **Choose the branch.**
   - On the default branch, or on a branch whose pull request is merged or closed: create a new branch from the remote's default branch with `git switch --no-track -c <type>/<short-name> <remote>/<default>`. If commits on the old branch are not in the default branch, or git refuses because files would be overwritten, stop and ask.
   - On any other branch: stay on it.
5. **Commit.** Stage the chosen files by name, never with `git add -A`. Check `git diff --cached --stat` before you commit. Match the message style in `git log`. Make separate commits for separate concerns.
6. **Push.** `git push -u <remote> <branch>`. If it is rejected, stop and report.
7. **Open the pull request.** If the branch already has an open one, the push updated it: do not open a second. Otherwise write the description to a temporary file and run `gh pr create --base <default> --head <branch> --title <title> --body-file <file>`. Follow "Pull requests" in `CLAUDE.md`: HTML, a grouped summary first, and a flag on anything a human must read.
8. **Report.** Give the pull request link, what was left out, and the state of the checks from `gh pr checks`. Do not wait for them. Merging is the person's step.
