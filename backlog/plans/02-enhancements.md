# Plan: Implement Customizable Prompts, Model, and Save Flow

## Goal
Add user-facing configurability and a save workflow on top of the TypeScript/Deno foundation.

## Acceptance Criteria
- [ ] A `--model` flag overrides the default model name.
- [ ] A `--prompt` flag selects a prompt file from the prompts directory.
- [ ] Default directories are created on first run:
  - `~/.local/share/yt-summarize/summaries`
  - `~/.local/share/yt-summarize/prompts`
- [ ] A default prompt file exists at `~/.local/share/yt-summarize/prompts/default.md` and is used when no `--prompt` is given.
- [ ] After printing the summary, the tool interactively offers to save it to the default summaries directory.
- [ ] If the user confirms, the summary is persisted and the saved path is printed.

## Tasks

### 1. XDG directory setup
- [ ] On startup, resolve `$XDG_DATA_HOME` (fallback `~/.local/share`).
- [ ] Compute base dir: `<xdg-data-home>/yt-summarize`.
- [ ] Ensure `summaries/` and `prompts/` subdirectories exist (`mkdir -p`).
- [ ] Seed `prompts/default.md` with the current hardcoded prompt if it does not already exist.

### 2. Prompt loading
- [ ] If `--prompt <name>` is provided, resolve `<prompts-dir>/<name>.md`.
- [ ] If omitted, resolve `<prompts-dir>/default.md`.
- [ ] Read the prompt file content and pass it to `pi`.
- [ ] Exit with a clear error if the requested prompt file is missing.

### 3. Model customization
- [ ] Add `--model <name>` CLI flag.
- [ ] Default remains `opencode-go/kimi-k2.5`.
- [ ] Pass the model name to `pi --model <name>`.

### 4. Save workflow
- [ ] After printing the summary, prompt the user: `Save summary to <summaries-dir>? [y/N]`.
- [ ] On "yes" (y/Y):
  - Generate a filename. Use a safe slug derived from the video title (fetch via `yt-dlp --print title` or similar), or fall back to a timestamp + video ID.
  - Write the summary to `<summaries-dir>/<filename>.md`.
  - Print the saved path.
- [ ] On "no" (n/N or Enter), exit cleanly.

### 5. Help and UX
- [ ] Add `--help` output documenting all flags and defaults.
- [ ] Print a one-line notice when the default prompt file is auto-created for the first time.

## Out of Scope
- No configuration file (e.g., TOML/JSON) for defaults; stick to CLI flags and filesystem conventions.
- No remote prompt fetching.
