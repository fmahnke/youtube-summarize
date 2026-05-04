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
yt-summarize <youtube-url>
```

During development you can also run directly:

```bash
deno task run <youtube-url>
```

## What it does

1. Downloads the English VTT subtitle track for the given YouTube URL.
2. Feeds the transcript to `pi` with a summarization prompt.
3. Prints the resulting markdown summary to stdout.

## Example

```bash
deno task run "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

## Notes

- The default model is `opencode-go/kimi-k2.5`.
- Prompt and model customization are planned; see [`backlog/plans/`](backlog/plans/).
