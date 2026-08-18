/**
 * Library entry point — re-exports the pieces most useful for embedding
 * this content team in another Node.js process instead of using the CLI.
 */
export * from "./orchestrator/manager.js";
export * from "./orchestrator/stateMachine.js";
export * from "./types/agents.js";
export * from "./types/content.js";
export * from "./types/approval.js";
export * from "./types/analytics.js";
export * from "./types/platforms.js";
export * from "./types/publish.js";
export { getEnv } from "./config/env.js";
export { PLATFORM_RULES, getPlatformRule } from "./config/platformRules.js";
export { STYLE_SYSTEM } from "./config/styleGuide.js";
