# Plan: Convert to TypeScript (Deno)

## Goal
Replace the existing `summarize` zsh script with a Deno TypeScript executable, preserving all current behavior while establishing a foundation for CLI flags, configuration, and interactivity. The new entrypoint is `yt-summarize.ts`.

## Rationale
- The existing script is a 30-line zsh glue script with hardcoded values.
- Adding long CLI flags (`--prompt`, `--model`), XDG path resolution, and interactive prompts in zsh is brittle.
- TypeScript gives us structured argument parsing, path manipulation, and easier testing as the tool grows.
- Deno is chosen for zero-config TypeScript execution and a strong standard library.

## Acceptance Criteria
- [ ] The new entrypoint runs as `deno run --allow-all yt-summarize.ts <url>` and behaves identically to the current zsh script.
- [ ] The zsh script is removed from version control.
- [ ] `deno.json` (or `deno.jsonc`) exists with task aliases (e.g., `deno task run <url>`).

## Tasks

### 1. Scaffold the Deno project
- [ ] Create `deno.json` with `"tasks": { "run": "deno run --allow-all yt-summarize.ts" }`.
- [ ] Add `yt-summarize.ts` as the new entrypoint.

### 2. Reproduce existing behavior in TS
- [ ] Accept a single positional argument: the YouTube URL.
- [ ] Create a temporary directory via `Deno.makeTempDir()`.
- [ ] Shell out to `yt-dlp` with the same flags as the zsh script.
- [ ] Construct the `pi` command with the same hardcoded prompt and model (`opencode-go/kimi-k2.5`), pipe the VTT file, and capture stdout to a temp summary file.
- [ ] Print the summary to stdout.
- [ ] Print debug info (temp dir paths) on completion.
- [ ] Ensure the temp directory is cleaned up on success and failure.

### 3. Quality & cleanup
- [ ] Add a basic smoke test or run the script against a known short video to verify output.
- [ ] Update any README or usage docs.
- [ ] Delete the old `summarize` zsh script.

## Out of Scope
- No new CLI flags beyond the existing `<url>` positional arg.
- No prompt customization.
- No model customization.
- No interactive save flow.
- No default directories (`~/.local/share/youtube-summarize/...`).
- These belong to the follow-up enhancement plan.
