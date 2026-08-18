# Monetization Strategy

The system's default niche — **"AI-powered glow-up for students and young creators"** (AI tools,
productivity systems, digital income, creator workflows, internet culture, aesthetic tech) — was chosen
specifically because every one of its content pillars maps cleanly onto a monetization path that doesn't
depend on personal filming, brand deals landing first, or a huge follower count. This doc lays out those
paths and how each content pillar feeds them; `NicheRecommendation.pillars[].monetizationPaths` in
`src/types/content.ts` captures the same mapping in data.

## Monetization paths

### Affiliate links
Recommending specific AI tools/apps naturally supports affiliate links in bio/description. Works best with
the **AI Tool Breakdowns** pillar — "tool countdown" and "I tried X" formats are direct affiliate-intent
content.

### Digital templates
Notion dashboards, Canva templates, Figma UI kits, prompt packs — low-cost-to-produce, infinitely
repeatable, sold directly (Gumroad/Payhip-style) or bundled into a paid newsletter. Maps to the **Study &
Productivity Systems** pillar.

### Paid newsletter
A weekly roundup of the best new AI tools / productivity finds, with the free short-form content acting as
the top of funnel and the newsletter as a deeper, monetized layer. Maps to **AI Tool Breakdowns** and
**Digital Income & Side Hustles**.

### Sponsorships
Once an audience exists, AI tool companies and edtech/productivity brands are natural sponsors for this
niche — the content already reviews/uses tools like theirs. Maps to all pillars, especially **AI Tool
Breakdowns** and **Internet Culture Commentary** (higher reach/awareness content).

### AI tool directory
A simple searchable directory/microsite of vetted AI tools by use case, monetized via affiliate links
and/or featured listings. A natural extension of **AI Tool Breakdowns** content — each video/carousel can
funnel to "see the full list" on the directory.

### Mini-courses
"Build your AI-powered study system in a weekend" style paid mini-courses package up the **Study &
Productivity Systems** pillar into a higher-ticket offer once there's a track record of free content
proving the method works.

### Notion / Canva / Figma packs
A specific, high-converting subset of digital templates — pre-built dashboards, planners, and design kits
that pair directly with "here's my setup" content from the **Study & Productivity Systems** pillar.

### Community
A paid Discord/Circle community for creators/students trading AI workflows and side-hustle tips. Maps to
**Digital Income & Side Hustles** and **Internet Culture Commentary** — content that drives ongoing
engagement rather than one-off consumption.

### Lead magnets
Free templates/checklists gated behind an email signup, feeding the paid newsletter and future course
launches. Every content pillar can produce a lead magnet variant (e.g. "free AI tool cheat sheet" from
**AI Tool Breakdowns**).

## Pillar → monetization mapping

| Content Pillar | Primary monetization | Secondary |
|---|---|---|
| AI Tool Breakdowns | Affiliate links | AI tool directory, sponsorships |
| Study & Productivity Systems | Digital templates (Notion/Canva packs) | Mini-courses |
| Digital Income & Side Hustles | Paid newsletter | Community, affiliate |
| Internet Culture Commentary | Sponsorships | Community |

## How this shows up in the system

- `ContentPillar.monetizationPaths` (per pillar) is set by the Researcher agent and surfaced to the Script
  Writer, which can populate `PlatformContentDraft.monetizationCta` (e.g. "Grab the free template linked
  in the description").
- The Analyst's pre-publish `monetizationPotential` score weights ideas that clearly tie to one of the
  paths above higher than generic commentary content.
- The weekly report's `nextWeekRecommendations` can surface monetization-relevant insights (e.g. "LinkedIn
  posts framed around career relevance outperform generic AI news posts") so the Manager can lean into
  what's converting, not just what's getting views.
