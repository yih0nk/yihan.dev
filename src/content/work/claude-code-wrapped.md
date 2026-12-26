Run `npx wrapped-cc` and it reads the history Claude Code already keeps on your computer, then opens a page in your browser: how much you used it, when you work, your top tools, how many subagents you sent out, and what the bill would have been at API prices. It plays as an 11-scene story in a pretend terminal and ends on one of ten archetypes, from AGENT MAXXER to CASUAL ENJOYER.

## Privacy | Why it runs on your machine

My first idea was a website where you upload your history. The history folder is hidden, mine was about 4 GB, only Chrome lets a web page read a folder, and asking strangers to upload everything they have typed to Claude is a hard thing to ask. So it runs locally, makes no network requests and has no dependencies. The output is one HTML file with the font inside it.

What appears on the page is decided by an allow-list. Built-in slash commands and well-known developer commands are shown by name. Your own commands are only counted. Project names and words from your prompts appear only if you pass `--names` or `--phrases`.

The tests check this by planting fake secrets in a made-up history, including a project called SECRET_PROJECT_X, and failing if any of them show up in the page or the data behind it.

## Counting | Counting usage

Claude Code keeps its transcripts as files with one JSON record per line. The scanner reads every file a line at a time, and my 4 GB took about 20 seconds.

Token counts need care. The transcripts repeat the same usage record on several lines, so adding up every line overstates usage by a lot. The scanner keys usage by message id and keeps one record per message. A "prompt" means something you typed, so tool results, compaction summaries, subagent traffic and hook output are left out of the count.

Claude Code deletes transcripts after 30 days by default. For older months the tool falls back to a second file that only holds prompts and their dates, so those months get prompt counts, and the page shows which dates it found.

## The cards | The cards

I tried three designs for the card you post: a receipt, a tarot card and a newspaper front page. Only the receipt survived. The final three share one retro look and are saved as images by the page itself: a receipt, a terminal and a player card.

{fig:cards}
