# TriC

A free, open-source desktop app for time management based on [Cal Newport's 3C method](https://www.youtube.com/watch?v=6sVXPqlimuU).

TriC was built to bring the Capture-Configure-Control workflow into a single, distraction-free tool — helping you boost productivity and take full control of your time.

## Why TriC?

Most productivity apps are either too simple (just a to-do list) or too complex (project management suites). TriC is purpose-built for personal time management:

- **Capture** every thought instantly with global shortcuts
- **Configure** tasks into roles and plans during a daily shutdown
- **Control** your day with time blocking

## How It Works

### 1. Capture — Inbox & Working Memory

Throughout your day, whenever a task or idea comes to mind:

- Press the **global shortcut** (or open the Inbox tab) to quickly add a task
- For things that aren't tasks — reference material, notes, context — use the **Working Memory** pad (also accessible via shortcut) on the right side of the Inbox tab

Don't organize anything yet. Just capture and move on.

### 2. Configure — Daily Shutdown

At the end of your workday, process everything you captured:

1. **Review** each inbox task and assign it to the appropriate **role** (e.g., Work, Side Project, Life)
2. **Check Working Memory** — if any notes relate to a task, open the task card and add details
3. Once everything is sorted, press the **Shutdown** button to clear your inbox

The rule is simple: **your inbox must be empty before you stop working.** This frees your mind from open loops.

### 3. Control — Board Views

The Board tab provides three planning horizons:

| View | Purpose |
|------|---------|
| **Daily** | Click a time slot or drag a task card to schedule when you'll work on it today. Customize time range in Settings. |
| **Weekly** | View your kanban board and plan which day each task gets worked on. |
| **Quarterly** | Set big-picture goals for the quarter to guide your weekly and daily decisions. |

Each role has a **kanban board** with four columns:

- **To be Processed** — Tasks that need attention
- **Waiting** — Blocked on a question or someone's response
- **In Progress** — Currently being worked on
- **Done** — Completed tasks

### Recommended

Watch [this video by Cal Newport](https://www.youtube.com/watch?v=6sVXPqlimuU) to fully understand the 3C time management method. It will help you get much more out of TriC.

## Tech Stack

- **Desktop framework:** [Tauri v2](https://tauri.app) (Rust backend)
- **Frontend:** React + TypeScript + TailwindCSS v4
- **UI components:** [shadcn/ui](https://ui.shadcn.com)
- **State management:** Zustand
- **Database:** SQLite (via Tauri SQL plugin)

All data is stored locally. No accounts, no cloud, no tracking.

## Installation

Download the latest release for your platform from the [Releases page](https://github.com/jacklee971/TriC/releases/latest).

### macOS

1. Download the `.dmg` file (Apple Silicon or Intel)
2. Open the `.dmg` and drag **TriC** to your Applications folder
3. On first launch, macOS will block the app (it's not code-signed yet)
4. Go to **System Settings → Privacy & Security** → click **"Open Anyway"**
5. Or: right-click the app → **Open** → **Open**

### Windows

1. Download the `.exe` installer
2. Run the installer — Windows SmartScreen may show a warning
3. Click **"More info"** → **"Run anyway"**
4. Follow the installation wizard

### Linux

1. Download the `.AppImage` or `.deb` file
2. **AppImage:** `chmod +x TriC_*.AppImage` then run it
3. **deb:** `sudo dpkg -i tric_*.deb`

## Development

### Prerequisites

- [Node.js](https://nodejs.org) (v18+)
- [Rust](https://rustup.rs)
- [Tauri CLI prerequisites](https://v2.tauri.app/start/prerequisites/)

### Setup

```bash
# Clone the repository
git clone https://github.com/jacklee971/TriC.git
cd TriC

# Install dependencies
npm install

# Start development server
npm run tauri dev
```

### Build

```bash
npm run tauri build
```

## Default Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + Shift + 1` | Quick Inbox popup |
| `Cmd/Ctrl + Shift + 2` | Working Memory popup |

Shortcuts can be customized in **Settings**.

## Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

## Feedback & Contact

Have feedback, ideas, or just want to connect? Feel free to reach out on [LinkedIn](https://www.linkedin.com/in/jacklee9707/). I'm always happy to chat about productivity, time management, or anything else.

## License

[MIT](LICENSE)
