# Nav history for Herdr

![Nav history](preview.png)

Back and forward through where you've been in [Herdr](https://herdr.dev), like a
browser, Slack or VS Code: press the **mouse back/forward side buttons** (or a
key) and you step back through the agents, terminals, tabs and spaces you were
in, and the Files or Changes panel you had open beside them.

A [Herdr mod](https://herdr.dev/mods): no change to the app itself.

## What counts as a place

- **A pane you focus**: an agent, a terminal, a mod pane. So switching tabs
  and spaces counts too, however you switched (click, key, agent list, an agent).
- **The side panel beside it**: opening Files, switching to Changes or closing
  the panel is a step of its own. Going back reopens the panel it was.
- Quick changes inside one tab (arrow-key hops, a panel opening right after you
  arrive) merge into one step, so Back takes you to where you *were working*.
- It works like a browser: going somewhere new after going back drops the
  forward steps. Closed panes are skipped. At most 50 steps each way by default. The
  history is kept between starts, in `data/nav-history/history.json` in your Herdr home.

Not (yet) tracked: which file you open inside Files or Changes, and terminal
blocks that a layout places outside the panes.

## Use

| Input | What it does |
|---|---|
| Mouse back / forward side buttons | one step back / forward, anywhere in the window |
| `Alt+Shift+←` / `Alt+Shift+→` (macOS `⌥⇧←` / `⌥⇧→`) | the same, from the keyboard |
| `Ctrl+Shift+H` (macOS `⌘⇧H`) | the history as a list: ↑↓, Enter to go, Esc |
| Palette: "Nav history: …" | start, list, back, forward, status, settings, clear, stop |

## Settings

Optional: `~/.config/herdr-app/nav-history.json` (Windows:
`%USERPROFILE%\.config\herdr-app
av-history.json`). Palette → **Nav history:
settings** creates it with the defaults. Saved changes apply within a few
seconds, no restart.

```json
{
  "mouse": true,
  "keys": true,
  "swap_buttons": false,
  "panels": true,
  "merge_ms": 1000,
  "max": 50
}
```

| Key | Default | |
|---|---|---|
| `mouse` | `true` | the mouse side buttons step back/forward |
| `keys` | `true` | the keys from `keys.json` work (the palette always does) |
| `swap_buttons` | `false` | swap back and forward on the mouse |
| `panels` | `true` | opening Files or Changes is a step, and going back restores the panel |
| `merge_ms` | `1000` | changes in one tab closer than this merge into one step; `0`: never |
| `max` | `50` | steps kept each way (1–1000) |

Mouse only: `"keys": false`. Keys only: `"mouse": false`. A wrong value is
ignored with a warning, and its default is used.

## Install

The quick way: tell your agent (Claude Code, Codex, …) in a Herdr terminal:

```
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/dawidope/herdr-nav-history/tree/main
```

It reads Herdr's guide, copies the mod, merges the keys and checks it, the way
the [Herdr gallery](https://herdr.dev/gallery/?type=mods) installs mods. Then
start it once: palette → **Nav history: start**.

By hand:

1. Copy `mods/nav-history/` into your Herdr home's `mods/`:
   - Windows: `%USERPROFILE%\.config\herdr-app\mods\nav-history\`
   - macOS / Linux: `~/.config/herdr-app/mods/nav-history/`
2. Optional keys: merge this repo's `keys.json` (Windows, Linux) or
   `keys.macos.json` (macOS) into your `~/.config/herdr-app/keys.json` under
   `"global"`. Change the keys to any you like there. Note: once you edit that
   file, Herdr keeps it as yours and stops upgrading it with new default keys.
3. Check it: `herdr-app check ~/.config/herdr-app/mods/nav-history`
4. Start it once: palette → **Nav history: start**, or
   `herdr-app do mod.open '{"name":"nav-history"}'`.
   It comes back on its own on the next start.

It follows you when you switch layouts, Herdr's own or yours.
**Nav history: stop** turns it off in every layout, until you start it again.

## How it works

A mod only hears the mouse while it is drawn, and Herdr's shipped layouts don't
dock new mods. So `nav-history` opens itself as a kept, frameless 2 px window in
the top-left corner (the trick from
[herdr-recall](https://github.com/shihyuho/herdr-recall)). There it:

- reads `focused()` and the layout's `panel` / `panel-body` on every change and
  records the place (`history.js`, pure and tested);
- hears the side buttons with `on_window_mouse_up("back" | "forward")`, over
  terminals too;
- goes back with `pane.focus` (which also selects the tab and space), then
  `layout.select` / `layout.show` / `layout.hide` for the panel;
- keeps the history in `data/nav-history/history.json` (not `localStorage`: Herdr keeps that per props, and the kept window's props change on every start).

Limits of doing this as a mod: it acts on the button's release, and the press
still reaches the terminal under the pointer (harmless unless a program there
uses the side buttons); and it can't see inside Herdr's own Files and Changes.

## Similar mods

- [back-and-forward](https://github.com/stefanoginella/herdr-powertools/tree/master/packages/back-and-forward)
  in herdr-powertools (adapted from [PostHog's](https://github.com/PostHog/herdr)):
  clickable ← → arrows in a status row, history of tabs and spaces (a pane
  switch updates the current step), a recent-workspaces menu on right-click.
  Side buttons over terminals need its `pane-names` header or Alt. Pick it if
  you want visible arrows; pick this one for pane-level steps, Files/Changes,
  plain side buttons in Herdr's own layout, keys and history kept across starts.
- [herdr-recall](https://github.com/shihyuho/herdr-recall): a recent + fuzzy
  switcher (most recently used first, not back/forward).

## Develop

```sh
node --test tests/history.test.mjs
herdr-app check mods/nav-history
```

Saving a file in your installed copy reloads it live.

## Version

See [CHANGELOG.md](CHANGELOG.md). **Nav history: status** shows the version you
have installed. To update, copy `mods/nav-history/` over your copy again (saving
reloads it live; your history and `nav-history.json` stay).

## License

[MIT](LICENSE) © 2026 Dawid Wenderski
