# Plan: Batch URLs, Auto-Save, URL in Summary, and Index

## Goal
Enable batch processing of multiple videos, support non-interactive save workflows, and improve the persistence layer by embedding source URLs in summaries and maintaining a master index file.

## Acceptance Criteria
- [ ] The tool accepts **one or more** positional `<youtube-url>` arguments and processes each sequentially.
- [ ] A `-y, --yes` flag bypasses the per-video save confirmation prompt; summaries are saved automatically.
- [ ] Every saved `summary.md` begins with the original YouTube URL (e.g., as a markdown line at the top).
- [ ] An `index.md` is maintained at `$XDG_DATA_HOME/yt-summarize/summaries/index.md`.
- [ ] Each save appends a markdown link to `index.md` where:
  - The link text is the video title.
  - The link target is the relative path to the saved `summary.md` (e.g., `./<dirname>/summary.md`).

## Tasks

### 1. Multi-URL argument parsing
- [ ] Change the positional-argument collector from a single `url` string to a `urls: string[]` array.
- [ ] In the argument loop, push every non-flag positional arg into `urls`.
- [ ] After parsing, if `urls.length === 0`, print the error and exit.
- [ ] Update `HELP_TEXT`:
  - Usage line: `Usage: yt-summarize [options] <youtube-url> [<youtube-url> ...]`
  - Add `-y, --yes         Save summaries without prompting`
- [ ] Wrap the per-video work (temp dir creation through save) in a `for (const url of urls)` loop.
- [ ] Keep one-time setup (XDG dir creation, default prompt seeding) **outside** the loop.
- [ ] Keep the `promptText` template replacement inside the loop so `{url}` is substituted per video.

### 2. `--yes` / auto-save flag
- [ ] Add a `autoSave = false` boolean.
- [ ] In the argument loop, set `autoSave = true` when `-y` or `--yes` is encountered.
- [ ] In the save workflow:
  - If `autoSave` is true, skip the stdin prompt and proceed directly to saving.
  - If `autoSave` is false, keep the existing `[y/N]` prompt.
- [ ] Print a message to stderr when auto-saving (e.g., `Auto-saving to <archiveDir>`).

### 3. Embed original URL in saved summary
- [ ] When writing `summary.md`, prepend a markdown line with the video URL **before** the LLM-generated content.
- [ ] Suggested format: `**Source:** <url>\n\n` or `> URL: <url>\n\n`.
- [ ] Ensure the URL printed to stdout remains unchanged (no URL prefix on piped output; only persist it into the file).

### 4. Maintain `summaries/index.md`
- [ ] Define `indexPath = ${summariesDir}/index.md`.
- [ ] After a successful save, append a markdown link line to `indexPath`.
- [ ] Link format: `- [${videoTitle}](./${dirname}/summary.md)` followed by a newline.
- [ ] If `videoTitle` is empty, fall back to the directory name or `Untitled`.
- [ ] Use `Deno.writeTextFile(indexPath, line, { append: true })` so the file is created automatically on first save.
- [ ] Ensure `index.md` lives inside `summariesDir`, which already exists by the time the first save runs.

### 5. Loop hygiene and failure handling
- [ ] If processing one URL throws, decide the loop behavior: **print the error to stderr and continue to the next URL** rather than failing the entire batch. This aligns with batch-friendly tooling.
- [ ] On per-video failure, respect `--keep-temp` for that URL only.
- [ ] Return a non-zero exit code if **any** URL failed, but still attempt all URLs.

## Out of Scope
- No parallel/concurrent processing; URLs are handled sequentially.
- No deduplication logic in `index.md` (duplicate entries are acceptable for now).
- No sorting or reorganization of `index.md`; entries are strictly append-only.
- No configuration file for default flags.
