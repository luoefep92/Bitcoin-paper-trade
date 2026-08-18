import type { SearchAdapter, SearchResultItem } from "./searchClient.js";

const MOCK_RESULTS: SearchResultItem[] = [
  {
    title: "Top AI tools students are using in 2026",
    url: "https://example.com/ai-tools-students",
    snippet: "A roundup of AI study and productivity tools trending among Gen Z students.",
  },
  {
    title: "Why 'I tried X so you don't have to' videos keep going viral",
    url: "https://example.com/hook-patterns-2026",
    snippet: "Breakdown of the most repeated short-form hook structures across TikTok and Reels.",
  },
  {
    title: "Creator economy monetization paths for 2026",
    url: "https://example.com/creator-monetization",
    snippet: "Affiliate, digital products, and sponsorships remain the top monetization paths for niche creators.",
  },
  {
    title: "Instagram Carousel best practices for saves",
    url: "https://example.com/carousel-best-practices",
    snippet: "Single-idea-per-slide carousels with bold headlines drive the highest save rates.",
  },
];

export const mockSearchAdapter: SearchAdapter = {
  name: "mock",
  isMock: true,
  async search(query: string): Promise<SearchResultItem[]> {
    // Deterministic: always return the same curated mock set, tagged with the query for traceability.
    return MOCK_RESULTS.map((r) => ({ ...r, snippet: `[query: ${query}] ${r.snippet}` }));
  },
};
