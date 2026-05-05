# yt-summarize

Summarize YouTube videos from their auto-generated or uploaded subtitles.

## Prerequisites

- [Deno](https://deno.land/) 2.x
- [yt-dlp](https://github.com/yt-dlp/yt-dlp)
- [`pi`](https://github.com/mariozechner/pi) (CLI coding agent)

## Installation

```bash
deno install --global --name yt-summarize --allow-all yt-summarize.ts
```

Then ensure `~/.deno/bin` is on your `PATH`:

```bash
export PATH="/home/agent/.deno/bin:$PATH"
```

## Usage

```bash
yt-summarize [options] <youtube-url> [<youtube-url> ...]
```

### Options

| Flag | Description |
|------|-------------|
| `-h, --help` | Show help message and exit |
| `-y, --yes` | Save summaries without prompting |
| `--model <name>` | LLM model to use (default: `opencode-go/kimi-k2.5`) |
| `--prompt <name>` | Prompt file from the prompts directory (default: `default`) |
| `--keep-temp` | Keep downloaded temp files on failure |

### Examples

```bash
# Basic usage
yt-summarize "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

# Batch multiple videos with auto-save
yt-summarize --yes \
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ" \
  "https://www.youtube.com/watch?v=another-id"

# Use a different model
yt-summarize --model "gpt-4o" "https://www.youtube.com/watch?v=dQw4w9WgXcQ"

# Use a custom prompt
yt-summarize --prompt "bullet-points" "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

## What it does

1. Downloads the English VTT subtitle track for each given YouTube URL.
2. Loads the requested prompt from `$XDG_DATA_HOME/yt-summarize/prompts/` (or creates a default one on first run).
3. Feeds each transcript and prompt to `pi`.
4. Prints the resulting markdown summary to stdout.
5. Interactively offers to save the summary (or saves automatically with `--yes`).

When saved, each summary is stored in its own subdirectory under `$XDG_DATA_HOME/yt-summarize/summaries/`:

- `summary.md` — the LLM-generated summary with the original video URL prepended.
- `transcript.vtt` — the downloaded subtitle file.

An `index.md` is maintained in the summaries directory, linking to every saved summary by video title.

## Directories

| Directory | Path |
|-----------|------|
| Prompts | `$XDG_DATA_HOME/yt-summarize/prompts` (falls back to `~/.local/share/yt-summarize/prompts`) |
| Summaries | `$XDG_DATA_HOME/yt-summarize/summaries` (falls back to `~/.local/share/yt-summarize/summaries`) |

Use `{url}` inside a prompt file as a placeholder for the video URL.
