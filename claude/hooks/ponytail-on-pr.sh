#!/bin/sh
# PostToolUse(Bash), every project: after `gh pr create` prints a new PR URL,
# have Claude review that PR in a new session so the review starts from fresh context.
url=$(jq -r 'select(.tool_input.command | test("(^|[;&|\\n]\\s*)gh\\s+pr\\s+create"))
  | .tool_response | tostring | [scan("https://github\\.com/[^/\\s\"]+/[^/\\s\"]+/pull/[0-9]+")] | last // empty' 2>/dev/null)
[ -n "$url" ] || exit 0
jq -n --arg url "$url" '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: (
  "Pull request " + $url + " was just opened. The user asked (via their hook) for every new PR to get a ponytail review in its own session. "
  + "Start it now with mcp__ccd_session__start_session: initiation \"user_asked\", context \"fresh\", use_worktree false, title \"Ponytail review: " + $url + "\", "
  + "brief: run the ponytail:ponytail-review skill on " + $url + " (its diff against the base branch, reading connected code), use subagents where they help, "
  + "and report ranked findings; change no code and post nothing to GitHub. "
  + "If start_session is not available (plain CLI), run that same review in a fresh subagent instead. Then continue with what you were doing.")}}'
