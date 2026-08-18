import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import type { SearchAdapter, SearchResultItem } from "./searchClient.js";

export const braveSearchAdapter: SearchAdapter = {
  name: "brave",
  isMock: false,
  async search(query: string): Promise<SearchResultItem[]> {
    const env = getEnv();
    return withRetry(async () => {
      const url = new URL("https://api.search.brave.com/res/v1/web/search");
      url.searchParams.set("q", query);
      const res = await fetch(url.toString(), {
        headers: {
          Accept: "application/json",
          "X-Subscription-Token": env.BRAVE_SEARCH_API_KEY ?? "",
        },
      });
      if (!res.ok) throw new Error(`Brave Search API error ${res.status}: ${await res.text()}`);
      const json = (await res.json()) as {
        web?: { results?: { title: string; url: string; description?: string }[] };
      };
      return (json.web?.results ?? []).map((r) => ({
        title: r.title,
        url: r.url,
        snippet: r.description ?? "",
      }));
    });
  },
};
