# Todo Widget

A lightweight desktop TODO widget built with Electron. It lives in the bottom-right corner of your screen and stays on top of other windows so your tasks are always visible.

## Features

- **Always-on-top** — sits in the bottom-right corner, never hidden behind other apps
- **Frameless & transparent** — minimal UI that blends into your desktop
- **Per-item customization** — change text color and font for each todo item
- **Inline editing** — double-click any item to edit it directly
- **Done toggle** — check off tasks; completed items sort to the bottom
- **Reorder** — move items up or down freely
- **Background themes** — 5 color themes for the widget background
- **Bold text** — make any todo item bold with the **B** button
- **Resizable** — drag the left edge (width), top edge (height) or top-left corner (both); size is remembered
- **Click-through** — the window fits the widget exactly, so nothing around it blocks clicks
- **Calendar history** — 📅 shows a monthly calendar of completed tasks; click a day to see what you finished and when
- **Corgi mini mode** — minimize to an animated corgi that holds a tennis ball showing your remaining tasks
  - blinks, tilts its head, hops and wiggles
  - sometimes drops the ball, which bounces and rolls away, then rolls back to be caught
  - drag to move, mouse wheel to resize, double-click to open
- **Persistent storage** — todos, history and settings are saved locally across sessions

## Tech Stack

- [Electron](https://www.electronjs.org/) — desktop app shell
- Vanilla JS / HTML / CSS — no frontend framework
- JSON file storage — lightweight local persistence

## Getting Started

```bash
npm install
npm start
```
