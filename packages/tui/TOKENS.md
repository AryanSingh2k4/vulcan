# Token history

Open `/tokens` in the terminal to see the last 365 local calendar days across projects on the connected server. Reopen the dashboard to refresh it.

| Key | Action |
| --- | --- |
| t | Show daily tiles. Brighter tiles indicate more tokens. The diamond marks the selected date. |
| g | Show the line graph. |
| b | Show bars. |
| 1, 2, 3 | Switch to 30, 90 or 365 days. |
| ←, → | Inspect the previous or next day or chart column. |
| Esc | Return to chat. |

Each column sums the dates shown below the chart. Narrow terminals group more days per column. The dashboard uses OpenCode's stored session statistics, including input, output, reasoning, cache reads, cache writes and recorded compaction usage. Deleted history and requests that never reported usage cannot be recovered. Cached tokens count toward volume even when discounted.

## Chat meters

- **Cache** shows the last assistant step's cache reads divided by all prompt tokens, including writes. A dash indicates missing data or no known cache support.
- **Live** estimates remaining time from the start of the last request with a cache read or write. It uses the model's cache lifetime or Anthropic's five-minute default. A tilde marks an estimate. Providers can evict entries early, and a changed prompt prefix can miss a warm cache. With an unknown lifetime the meter shows the age of the observed hit or write and `TTL ?`. The meter sends no keep-alive requests.
- **CPU** and **RAM** sample the terminal host once per second. CPU measures busy time across cores between samples. RAM measures total minus free memory as a share of total memory.
