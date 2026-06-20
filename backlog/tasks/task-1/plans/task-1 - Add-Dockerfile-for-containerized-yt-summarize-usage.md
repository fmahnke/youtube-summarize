# Plan: Add Dockerfile for containerized yt-summarize usage

## Goal

Add Docker support so users can run `yt-summarize` without installing Deno,
`yt-dlp`, or other application dependencies on the host. Keep existing local
installation and usage unchanged.

## Decisions

- Use an official Deno 2 image, preferably Debian-based, so runtime packages
  can be installed reliably.
- Include or install the `pi` CLI in the image only if there is a documented,
  safe package path available. Do not copy local `pi` config, credentials, or
  secrets into the image.
- Document runtime injection for `pi` credentials/configuration:
  - Prefer provider API keys passed with `-e`, such as `OPENCODE_API_KEY` for
    the current default `opencode-go` model.
  - Support an optional read-only bind mount of Pi auth config at the
    container Pi config path, `/data/.pi/agent/auth.json`, for users who
    already authenticate Pi with `auth.json`.
- Set `HOME=/data`, `XDG_DATA_HOME=/data`, and
  `XDG_CACHE_HOME=/data/.cache` in the container and document mounting
  persistent data at `/data`.
- Use an entrypoint that lets users pass normal `yt-summarize` arguments
  directly to `docker run`.

## Steps

1. Inspect the app's runtime shell-outs in `yt-summarize.ts` to confirm the
   exact external commands required at runtime, especially `yt-dlp` and `pi`.
2. Add a root-level `Dockerfile` that:
   - Starts from an official Deno 2 image.
   - Installs `yt-dlp` and any required OS runtime dependencies.
   - Copies `yt-summarize.ts` and any required project files into the image.
   - Sets `HOME=/data`, `XDG_DATA_HOME=/data`, and
     `XDG_CACHE_HOME=/data/.cache`.
   - Defines a default entrypoint/command equivalent to running the CLI.
3. Handle the `pi` CLI dependency safely:
   - If a safe documented install path is available, install it in the image.
   - Do not copy `.pi`, `auth.json`, `.env`, or credentials into the image.
   - Document provider API keys as the primary runtime configuration path,
     using `docker run -e OPENCODE_API_KEY ...` for the default model.
   - Document `--env-file .env` as an option, with `.env` kept uncommitted.
   - Document read-only `auth.json` mounting as an advanced option for users
     who already authenticate Pi through its auth file.
4. Update `README.md` with a Docker section that documents:
   - Building the image, for example `docker build -t yt-summarize .`.
   - Running `--help`.
   - Running a single YouTube URL.
   - Running multiple URLs and passing regular CLI options.
   - Persisting prompts and summaries with `-v ./yt-summarize-data:/data`.
   - `pi` configuration via runtime environment variables, `--env-file`, or a
     read-only `auth.json` bind mount.
   - A warning not to bake credentials into the image or commit env files.
5. Keep the existing non-container installation instructions intact.
6. Validate the Docker workflow and update the task notes/final summary with
   the commands run and results.

## Must verify before Done

- The diff includes a root-level `Dockerfile`.
- The diff includes README Docker usage documentation for build, run, argument
  passing, persistent `/data` storage, and safe `pi` configuration.
- The Dockerfile uses Deno 2 and provides `yt-dlp` at runtime.
- The container entrypoint accepts normal `yt-summarize` options and URLs.
- No secrets, local credentials, `.pi` directories, `auth.json`, or `.env`
  files are copied into the image or included in documentation examples.
- README documents API-key injection with `-e`, optional `--env-file`, and
  optional read-only Pi `auth.json` mounting.
- Required validation passes or any blocker is documented:
  - `docker build -t yt-summarize .`
  - `docker run --rm yt-summarize --help`
- README examples are reviewed for copy/paste correctness.
