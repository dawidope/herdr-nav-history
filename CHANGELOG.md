# Changelog

What changed in each version of Nav history, newest first. Versions follow
[semver](https://semver.org): a new minor for new things, a new patch for fixes.
**Nav history: status** in the palette shows the version you have.

## [0.2.0] - 2026-12-03

### New

- Nav history follows you to another layout. Switching layouts used to stop it until you started it again there.
- **Nav history: stop** turns it off in every layout, until **Nav history: start**.

## [0.1.1] - 2026-12-01

### Fixed

- The history is now kept between starts, saved in `data/nav-history/history.json` in your Herdr home. 0.1.0 lost it on every restart.

## [0.1.0] - 2026-12-01

The first version.

### New

- The mouse side buttons step back and forward through where you've been, anywhere in the window, over terminals too.
- A step is a pane you focused (an agent, a terminal), so switching tabs and spaces counts; opening Files, switching to Changes or closing the panel is a step too, and going back restores it.
- Quick changes inside one tab merge into one step.
- Works like a browser: going somewhere new drops forward; closed panes are skipped.
- Keys: `Alt+Shift+←` / `Alt+Shift+→` and `Ctrl+Shift+H` for a history list (`⌥⇧←` / `⌥⇧→` and `⌘⇧H` on macOS).
- Settings in `nav-history.json`: mouse and keys each on or off, swap the buttons, panels on or off, how quick changes merge, how many steps to keep (50 by default).
- The history is kept between starts.
- Palette: Nav history start, list, back, forward, status, settings, clear, stop.
