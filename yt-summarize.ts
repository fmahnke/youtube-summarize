#!/usr/bin/env -S deno run --allow-all

const HELP_TEXT =
  `Usage: yt-summarize [options] <youtube-url> [<youtube-url> ...]

Options:
  -h, --help         Show this help message and exit
  -y, --yes          Save summaries without prompting
  --model <name>     LLM model to use (default: opencode-go/kimi-k2.5)
  --prompt <name>    Prompt file from the prompts directory (default: default)
  --keep-temp        Keep downloaded temp files on failure

Directories:
  Prompts:    $XDG_DATA_HOME/yt-summarize/prompts
  Summaries:  $XDG_DATA_HOME/yt-summarize/summaries

The default prompt file is created automatically on first run if it does not
already exist. Use {url} inside a prompt file as a placeholder for the video
URL.`;

// --- CLI parsing ---

const urls: string[] = [];
let model = "opencode-go/kimi-k2.5";
let promptName: string | undefined;
let keepTemp = false;
let autoSave = false;

for (let i = 0; i < Deno.args.length; i++) {
  const arg = Deno.args[i];
  if (arg === "-h" || arg === "--help") {
    console.log(HELP_TEXT);
    Deno.exit(0);
  } else if (arg === "-y" || arg === "--yes") {
    autoSave = true;
  } else if (arg === "--model") {
    model = Deno.args[++i];
    if (!model) {
      console.error("Error: --model requires a value");
      Deno.exit(1);
    }
  } else if (arg === "--prompt") {
    promptName = Deno.args[++i];
    if (!promptName) {
      console.error("Error: --prompt requires a value");
      Deno.exit(1);
    }
  } else if (arg === "--keep-temp") {
    keepTemp = true;
  } else if (!arg.startsWith("-")) {
    urls.push(arg);
  } else {
    console.error(`Unknown option: ${arg}`);
    console.error("Run with --help for usage information.");
    Deno.exit(1);
  }
}

if (urls.length === 0) {
  console.error("Error: missing <youtube-url>");
  console.error("Run with --help for usage information.");
  Deno.exit(1);
}

// --- XDG directories ---

const home = Deno.env.get("HOME") ?? "";
const xdgDataHome = Deno.env.get("XDG_DATA_HOME") ?? `${home}/.local/share`;
const baseDir = `${xdgDataHome}/yt-summarize`;
const summariesDir = `${baseDir}/summaries`;
const promptsDir = `${baseDir}/prompts`;

await Deno.mkdir(summariesDir, { recursive: true });
await Deno.mkdir(promptsDir, { recursive: true });

// --- Default prompt seeding ---

const defaultPromptPath = `${promptsDir}/default.md`;
const DEFAULT_PROMPT =
  "Summarize the contents of the video from URL {url} based on the provided transcript file. Provide the summary in markdown format. Don't offer any follow up actions in your response.";

let createdDefaultPrompt = false;
try {
  await Deno.stat(defaultPromptPath);
} catch {
  await Deno.writeTextFile(defaultPromptPath, DEFAULT_PROMPT);
  createdDefaultPrompt = true;
}

if (createdDefaultPrompt) {
  console.error(`Created default prompt at ${defaultPromptPath}`);
}

// --- Prompt loading ---

const promptFile = promptName
  ? `${promptsDir}/${promptName}.md`
  : defaultPromptPath;

let rawPromptText: string;
try {
  rawPromptText = await Deno.readTextFile(promptFile);
} catch {
  console.error(`Error: prompt file not found: ${promptFile}`);
  Deno.exit(1);
}

// --- Process each URL ---

let anyFailed = false;
const indexPath = `${summariesDir}/index.md`;

for (const url of urls) {
  const tempDir = await Deno.makeTempDir();
  const transcriptionTemplate = `${tempDir}/transcript`;
  let videoTitle = "";
  let videoId = "";
  let removeTemp = true;

  try {
    const promptText = rawPromptText.replaceAll("{url}", url);

    // Fetch title and id
    const infoCmd = new Deno.Command("yt-dlp", {
      args: ["--print", "title", "--print", "id", url],
      stdout: "piped",
      stderr: "piped",
    });
    const infoOutput = await infoCmd.output();
    if (infoOutput.success) {
      const lines = new TextDecoder().decode(infoOutput.stdout).trim().split(
        "\n",
      );
      videoTitle = lines[0] ?? "";
      videoId = lines[1] ?? "";
    }

    console.error("Downloading subtitles for", url, "...");

    // Download VTT transcription
    const ytDlp = new Deno.Command("yt-dlp", {
      args: [
        "--skip-download",
        "--write-subs",
        "--write-auto-subs",
        "--sub-langs",
        "en",
        "--sub-format",
        "vtt/best",
        "--extractor-retries",
        "3",
        "--fragment-retries",
        "3",
        "-o",
        transcriptionTemplate,
        url,
      ],
      stdout: "piped",
      stderr: "piped",
    });

    const ytDlpOutput = await ytDlp.output();
    if (!ytDlpOutput.success) {
      const err = new TextDecoder().decode(ytDlpOutput.stderr);
      throw new Error(`yt-dlp failed: ${err}`);
    }

    // Discover the actual .vtt file (language suffix may vary, e.g. en-us)
    const entries = [];
    for await (const entry of Deno.readDir(tempDir)) {
      if (entry.isFile && entry.name.endsWith(".vtt")) {
        entries.push(entry.name);
      }
    }
    if (entries.length === 0) {
      throw new Error("No VTT subtitle file found after yt-dlp download");
    }
    entries.sort();
    const transcriptionFile = `${tempDir}/${entries[0]}`;
    const compactTranscriptFile = `${tempDir}/transcript.txt`;
    const compactTranscript = await vttToPlainText(transcriptionFile);
    if (!compactTranscript.trim()) {
      throw new Error(
        "Downloaded subtitle file did not contain transcript text",
      );
    }
    await Deno.writeTextFile(compactTranscriptFile, compactTranscript);

    const originalBytes = (await Deno.stat(transcriptionFile)).size;
    const compactBytes = new TextEncoder().encode(compactTranscript).byteLength;
    console.error(
      `Compacted transcript from ${formatBytes(originalBytes)} to ${
        formatBytes(compactBytes)
      }.`,
    );
    console.error("Sending transcript to", model, "...");

    // Summarize with pi
    const pi = new Deno.Command("pi", {
      args: [
        `@${compactTranscriptFile}`,
        "--print",
        promptText,
        "--model",
        model,
        "--thinking",
        "off",
      ],
      stdout: "piped",
      stderr: "piped",
    });

    const piOutput = await pi.output();
    const piStderr = new TextDecoder().decode(piOutput.stderr).trim();
    if (!piOutput.success) {
      throw new Error(`pi failed: ${piStderr}`);
    }

    const summary = new TextDecoder().decode(piOutput.stdout);
    if (!summary.trim()) {
      const details = piStderr ? ` stderr: ${piStderr}` : "";
      throw new Error(`pi produced an empty summary.${details}`);
    }
    console.log(summary);

    // --- Save workflow ---
    let shouldSave = autoSave;
    if (!autoSave) {
      const savePrompt = `Save summary to ${summariesDir}? [y/N] `;
      await Deno.stdout.write(new TextEncoder().encode(savePrompt));

      const buf = new Uint8Array(16);
      const n = await Deno.stdin.read(buf);
      const answer = n
        ? new TextDecoder().decode(buf.subarray(0, n)).trim().toLowerCase()
        : "";

      if (answer === "y" || answer === "yes") {
        shouldSave = true;
      }
    }

    if (shouldSave) {
      const dirname = generateFilename(videoTitle, videoId);
      const archiveDir = await ensureUniqueDir(summariesDir, dirname);
      await Deno.mkdir(archiveDir, { recursive: true });

      const summaryWithUrl = `Source: ${url}\n\n${summary}`;
      await Deno.writeTextFile(`${archiveDir}/summary.md`, summaryWithUrl);
      try {
        await Deno.copyFile(transcriptionFile, `${archiveDir}/transcript.vtt`);
        await Deno.copyFile(
          compactTranscriptFile,
          `${archiveDir}/transcript.txt`,
        );
      } catch {
        console.error("Warning: could not copy transcript file");
      }

      // Update index.md
      const relDir = archiveDir.substring(summariesDir.length + 1);
      const linkText = videoTitle || relDir;
      const indexLine = `- [${linkText}](./${relDir}/summary.md)\n`;
      await Deno.writeTextFile(indexPath, indexLine, { append: true });

      if (autoSave) {
        console.error(`Auto-saved to ${archiveDir}`);
      } else {
        console.error(`Saved to ${archiveDir}`);
      }
    }
  } catch (e) {
    if (keepTemp) {
      console.error(`\nTemp files kept at: ${tempDir}`);
      removeTemp = false;
    }
    console.error(`Error processing ${url}:`, e);
    anyFailed = true;
  } finally {
    if (removeTemp) {
      await Deno.remove(tempDir, { recursive: true });
    }
  }
}

if (anyFailed) {
  Deno.exit(1);
}

// --- Helpers ---

function generateFilename(title: string, id: string): string {
  if (title) {
    const slug = slugify(title);
    return slug;
  }
  const now = new Date().toISOString().replace(/[:.]/g, "-");
  const suffix = id ? `-${id}` : "";
  return `${now}${suffix}`;
}

async function ensureUniqueDir(base: string, name: string): Promise<string> {
  let candidate = `${base}/${name}`;
  try {
    await Deno.stat(candidate);
    let counter = 1;
    while (true) {
      candidate = `${base}/${name}-${counter}`;
      try {
        await Deno.stat(candidate);
        counter++;
      } catch {
        break;
      }
    }
  } catch {
    // directory does not exist, candidate is fine
  }
  return candidate;
}

async function vttToPlainText(path: string): Promise<string> {
  const vtt = await Deno.readTextFile(path);
  const transcriptWords: string[] = [];
  let lastLine = "";

  for (const rawLine of vtt.split(/\r?\n/)) {
    const line = cleanVttTextLine(rawLine);
    if (!line || line === lastLine) {
      continue;
    }

    const words = line.split(/\s+/);
    const overlap = countSuffixPrefixOverlap(transcriptWords, words);
    transcriptWords.push(...words.slice(overlap));
    lastLine = line;
  }

  return transcriptWords.join(" ");
}

function cleanVttTextLine(rawLine: string): string {
  const line = rawLine.trim();
  if (
    !line ||
    line === "WEBVTT" ||
    line.includes("-->") ||
    line.startsWith("Kind:") ||
    line.startsWith("Language:") ||
    /^\d+$/.test(line)
  ) {
    return "";
  }

  return decodeHtmlEntities(line.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

function countSuffixPrefixOverlap(left: string[], right: string[]): number {
  const max = Math.min(left.length, right.length);
  for (let count = max; count > 0; count--) {
    let matches = true;
    for (let i = 0; i < count; i++) {
      if (left[left.length - count + i] !== right[i]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      return count;
    }
  }
  return 0;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ["KiB", "MiB", "GiB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 80);
}
