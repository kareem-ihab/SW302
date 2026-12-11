# Smart Trip & Itinerary Planner

SW302 Assignment 3: an offline-first React planner with budget and time rollups, drag and drop, URL filters, undo/redo and optimistic sync against a Mock Service Worker server.

## Setup

Needs Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev       # development server, http://localhost:5173
npm run lint      # ESLint, zero errors and warnings
npm run build     # production build
npm run preview   # serve the build, http://localhost:4173
```

To test offline loading, use `build` + `preview`, open the page once, then go offline (DevTools > Network > Offline) and reload.

## Seeding 500+ activities

Click **Seed 520 activities** in the toolbar and confirm. **Reset sample data** brings back the small trip.

## Testing errors and conflicts

Set **Mock server** to _Fail (500)_ or _Conflict once (409)_, then change any card.

## Shortcuts

Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, Ctrl/Cmd+N quick add. Many browsers reserve Ctrl/Cmd+N for a new window and never send it to the page, so **Alt+N** and the **Quick add** button do the same thing. Shortcuts are ignored while typing or while a dialog is open.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `TripProvider` wraps `App`. `App` renders `Header`, `Toolbar`, `ItineraryBoard` (inside `ErrorBoundary`), the dialogs and `Toast`. The board renders one `DayColumn` per active day, and each column renders memoized `ActivityCard`s. Cards and columns receive props instead of reading context, because a context change would re-render them regardless of `React.memo`. Three dialogs share one `Dialog` shell, so focus trapping and Escape handling exist in a single place.

**State and URL synchronization.** One `useReducer` holds the trip; state and actions have separate contexts. Cards are stored as one array per day, so changing a day replaces only that array. Theme, currency, dialogs and drag highlights are local `useState`. Search and tags are not trip data: they live in `App`, are written to `URLSearchParams` by an effect, and are read back on load and on `popstate`. Tag clicks push history entries; typing replaces the current one, so Back is not flooded with letters.

**Optimistic updates and rollback.** The reducer applies a change immediately and adds the item's key to a `dirty` queue. It also keeps `synced`, the last copy the server confirmed. The provider sends one request at a time, when the queue changes, when the browser comes online and every 30 seconds. On success `synced` is updated. On HTTP 500 the item is restored from `synced`, so cards and totals roll back together. On HTTP 409 the user chooses between both versions. The server otherwise accepts the latest write (Last-Write-Wins). The trade-off of queueing keys instead of operations is simplicity: repeated edits merge into one request, but a failure rolls back every unsent edit of that item. Only day columns and activities are synced; the trip name and budget stay local.

**Performance.** Custom windowing avoids a dependency but needs fixed-height cards, so long titles are truncated. `ActivityDetailModal`, `ConflictModal` and the MSW library are separate chunks. localStorage was chosen over IndexedDB for its small synchronous API, at the cost of rewriting the whole trip on each change.

**Debugging challenge.** Offline reload worked, but opening the activity editor offline showed the error screen. The cause was code splitting: the lazy chunk had never been requested while online, so it was not in the cache. Preloading the modal would have defeated lazy loading. Instead, Vite now emits a build manifest and the service worker (`public/sw.js`) caches every listed file during installation. The chunks are stored but still not executed until needed. The same worker also loads MSW, because one scope can only have one active service worker.

## Submission documents

- [Accessibility audit](docs/axe-report.md)
- [Performance analysis](docs/performance-analysis.md)
- [Build output with code-split chunks](docs/build-output.png)

Currency conversion uses fixed sample rates (1 USD = 50 L.E., 1 EUR = 55 L.E.).
