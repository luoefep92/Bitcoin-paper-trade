# Platform Requirements

Per-platform format rules live as data in `src/config/platformRules.ts` — this doc explains the *why* and
the API access requirements. Edit `platformRules.ts` directly to tune numbers (e.g. TikTok's ideal video
length) without touching agent code.

## TikTok

- **Format**: short vertical video, 9:16
- **Length**: 15–45 sec recommended
- **Caption**: concise, punchy, native slang
- **Hashtags**: 3–6
- **CTA**: comment, save, follow, link-in-bio
- **API**: Content Posting API. Requires app review before you can publish outside your own sandboxed
  test accounts. `tiktokPublisher.ts` defaults to `SELF_ONLY` privacy while unreviewed — switch to public
  privacy only once approved.

## Instagram Reels

- **Format**: vertical video, 9:16
- **Length**: 7–30 sec recommended
- **Caption**: 1–2 short paragraphs
- **Hashtags**: 5–12
- **CTA**: save/share/comment
- **API**: Meta Graph API. Requires an Instagram Business or Creator account connected to a Facebook Page,
  and `instagram_content_publish` permission (App Review required).

## Instagram Carousels

- **Format**: 4:5 preferred (1:1 optional), 5–8 slides
- **Slide rule**: one clear idea per slide, final slide is a save/share/follow CTA
- **Hashtags**: 5–12
- **API**: same Meta Graph API container → publish flow as Reels, but with per-slide child media
  containers combined into a `CAROUSEL` parent container.

## YouTube Shorts

- **Format**: vertical video, 9:16
- **Length**: 15–60 sec recommended
- **Title**: curiosity + keyword
- **Description**: short with CTA
- **Hashtags**: 3–5
- **API**: YouTube Data API v3 `videos.insert`. A vertical, ≤60s upload is treated as a Short by YouTube
  automatically — there's no explicit "this is a Short" flag.

## YouTube Long-form

- **Format**: 16:9
- **Length**: 6–12 min for a first version
- **Title**: SEO + curiosity
- **Description**: structured, with timestamps
- **Chapters**: required
- **Thumbnail**: high contrast, 2–5 words max
- **API**: same YouTube Data API v3 endpoint as Shorts; requires OAuth consent from the channel owner
  (`youtube.upload` scope).

## X / Twitter

- **Format**: single post or thread
- **Hook**: must land in the first line/tweet
- **Thread**: 5–9 tweets
- **Hashtags**: 0–2 max
- **CTA**: reply, bookmark, follow
- **API**: X API v2 `POST /2/tweets`, chained via `reply.in_reply_to_tweet_id` for threads. Requires an API
  tier with write access — the free tier is currently read-only.

## LinkedIn

- **Format**: text post, document-style carousel, or thought-leadership post
- **Tone**: smart, practical, less slang than other platforms
- **Length**: 900–1,500 characters default
- **Hashtags**: 3–5
- **CTA**: comment or save
- **API**: LinkedIn Marketing API / UGC Posts API (`POST /v2/ugcPosts`). Requires `w_member_social`
  permission for personal profile posts, or Marketing Developer Platform access for organization page
  posts — both require an app review process.

## Cross-platform adaptation rule

`src/services/contentAdaptation.service.ts` is the single place one `ContentIdea` fans out into all 7
platform-native drafts. It calls Hook Writer then Script Writer once per target platform, each time
reading the platform's rule from `getPlatformRule()` so format/length/hashtag constraints stay consistent
without being hardcoded into agent prompts.
