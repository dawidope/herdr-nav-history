// Back/forward through the places you've been, like a browser: the mouse side
// buttons, keys, or a list. A place is a pane (so agents, terminals, tabs and
// spaces) plus the side panel shown beside it (Files, Changes or none).
//
// One mod, three roles, told apart by props().role:
// - none (started with `mod.open nav-history` or the palette): opens the tracker, then closes;
// - "tracker": a kept, frameless 2 px window. It records every change of place, hears the
//   side buttons anywhere in the window and answers this mod's commands. It reopens on the
//   next start; a layout switch closes it (start it again there);
// - "list": the history as a dialog (`nav-history.list`).
//
// Commands (keys.json, palette): nav-history.back, .forward, .list, .status, .clear, .stop
// (.jump is the list's).

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  focused, panes, spaces, layout, run, props, theme,
  openOverlay, closeOverlay, nextCommand, notify,
} from "herdr";
import { createHistory, observe, step, timeline, save, load } from "./history.js";

const NAME = "nav-history";
// Herdr reads an overlay size of 1 or less as a share of the window: keep it above 1.
const SIZE = 2;
const STORE = "nav-history.v1";
// How long after focusing a pane we set its panel: the tabs mod restores each
// space's own panel when the space changes, and ours has to land after that.
const PANEL_DELAY_MS = 300;
const PANEL_NAMES = { files: "Files", changes: "Changes" };

// The live tracker, for the list dialog (module scope is shared by a mod's copies).
let tracker = null;

function trackerWindow() {
  return {
    mod: NAME, kind: "window", key: `${NAME}-tracker`, keep: true, frame: "none",
    width: SIZE, height: SIZE, at: { x: 0, y: 0 }, props: { role: "tracker", size: SIZE },
  };
}

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

/** The side panel shown now ("files", "changes"), null when closed or the layout has none. */
function panelNow() {
  const root = layout(), panel = find(root, "panel"), body = find(root, "panel-body");
  if (!panel || !body) return null;
  return panel.hidden ? null : body.active ?? null;
}

function showPanel(want) {
  const root = layout();
  if (!find(root, "panel") || !find(root, "panel-body") || panelNow() === want) return;
  if (want) {
    run("layout.select", { stack: "panel-body", child: want });
    run("layout.show", { id: "panel" });
  } else {
    run("layout.hide", { id: "panel" });
  }
}

/** "space › tab › pane", for the list. */
function describe(p) {
  const space = spaces().find((s) => s.id === p.space);
  const tab = space?.tabs.find((t) => t.id === p.tab);
  const pane = panes().find((x) => x.pane === p.pane);
  const name = pane ? pane.name || pane.program?.name || pane.title || "pane" : "closed";
  return { where: [space?.name, tab?.name].filter(Boolean).join(" › "), name, gone: !pane };
}

export default class NavHistory extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.role = p.role ?? "start";
    if (this.role === "start") {
      openOverlay(trackerWindow());
      if (p.overlay) closeOverlay(p.overlay);
      notify({ title: "Nav history on", body: "Mouse back/forward now walk through where you've been.", level: "success", timeout: 3000 });
      return;
    }
    if (this.role === "list") {
      this.handle = cx.focus_handle();
      this.handle.focus();
      this.at = null;
      return;
    }
    if (p.size !== SIZE) {
      // Kept by an earlier version at another size: reopen at this one.
      openOverlay(trackerWindow());
      return;
    }
    this.history = null; // loaded on the first render that sees panes
    tracker = this;
    cx.spawn(async (cx) => {
      for (;;) this.command(await nextCommand(), cx);
    });
  }

  async close() {
    if (tracker === this) tracker = null;
  }

  // ---- the tracker

  command(name, cx) {
    if (name === "back") this.go(-1, cx);
    else if (name === "forward") this.go(1, cx);
    else if (name === "jump") {
      // From the list: it closes as it asks, so the tracker does the walking.
      const n = this.pendingJump ?? 0;
      this.pendingJump = 0;
      this.go(n, cx);
    }
    else if (name === "list") this.openList();
    else if (name === "status") {
      const h = this.history ?? createHistory();
      const now = h.current ? describe(h.current) : null;
      notify({
        title: "Nav history",
        body: `back: ${h.back.length} · forward: ${h.forward.length}` + (now ? ` · now: ${now.name}${h.current.panel ? ` + ${PANEL_NAMES[h.current.panel] ?? h.current.panel}` : ""}` : ""),
        timeout: 4000,
      });
    } else if (name === "clear") {
      this.history = createHistory();
      this.persist();
      notify({ title: "Nav history cleared", timeout: 2000 });
    } else if (name === "stop") {
      closeOverlay(props().overlay);
      notify({ title: "Nav history off", body: "Start it again with mod.open nav-history.", timeout: 3000 });
    }
  }

  openList() {
    openOverlay({ mod: NAME, kind: "dialog", width: 560, height: 440, props: { role: "list" } });
  }

  persist() {
    if (this.history) localStorage.setItem(STORE, save(this.history));
  }

  /** n steps back (< 0) or forward (> 0). */
  go(n, cx) {
    if (!this.history || !n) return;
    const live = new Set(panes().map((p) => p.pane));
    const target = step(this.history, n, (id) => live.has(id), Date.now());
    if (!target) return;
    run("pane.focus", { pane: target.pane });
    this.persist();
    cx.timer.after(PANEL_DELAY_MS, () => {
      const h = this.history;
      if (h?.current?.pane !== target.pane) return; // you moved on meanwhile
      showPanel(target.panel);
      h.current = { ...h.current, panel: target.panel };
      this.persist();
    });
  }

  trackerRender() {
    const all = panes();
    if (!this.history) {
      if (!all.length) return div(); // the layout isn't loaded yet
      const live = new Set(all.map((p) => p.pane));
      this.history = load(localStorage.getItem(STORE) ?? "", (id) => live.has(id));
    }
    const f = focused();
    // pane is null on layout terminal blocks and mod blocks: those aren't places here.
    if (f?.pane && observe(this.history, { pane: f.pane, tab: f.tab, space: f.space, panel: panelNow() }, Date.now())) {
      this.persist();
    }
    return div().id(NAME).size_full()
      .on_window_mouse_up("back", (_e, cx) => this.go(-1, cx))
      .on_window_mouse_up("forward", (_e, cx) => this.go(1, cx));
  }

  // ---- the list

  listRender() {
    const t = theme();
    const h = tracker?.history;
    const { items, at } = h ? timeline(h) : { items: [], at: -1 };
    if (this.at === null || this.at >= items.length) this.at = Math.max(0, at - 1);
    const shut = () => closeOverlay(props().overlay);
    const jump = (i) => {
      shut();
      if (!tracker || i === at) return;
      tracker.pendingJump = i - at;
      run(`${NAME}.jump`);
    };
    // Newest at the top, like a browser's history menu.
    const rows = items.map((p, i) => ({ p, i })).reverse();
    const row = ({ p, i }) => {
      const d = describe(p), here = i === at, sel = i === this.at;
      return h_flex().id(`nav-${i}`).h(32).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
        .when(sel, (el) => el.bg(t.selected))
        .hover((s) => s.bg(t.hover))
        .on_click(() => jump(i))
        .child(div().w(18).text_size(11).text_color(here ? t.accent : t.dim).child(here ? "●" : i < at ? "←" : "→"))
        .child(div().flex_1().min_w(0).truncate()
          .text_color(d.gone ? t.dim : t.foreground).when(here, (el) => el.font_semibold())
          .child(d.name + (p.panel ? `  + ${PANEL_NAMES[p.panel] ?? p.panel}` : "")))
        .child(div().max_w(220).truncate().text_size(11).text_color(t.dim).child(d.where));
    };
    return v_flex().id("nav-history-list").track_focus(this.handle)
      .size_full().min_h(0).p(16).gap(10).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => {
        const k = e.key;
        if (k === "escape") shut();
        else if (k === "enter") jump(this.at);
        else if (k === "up") this.at = Math.min(items.length - 1, this.at + 1);
        else if (k === "down") this.at = Math.max(0, this.at - 1);
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(15).font_semibold().text_color(t.foreground).child("Where you've been"))
        .child(div().id("nav-esc").px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer()
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(shut).child("Esc")))
      .child(v_flex().id("nav-rows").flex_1().min_h(0).overflow_y_scroll().gap(2)
        .when(!tracker, (el) => el.child(div().p(8).text_color(t.dim).child("Nav history isn't running: start it with mod.open nav-history.")))
        .when(!!tracker && !items.length, (el) => el.child(div().p(8).text_color(t.dim).child("Nothing yet: move around and come back.")))
        .children(rows.map(row)))
      .child(div().text_size(11).text_color(t.dim).child("↑↓ move · Enter go · mouse back/forward step one"));
  }

  render(_cx) {
    if (this.role === "tracker") return this.trackerRender();
    if (this.role === "list") return this.listRender();
    return div();
  }
}
