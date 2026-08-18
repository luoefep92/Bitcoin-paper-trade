import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { mockSearchAdapter } from "./mockSearchAdapter.js";
import { tavilyAdapter } from "./tavilyAdapter.js";
import { serpApiAdapter } from "./serpApiAdapter.js";
import { braveSearchAdapter } from "./braveSearchAdapter.js";

const log = childLogger("searchClient");

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchAdapter {
  name: string;
  isMock: boolean;
  search(query: string): Promise<SearchResultItem[]>;
}

export function getSearchAdapter(): SearchAdapter {
  const env = getEnv();

  if (env.MOCK_MODE) {
    log.debug("MOCK_MODE enabled — using mock search adapter");
    return mockSearchAdapter;
  }

  switch (env.SEARCH_PROVIDER) {
    case "tavily":
      if (env.TAVILY_API_KEY) return tavilyAdapter;
      break;
    case "serpapi":
      if (env.SERPAPI_API_KEY) return serpApiAdapter;
      break;
    case "brave":
      if (env.BRAVE_SEARCH_API_KEY) return braveSearchAdapter;
      break;
  }
  log.warn(`SEARCH_PROVIDER=${env.SEARCH_PROVIDER} missing credentials — falling back to mock`);
  return mockSearchAdapter;
}
