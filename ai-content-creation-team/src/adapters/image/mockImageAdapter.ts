import { join } from "node:path";
import { writeTextFile } from "../../utils/files.js";
import { OUTPUT_DIRS } from "../../config/constants.js";
import { STYLE_SYSTEM } from "../../config/styleGuide.js";
import type { ImageAdapter, ImageGenerationRequest, ImageGenerationResult } from "./imageClient.js";

function aspectToDims(aspectRatio: string): { w: number; h: number } {
  const map: Record<string, { w: number; h: number }> = {
    "9:16": { w: 720, h: 1280 },
    "4:5": { w: 1080, h: 1350 },
    "1:1": { w: 1080, h: 1080 },
    "16:9": { w: 1280, h: 720 },
  };
  return map[aspectRatio] ?? { w: 1080, h: 1080 };
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > maxCharsPerLine) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`.trim();
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 5);
}

/**
 * Generates a self-contained SVG placeholder asset styled after the
 * vibes.so-inspired brand palette, written to outputs/assets/. This lets
 * the mock pipeline produce real files on disk instead of fake URLs.
 */
export const mockImageAdapter: ImageAdapter = {
  name: "mock",
  isMock: true,
  async generate(req: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const { w, h } = aspectToDims(req.aspectRatio);
    const palette = Object.values(STYLE_SYSTEM.palette);
    const colorA = palette[0];
    const colorB = palette[1];
    const lines = wrapText(req.prompt, 34);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${colorA}"/>
      <stop offset="100%" stop-color="${colorB}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="${STYLE_SYSTEM.palette.cleanWhite}" stroke-opacity="0.25" stroke-width="2" rx="24"/>
  ${lines
    .map(
      (line, i) =>
        `<text x="50%" y="${h / 2 - (lines.length * 34) / 2 + i * 44 + 40}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="34" fill="${STYLE_SYSTEM.palette.deepCharcoal}">${escapeXml(
          line
        )}</text>`
    )
    .join("\n  ")}
  <text x="50%" y="${h - 40}" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="${STYLE_SYSTEM.palette.deepCharcoal}" opacity="0.7">MOCK ASSET · vibes.so-inspired · ${req.aspectRatio}</text>
</svg>`;

    const fileName = `${req.id}.svg`;
    const localPath = join(OUTPUT_DIRS.assets, fileName);
    await writeTextFile(localPath, svg);

    return {
      url: `file://${localPath}`,
      localPath,
      provider: "mock",
      isMock: true,
    };
  },
};
