# Nav history

Back and forward through where you've been, like a browser, Slack or VS Code. The mouse side buttons, two keys or a list step back through the panes you focused (so the agents, terminals, tabs and spaces you were in) and the Files or Changes panel you had open beside them. Nothing is added to the window: it works in Herdr's own layout as it is.

![Nav history](preview.png)

## What you see

- Normally nothing. The mod lives in a frameless 2×2 px window in the window's top-left corner, with no background, border or content.
- **The list** (`ctrl-shift-h`, or the palette's "Nav history: list"): a 560×440 dialog on the theme's popover background, 16px padding, 13px text.
  - Header: "Where you've been" in 15px semibold foreground on the left; on the right an "Esc" hint in 11px dim text, 6×2px padding, radius 5, the theme's hover background and foreground text under the pointer, a hand pointer; clicking it closes the list.
  - Rows, newest at the top, 32px high, radius 7, 10px side padding, 10px gaps, a hand pointer, the hover background under the pointer and the selected background on the selected row:
    - an 18px-wide mark in 11px: `●` in the accent color on where you are now, `←` (back) or `→` (forward) in dim on the others;
    - the pane's name, filling the row and cut at its end: the name someone gave it, else its program's name, else its title; followed by `  + Files` or `  + Changes` when that panel was open. Where you are now is semibold; a pane that has closed reads `closed` in dim;
    - "space › tab" (the space's name, the tab's name) in 11px dim, at most 220px, cut at its end.
  - The list scrolls when it's longer than the dialog. With nothing recorded it reads "Nothing yet: move around and come back."; when the tracker isn't running, "Nav history isn't running: start it with mod.open nav-history."
  - Footer in 11px dim: "↑↓ move · Enter go · mouse back/forward step one".
- **Toasts**: "Nav history on" (success, 3 s) when started; "Nav history off" when stopped; "Nav history cleared"; and the status toast `back: 3 · forward: 1 · now: Claude Code + Changes`.

## How it behaves

- **A place** is a pane plus the side panel shown beside it: `files`, `changes` or none. Focusing another pane is a new place, so switching tabs or spaces is too, however it happened (a click, a key, the agents list, an agent, a command). Opening Files, switching to Changes and closing the panel are places of their own.
- **Quick changes merge**: a new place in the same tab less than 1000 ms after the current one started replaces it instead of adding a step (arrow-key hops, a panel restored right after a space switch).
- **Like a browser**: Back steps to the previous place and puts where you were on the forward list; going somewhere new drops the forward list. The same place twice in a row is kept once. Up to `max` places each way (50 by default); the oldest go first.
- **Going to a place**: focus its pane (`pane.focus`, which also shows its tab and space), then 300 ms later, if you are still on that pane, show its panel as it was: `layout.select {stack: "panel-body", child}` + `layout.show {id: "panel"}`, or `layout.hide {id: "panel"}`. For 1000 ms after a jump, where focus and the panel settle is not a new visit (the tabs mod restores each space's own panel when the space changes).
- **Closed panes** are skipped, both ways, and dropped when the history is loaded.
- **Kept between starts** in `<Herdr home>/data/nav-history/history.json` (`fs/promises` `mkdir` + `writeFile`, one write at a time, the latest wins), read once when the tracker starts and loaded on the first render that also sees panes (before the layout loads, `panes()` is empty and would wipe it). Not `localStorage`: it is kept per props, and a kept window reopens with a new overlay id in its props, so every start would get an empty store.
- **Mouse**: the side buttons step one place back or forward anywhere in the window, over terminals too, on release. In the list, a click goes to that row.
- **Keys** (from this repo's `keys.json`; `keys.macos.json` on macOS has `cmd-shift-h` for the list, since Herdr's Mac keys use cmd): `alt-shift-left` back, `alt-shift-right` forward, `ctrl-shift-h` the list. In the list: Up and Down move, stopping at the ends, Enter goes, Escape closes. Going from the list may take several steps at once.
- **Palette**: "Nav history: start, list, back, forward, status, settings, clear, stop". The palette's back, forward and list run `nav-history.menu-*`, so they work with `"keys": false`.
- **Settings**: `<Herdr home>/nav-history.json`, optional, read when the tracker starts and every 3 s after; a changed file applies at once (a smaller `max` drops the oldest places). Keys: `mouse` (true), `keys` (true: `nav-history.back|forward|list` from keys.json act; false: they do nothing), `swap_buttons` (false), `panels` (true: the panel is part of a place and restored; false: never recorded or touched), `merge_ms` (1000, 0–60000), `max` (50, 1–1000). Invalid JSON or a wrong type or range keeps the defaults for those keys and shows a warning toast once per distinct message. "Nav history: settings" writes the file with the defaults when it's missing (`fs/promises` `writeFile`) and toasts its path.
- Agent statuses (working, blocked, done, idle) aren't shown: they don't change where you've been.

## Built from

- **One mod**, `mods/nav-history/`:
  - `mod.json`: `{ "place": "none", "title": "Nav history", "overlay": { "kind": "window", "frame": "none", "width": 2, "height": 2 }, "palette": [...] }`, the palette running `mod.open {name: "nav-history"}` and `nav-history.list|back|forward|status|clear|stop`;
  - `history.js`: pure functions, tested with `node --test tests/history.test.mjs`: `createHistory`, `observe(h, place, now)`, `step(h, n, exists, now)`, `timeline`, `save`, `load`, `same`;
  - `main.js`: the view, in three roles told apart by `props().role`:
    - none: started by `mod.open`; opens the tracker and closes itself;
    - `"tracker"`: `openOverlay({ mod: "nav-history", kind: "window", key: "nav-history-tracker", keep: true, frame: "none", width: 2, height: 2, at: {x: 0, y: 0}, props: { role: "tracker", size: 2 } })`. Its render reads `focused()` and the layout's `panel` (hidden) and `panel-body` (active) nodes and records the place; its root `div` has `on_window_mouse_up("back" | "forward")`; it answers `nextCommand()`;
    - `"list"`: the dialog, `openOverlay({ kind: "dialog", width: 560, height: 440, props: { role: "list" } })`. It reads the tracker through module scope and asks it to go with the `nav-history.jump` command, since the list closes (and its timers with it) as you choose.
- **A `keys.json` snippet** (and `keys.macos.json` for macOS), merged into the person's `global` keys.
- **`preview.png`** is drawn from `assets/preview.html` (a mock-up with made-up project names), rendered at 1280×800 with a headless browser.
- **`herdr` functions**: `focused`, `panes`, `spaces`, `layout`, `run`, `props`, `theme`, `appHome`, `readTextFile`, `openOverlay`, `closeOverlay`, `nextCommand`, `notify`, `shared`, `checking`; `localStorage`; `fs/promises` `mkdir`, `writeFile`, `exists` and `unlink` (only `nav-history.json`, `data/nav-history/history.json` and `data/nav-history/off`).
- **Commands run**: `pane.focus`, `layout.select`, `layout.show`, `layout.hide`, `nav-history.jump`.
- No programs, no network; the only files outside the mod are `nav-history.json` and `data/nav-history/history.json` in the Herdr home.

## Watch out

- A mod hears the mouse only while it is drawn, and Herdr's shipped layouts don't dock new mods: hence the kept 2 px window. At 1 px or less Herdr reads the size as a share of the window and the window covers everything.
- A kept window comes back with the props it was opened with: a tracker without `size: 2` reopens itself.
- The tracker acts on the button's release; the press still reaches the terminal under the pointer (harmless unless a program there maps the side buttons).
- `focused().pane` is null on layout terminal blocks and mod blocks: those aren't recorded.
- The panel is found by the ids `panel` and `panel-body` of Herdr's main layout; in layouts without them, places have no panel.
- A layout switch closes the tracker before the new layout shows: its `close()` waits (a few `readTextFile` calls; `shared("layout")` changes after the first on Herdr 0.1.18), then opens the tracker again unless a copy already runs there (the layout's own kept one sets the module-level `tracker`) or `data/nav-history/off` exists. Closed for any other reason (quit, reload, replaced), the layout is the same and it does nothing. **Nav history: stop** writes `off`, so other layouts' kept copies close themselves when they start; **start** removes it (not during `herdr-app check`).
- What you open inside Files or Changes (a file, a diff) isn't recorded: Herdr's own Files and Changes don't share it.

## Done when

- After **Nav history: start**, the toast shows and nothing else appears in the window.
- Focus an agent, switch to another space, focus a terminal there: the back side button returns to the agent's space and focuses the agent; forward returns to the terminal.
- In one tab, open Files, then switch to Changes, then close the panel, a second or more apart each: Back reopens Changes, then Files, then closes the panel.
- Going back and then focusing a new pane makes forward do nothing.
- Closing a pane in the middle of the history: Back skips it.
- `alt-shift-left` and `alt-shift-right` do what the side buttons do; `ctrl-shift-h` lists the places newest first with `●` on now, and Enter on a row goes there.
- Restart Herdr: the tracker is back and Back still works.
