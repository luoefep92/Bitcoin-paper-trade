import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import type { SearchAdapter, SearchResultItem } from "./searchClient.js";

export const serpApiAdapter: SearchAdapter = {
  name: "serpapi",
  isMock: false,
  async search(query: string): Promise<SearchResultItem[]> {
    const env = getEnv();
    return withRetry(async () => {
      const url = new URL("https://serpapi.com/search.json");
      url.searchParams.set("q", query);
      url.searchParams.set("api_key", env.SERPAPI_API_KEY ?? "");
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`SerpAPI error ${res.status}: ${await res.text()}`);
      const json = (await res.json()) as {
        organic_results?: { title: string; link: string; snippet?: string }[];
      };
      return (json.organic_results ?? []).map((r) => ({
        title: r.title,
        url: r.link,
        snippet: r.snippet ?? "",
      }));
    });
  },
};
