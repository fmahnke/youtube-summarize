---
id: TASK-1
title: Add Dockerfile for containerized yt-summarize usage
status: Done
assignee:
  - '@agent'
created_date: '2026-06-20 01:21'
updated_date: '2026-06-20 01:52'
labels:
  - docker
  - documentation
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Create Docker support so users can run `yt-summarize` without installing
Deno, `yt-dlp`, or other application dependencies directly on their host
system.

### Repository context

- The app is a Deno 2.x CLI in `yt-summarize.ts` with an executable
  shebang and a `deno.json` task:
  `deno run --allow-all yt-summarize.ts`.
- Runtime prerequisites currently documented in `README.md` are Deno 2.x,
  `yt-dlp`, and the `pi` CLI coding agent.
- The CLI downloads YouTube subtitles with `yt-dlp`, calls `pi` for LLM
  summarization, and reads/writes user data under
  `XDG_DATA_HOME/yt-summarize`, falling back to
  `~/.local/share/yt-summarize`.
- Users need to pass YouTube URLs and options such as `--yes`, `--model`,
  `--prompt`, and `--keep-temp` through to the CLI.

### Scope

- Add a Dockerfile that packages everything needed to run the application in
  a container, including Deno 2.x and `yt-dlp`.
- Account for the `pi` CLI dependency in the image or document the expected
  way to provide it if it cannot be safely bundled.
- Use a sensible default entrypoint/command so users can run the container
  like the CLI and pass arguments directly.
- Preserve user summaries and prompts across container runs by documenting a
  volume mount for the app data directory.
- Update `README.md` with build and run examples for single and multiple URLs,
  including any required volume mounts, environment variables, or host
  configuration.
- Keep the existing non-container installation path intact.

### Implementation notes for the next agent

- Prefer an official Deno 2 image or another maintained base image that
  supports installing `yt-dlp`.
- Ensure `yt-dlp` is installed in a way that works at runtime, not only during
  build.
- Consider setting `XDG_DATA_HOME` to a container path such as `/data` and
  documenting `-v ./yt-summarize-data:/data`.
- Validate that `docker build` succeeds and that
  `docker run --rm <image> --help` displays the CLI help.
- If `pi` requires credentials/configuration, do not bake secrets into the
  image; document safe bind-mount or environment setup instead.
- Avoid reading or exposing any local secret/config files while implementing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A Dockerfile exists at the repository root and builds a runnable image for yt-summarize.
- [x] #2 The image includes the runtime dependencies needed by the app, including Deno 2.x and yt-dlp, and handles or documents the pi CLI dependency safely.
- [x] #3 The container entrypoint lets users pass the same yt-summarize options and YouTube URLs they would pass to the installed CLI.
- [x] #4 README.md documents how to build the image and run the app in Docker without installing host packages.
- [x] #5 README.md documents persistent storage for prompts and summaries via a volume mount and any required pi configuration or credentials mounting without embedding secrets.
- [x] #6 Validation steps are performed and documented, including docker build and docker run --rm <image> --help.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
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
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation notes:

- Added a root-level Dockerfile based on
  `denoland/deno:debian-2.5.6`.
- Installed current `yt-dlp` in a Python virtual environment and installed
  `pi` via npm with Node.js 22 from NodeSource.
- Set `HOME=/data`, `XDG_DATA_HOME=/data`, and
  `XDG_CACHE_HOME=/data/.cache`, declared `/data` as a volume, created the Pi
  auth directory for optional read-only auth mounts, and used an entrypoint
  that runs `yt-summarize.ts` through Deno so `docker run` arguments pass
  through to the CLI.
- Added `.dockerignore` entries to avoid sending VCS metadata, backlog files,
  local data, env files, `.pi` directories, and `auth.json` into the image
  build context.
- Updated `README.md` with Docker build/run examples, persistent `/data`
  mounting, API-key injection with `-e`, optional `--env-file` usage, and
  read-only Pi `auth.json` mounting.

Validation:

- `docker build -t yt-summarize .`: passed.
- `docker run --rm yt-summarize --help`: passed.
- `docker run --rm yt-summarize -y <youtube-url>`: subtitle download passed;
  processing then stopped at the expected missing Pi API key error.
- Named volume write check for `/data` and `/data/.cache`: passed.
- Version check command passed:

  ```bash
  docker run --rm --entrypoint sh yt-summarize -lc \
    'deno --version && yt-dlp --version && node --version && pi --version'
  ```

  Confirmed Deno 2.5.6, `yt-dlp` 2026.06.09, Node v22.23.0, and
  `pi` 0.79.8.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added Docker support for `yt-summarize`. The image builds from an official
Deno 2 Debian base, installs current `yt-dlp` and the `pi` CLI runtime,
persists app data and caches at `/data`, and runs the CLI through a
pass-through entrypoint.
`README.md` now documents build/run examples, persistent storage, provider
API-key injection, optional env-file usage, and read-only Pi `auth.json`
mounting. Validation passed for `docker build`, `docker run --help`, and
runtime version checks.
<!-- SECTION:FINAL_SUMMARY:END -->
