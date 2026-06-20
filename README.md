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

## Docker

Build the container image:

```bash
docker build -t yt-summarize .
```

Run the CLI help without installing Deno, `yt-dlp`, or `pi` on the host:

```bash
docker run --rm yt-summarize --help
```

Persist prompts, summaries, and tool caches by mounting a Docker volume at
`/data`. The image sets `HOME=/data`, `XDG_DATA_HOME=/data`, and
`XDG_CACHE_HOME=/data/.cache`, so Pi config/session files, application data,
and tool caches are all kept under `/data` inside the container.

```bash
docker volume create yt-summarize-data
```

A bind mount such as `-v ./yt-summarize-data:/data` can also work, but the
container runs as the `deno` user and must be able to write to the host
directory. If you use a bind mount, either make the directory writable by that
user or run the container with your host UID/GID:

```bash
mkdir -p yt-summarize-data
docker run --rm \
  --user "$(id -u):$(id -g)" \
  --env-file .env \
  -v "$(pwd)/yt-summarize-data:/data" \
  yt-summarize --yes "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

Pass the API key for the selected Pi provider at runtime. For the default
`opencode-go/kimi-k2.5` model, provide `OPENCODE_API_KEY`:

```bash
export OPENCODE_API_KEY="..."
docker run --rm \
  -e OPENCODE_API_KEY \
  -v yt-summarize-data:/data \
  yt-summarize --yes "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

You can also use an uncommitted env file. For example, create `.env` with
one API key for the provider/model you want to use:

```dotenv
OPENCODE_API_KEY=...
```

Then pass it to Docker:

```bash
docker run --rm \
  --env-file .env \
  -v yt-summarize-data:/data \
  yt-summarize --yes "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

For users who already authenticate Pi with its auth file, mount that file
read-only instead of copying credentials into the image:

```bash
docker run --rm \
  -v "$HOME/.pi/agent/auth.json:/data/.pi/agent/auth.json:ro" \
  -v yt-summarize-data:/data \
  yt-summarize --yes "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

Pass the same options and URLs you would pass to the installed CLI. For
example, to summarize multiple videos with a different model:

```bash
docker run --rm \
  -e OPENAI_API_KEY \
  -v yt-summarize-data:/data \
  yt-summarize --yes --model "gpt-4o" \
  "https://www.youtube.com/watch?v=dQw4w9WgXcQ" \
  "https://www.youtube.com/watch?v=another-id"
```

Do not bake API keys, `.env` files, Pi auth files, or other credentials into
custom images.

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
