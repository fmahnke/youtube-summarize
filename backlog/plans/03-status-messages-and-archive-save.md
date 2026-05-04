# Plan: Status Messages and Archive Save

## Goal
Improve UX with informative progress output and persist the full artifact set (summary + source files) rather than only the summary markdown.

## Acceptance Criteria
- [ ] Before starting `yt-dlp`, a status line is printed to stderr: e.g. `Downloading subtitles for <url>...`
- [ ] Before invoking `pi`, a status line is printed to stderr: e.g. `Sending transcript to <model>...`
- [ ] When the user confirms the save workflow, the tool creates a **new subdirectory** inside `summaries/` instead of a single `.md` file.
- [ ] The subdirectory name is derived from the video (slugified title, or timestamp + video ID fallback), e.g. `my-video-title/`.
- [ ] Inside that subdirectory, the tool saves:
  - `summary.md` — the LLM-generated summary.
  - `transcript.vtt` — the downloaded subtitle file.
- [ ] After saving, the tool prints the path of the **subdirectory** to stderr.
- [ ] The temp directory is still removed on success; the save step copies files into the persistent archive directory.
- [ ] All status/save messages go to stderr so stdout remains clean for piping the summary.

## Tasks

### 1. Status messages
- [ ] Add `console.error("Downloading subtitles for", url, "...")` immediately before the `yt-dlp` invocation.
- [ ] Add `console.error("Sending transcript to", model, "...")` immediately before the `pi` invocation.
- [ ] Verify that no stray stdout output is introduced; all diagnostics must use stderr.

### 2. Archive directory structure
- [ ] Change `generateFilename()` to return a directory name (no `.md` extension), e.g. a slug or timestamp string.
- [ ] On save confirmation:
  - Compute `archiveDir = <summaries-dir>/<dirname>`.
  - Ensure the directory exists (`mkdir -p` equivalent).
  - Write `summary.md` inside it.
  - Copy the discovered `.vtt` transcript file into it as `transcript.vtt`.
  - Print `Saved to <archiveDir>` to stderr.

### 3. Edge cases
- [ ] If the archive subdirectory already exists, append a counter or timestamp to avoid overwriting, or prompt for overwrite (keep it simple; appending `-1`, `-2`, etc. is fine).
- [ ] Gracefully handle missing transcript file during the copy step (should not happen in normal flow, but avoid crashing).

## Out of Scope
- No progress bars or live percentage updates.
- No compression/archiving (zip/tar); keep it as a plain directory.
