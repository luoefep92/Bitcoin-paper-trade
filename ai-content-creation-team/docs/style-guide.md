# Visual Style Guide

Aesthetic reference: **[vibes.so](https://vibes.so)** — modern, vibey, bold, clean, energetic,
internet-native, Gen Z / Gen Alpha aligned. This is the north star the Designer agent is explicitly
prompted with, and the palette/typography/layout defaults below live as data in
`src/config/styleGuide.ts` (`STYLE_SYSTEM`) so every asset prompt and design brief stays on-brand without
re-deriving it each time.

## Brand personality

- Confident, not corporate. Talks like a smart older sibling, not a brand account.
- Fast and efficient — respects the viewer's time and attention span.
- Premium but playful — polished enough to screenshot, loose enough to feel human.
- Useful first, aesthetic second — the visual identity supports clarity, it never obscures it.

## Color palette

| Name | Hex | Use |
|---|---|---|
| Electric Blue | `#3B82F6` | Primary accent, gradients, links/highlights |
| Cyber Lime | `#C6FF3D` | High-energy accent, CTAs, callouts |
| Soft Lavender | `#C9B6F5` | Secondary accent, softer moments |
| Hot Coral | `#FF6B6B` | Warm accent, urgency without being alarmist |
| Deep Charcoal | `#171717` | Primary text on light backgrounds, dark backgrounds |
| Clean White | `#FAFAFA` | Primary background, text on dark backgrounds |

Gradients typically run Electric Blue → Cyber Lime or Electric Blue → Soft Lavender for backgrounds and
cover art; Deep Charcoal is the default headline text color over light/bright backgrounds for maximum
contrast.

## Typography direction

- **Headline**: bold condensed sans (e.g. Archivo Black, General Sans Bold). Large, confident, never more
  than one line where avoidable.
- **Body**: clean sans (e.g. Inter, General Sans Regular). Skimmable, generous line height.

## Layout principles

- Strong focal object per frame/slide — never a busy, undirected composition.
- Large, confident headline that reads in under a second.
- Minimal clutter — every element earns its place.
- Lots of breathing room / negative space.

## Motion principles

- Fast open — the hook lands visually within the first 1–2 seconds.
- Kinetic text synced to voiceover or beat, in short bursts, not full sentences at once.
- Punchy cuts every 1.5–3 seconds — no dead air, no static frame longer than 3 seconds.
- Smooth zooms rather than hard jump cuts for a premium feel.

## Carousel rules

- One idea per slide.
- Big headline, small supporting body text.
- Visual metaphor over stock photography.
- Final slide is always a clean, single-action CTA (save/share/follow).

## Thumbnail rules (YouTube long-form)

- High contrast — dark background with a bright accent headline, or vice versa.
- Headline text capped at 2–5 words.
- One strong focal object (a tool icon, a reaction, a before/after split) — not a collage.

## Caption voice

- English only. Short sentences. Specific over vague ("cut research time by 80%" beats "saves time").
- Youth-forward but not cringe — no forced slang, no emoji spam.
- Skimmable — lead with the payoff, not a windup.
- No corporate filler, no fake urgency ("last chance!"), no fake social proof ("everyone's talking about
  this").

## Do / Don't

| Do | Don't |
|---|---|
| "I tried 5 AI study tools so you don't have to." | "You WON'T BELIEVE what this AI tool can do!!!" |
| One bold headline per carousel slide. | Cramming 4 ideas onto one slide. |
| High-contrast palette from `STYLE_SYSTEM`. | Muddy, low-contrast stock-photo backgrounds. |
| A single, clear CTA. | Three competing CTAs in one caption. |
| Specific, checkable claims. | Vague hype with no substance behind it. |
