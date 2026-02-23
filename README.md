# Quick Canvas

A fast-opening desktop app: white canvas to **paste** (⌘V / Ctrl+V), **crop**, and **move** multiple images, plus **text** elements from the toolbar.


## Prerequisites

- **Node.js** 18+
- **Rust** (for Tauri): install from [rustup.rs](https://rustup.rs)
- **macOS**: Xcode Command Line Tools (`xcode-select --install`)

## Install and run

```bash
# Install JS dependencies
npm install

# Run the app (starts Vite + Tauri window)
npm run tauri dev
```

Or in VS Code: **Run and Debug** → select **"Quick Canvas (Tauri)"** → F5.

## First run (icons)

If the build fails with missing icons, generate them from any 1024×1024 PNG:

```bash
npx tauri icon path/to/your-icon.png
```

## Log console

When you run `npm run tauri dev`, logs appear in **that terminal** — no log files.

## Usage

- **Paste**: `⌘V` / `Ctrl+V` to paste image(s) from the clipboard onto the canvas.
- **Move**: Select an element (click), then drag. Shift+click to multi-select and drag together.
- **Crop**: Select one image, then **right-click** or **double-click** → crop overlay. Drag the crop rectangle, then **Enter** to apply or **Escape** to cancel.
- **Text**: Click the **T** tool, then click on the canvas to place a text box. Edit in place; switch back to Select (first tool) to move it.
- **Delete**: Select element(s) and press Delete or Backspace.
