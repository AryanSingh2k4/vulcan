# Desktop token history

Click the strip under the chat box, choose **Token history** in the command palette, or enter `/tokens`. The dialog loads the last 365 UTC days from the connected OpenCode server. Choose a rolling 30, 90 or 365 days or a calendar year. Filter by provider and model in **Tiles**, **Line** and **Bars**. Hover a tile or chart point to inspect a day. Refresh to include new activity.

Open **Settings → Token history** or select **Models** for a donut of all models in the period. The smallest shares are grouped under Other when there are more than six models. Each remains selectable. Unattributed includes usage without model metadata. Hover a total in the dashboard or below the composer to inspect uncached input, cache reads, cache writes, output and reasoning.

The history sums recorded input, output, reasoning, cache reads and cache writes across projects, including compaction. This measures volume. Providers may price cached tokens differently. Unreported usage and deleted history cannot be reconstructed. An older server that lacks daily totals needs to be updated.

## Below the chat box

- The token count is the latest assistant step with usage in the active context. It respects compaction and reverted messages.
- Cache shows the percentage of prompt tokens read from cache. Prompt tokens include fresh input, cache reads and cache writes.
- A tilde marks an estimate. After a cache hit or write the countdown uses the model's configured cache lifetime from the request start, with a five-minute default for Anthropic. An unknown lifetime displays `TTL ?`. Providers may evict entries sooner or refresh them independently. The meter sends no warming requests.
- CPU and RAM describe the computer running the desktop app, even when connected to a remote server. CPU needs two samples before it can show a percentage.

## Desktop screenshots

The chat, tooltip and model share views use bundled fixture data. The original calendar and bar views show an empty server.

![Desktop chat with token, cache, CPU and RAM meters](token-history/chat.png)

![Token history with the 365-day calendar selected](token-history/tiles.png)

![Token history with 30 days of bars selected](token-history/bars.png)

![Hover breakdown for the last step](token-history/hover.png)

![Model share for the bundled single-model example](token-history/models.png)
