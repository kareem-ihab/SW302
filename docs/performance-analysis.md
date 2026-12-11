# Performance analysis (520 activities)

![Chrome Performance trace](./performance-trace.png)

The recording ([performance-trace.json](./performance-trace.json), loadable in DevTools) covers typing "temple" in the search box, scrolling a column and moving a card on the production build.

**Bottlenecks.** The main cost with 520 activities is the DOM, not React state. Without virtualization the page holds 520 cards and 7,424 elements, so every filter change forces React to reconcile hundreds of cards and the browser to lay them out again. Searching is the heaviest interaction because it can change every column at once.

**Optimizations.** Columns with more than 30 cards use custom windowing, leaving 64 cards (1,048 elements) in the DOM. `ActivityCard` is wrapped in `React.memo`, its callbacks are stable, and `DayColumn` compares its filtered list item by item, so editing one card re-renders only that card and its own column. Rollups and filtering are memoized.

**Result.** In headless Chromium, the median time to apply a search fell from 39.7 ms without virtualization to 25.1 ms with it. Moving a card took about 4 ms in both cases, because memoization already limits that work. The recorded trace reports an interaction latency (INP) of 33 ms.

**Remaining cost.** Each change writes the whole trip to localStorage; IndexedDB with per-record writes would scale better.
