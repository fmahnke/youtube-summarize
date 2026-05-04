#!/usr/bin/env -S deno run --allow-all

const URL_ARG = Deno.args[0];
if (!URL_ARG) {
  console.error("Usage: yt-summarize <youtube-url>");
  Deno.exit(1);
}

const MODEL = "opencode-go/kimi-k2.5";

const tempDir = await Deno.makeTempDir();

const transcriptionTemplate = `${tempDir}/transcript`;
const transcriptionFile = `${tempDir}/transcript.en.vtt`;
const summaryFile = `${tempDir}/summary.md`;

try {
  // Download VTT transcription
  const ytDlp = new Deno.Command("yt-dlp", {
    args: [
      "--skip-download",
      "--write-subs",
      "--write-auto-subs",
      "--sub-langs",
      "en.*",
      "--sub-format",
      "vtt/best",
      "-o",
      transcriptionTemplate,
      URL_ARG,
    ],
    stdout: "piped",
    stderr: "piped",
  });

  const ytDlpOutput = await ytDlp.output();
  if (!ytDlpOutput.success) {
    const err = new TextDecoder().decode(ytDlpOutput.stderr);
    throw new Error(`yt-dlp failed: ${err}`);
  }

  // Summarize with pi
  const pi = new Deno.Command("pi", {
    args: [
      `@${transcriptionFile}`,
      "--print",
      `Summarize the contents of the video from URL ${URL_ARG} based on the provided vtt transcription file. Provide the summary in markdown format. Don't offer any follow up actions in your response.`,
      "--model",
      MODEL,
      "--thinking",
      "off",
    ],
    stdout: "piped",
    stderr: "piped",
  });

  const piOutput = await pi.output();
  if (!piOutput.success) {
    const err = new TextDecoder().decode(piOutput.stderr);
    throw new Error(`pi failed: ${err}`);
  }

  const summary = new TextDecoder().decode(piOutput.stdout);
  await Deno.writeTextFile(summaryFile, summary);

  console.log(summary);

  console.error("temp:", tempDir);
  console.error("transcription:", transcriptionFile);
  console.error("summary:", summaryFile);
} finally {
  await Deno.remove(tempDir, { recursive: true });
}
