import { AESTHETIC_DESCRIPTOR, AESTHETIC_REFERENCE } from "./constants.js";

/**
 * Default visual identity system, referenced by the Designer agent and by
 * docs/style-guide.md. Kept as data (not prose) so agents can consume it
 * programmatically when building design briefs.
 */
export const STYLE_SYSTEM = {
  aestheticReference: AESTHETIC_REFERENCE,
  aestheticDescriptor: AESTHETIC_DESCRIPTOR,
  palette: {
    electricBlue: "#3B82F6",
    cyberLime: "#C6FF3D",
    softLavender: "#C9B6F5",
    hotCoral: "#FF6B6B",
    deepCharcoal: "#171717",
    cleanWhite: "#FAFAFA",
  },
  typography: {
    headline: "Bold condensed sans (e.g. Archivo Black, General Sans Bold)",
    body: "Clean sans body (e.g. Inter, General Sans Regular)",
  },
  layout: [
    "Strong focal object per frame/slide",
    "Large, confident headline",
    "Minimal clutter",
    "Lots of breathing room / negative space",
  ],
  motion: [
    "Fast open (hook lands in first 1-2 seconds)",
    "Kinetic text synced to voiceover or beat",
    "Punchy cuts, no dead air",
    "Smooth zooms rather than hard jump cuts",
  ],
  carousel: [
    "One idea per slide",
    "Big headline, small supporting body text",
    "Visual metaphor over stock photography",
    "Clean, single-action CTA on the final slide",
  ],
} as const;
