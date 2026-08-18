import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import type { SearchAdapter, SearchResultItem } from "./searchClient.js";

export const tavilyAdapter: SearchAdapter = {
  name: "tavily",
  isMock: false,
  async search(query: string): Promise<SearchResultItem[]> {
    const env = getEnv();
    return withRetry(async () => {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: env.TAVILY_API_KEY, query, max_results: 8 }),
      });
      if (!res.ok) throw new Error(`Tavily API error ${res.status}: ${await res.text()}`);
      const json = (await res.json()) as { results: { title: string; url: string; content: string }[] };
      return json.results.map((r) => ({ title: r.title, url: r.url, snippet: r.content }));
    });
  },
};
