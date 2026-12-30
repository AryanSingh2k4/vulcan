# Desktop token history

Click the strip under the chat box, choose **Token history** in the command palette, or enter `/tokens`. The dialog loads the last 365 UTC days from the connected OpenCode server. Choose today, a rolling 7, 30, 90 or 365 days, or a calendar year. The comparison uses two adjacent periods inside that range, including any partial current day. Filter by provider and model in **Tiles**, **Line** and **Bars**. Hover a tile or chart point to inspect a day. Refresh to include new activity. In a session, narrow the report to that conversation or its project. A conversation filter excludes separate child sessions. **Export CSV** saves the filtered daily counts and recorded USD amounts via the system file picker.

Open **Settings → Token history** or select **Models** for a donut of the selected models in the period. The smallest shares are grouped under Other when there are more than six models. Each remains selectable. Unattributed includes usage without model metadata. Hover a total in the dashboard or below the composer to inspect uncached input, cache reads, cache writes, output and reasoning.

The history sums recorded input, output, reasoning, cache reads and cache writes across projects, including compaction. This measures volume. Providers may price cached tokens differently. Unreported usage and deleted history cannot be reconstructed. An older server that lacks daily totals needs to be updated.

## Below the chat box

- The token count is the latest assistant step with usage in the active context. It respects compaction and reverted messages.
- Hover over Cache for billing counters, reported write tiers and estimated savings at catalog rates when available. The percentage uses billed input when supplied. The total token display can differ when the server has adjusted counts to the context window. Prompt tokens include fresh input, cache reads and cache writes.
- Expiry is always estimated from the step start. The meter prefers reported write tiers, then the requested lifetime, then model configuration, with a five-minute fallback for Anthropic. Mixed-tier writes count down to the next boundary and show Partial when only longer tiers remain. An unknown lifetime displays `TTL ?`. A missing breakdown displays Unknown. Provider eviction, prefix changes or independent refreshes can change the next hit rate. The meter never sends warming requests.
- Recorded cost may reflect provider reporting or OpenCode catalog pricing. A blank amount means the data is unavailable. Savings compare cached and uncached catalog prices for the same input, so they can differ from a bill or subscription.
- CPU and RAM describe the computer running the desktop app, even when connected to a remote server. CPU needs two samples before it can show a percentage.

## Desktop screenshots

The chat, tooltip and model share views use bundled fixture data. The original calendar and bar views show an empty server.

![Desktop chat with token, cache, CPU and RAM meters](token-history/chat.png)

![Token history with the 365-day calendar selected](token-history/tiles.png)

![Token history with 30 days of bars selected](token-history/bars.png)

![Hover breakdown for the last step](token-history/hover.png)

![Model share for the bundled single-model example](token-history/models.png)
