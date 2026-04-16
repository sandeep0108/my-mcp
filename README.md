# my-mcp

A small, runnable **Model Context Protocol (MCP)** server in Node.js — built as a live demo of how to expose your own tools to ChatGPT, Claude, and any other MCP client.

Author: **Sandeep Thakkar**

---

## What is MCP?

> **One-liner:** Your API → wrapped as MCP tools → usable by ChatGPT like built-in tools.

> **The pitch:** MCP is the way to make your own tools usable by ChatGPT (and other MCP clients) globally.

> **Mental model:** *"Expose my app as a tool server → ChatGPT can call it anytime."*

In short: write a small server that lists the tools it offers and how to call them. Any MCP-compatible LLM client (ChatGPT, Claude Desktop, Claude Code, MCP Inspector, etc.) can connect to that server and invoke the tools on the user's behalf — exactly the way it invokes built-in tools today.

---

## What you'll build here

- A small **MCP server** in Node.js
- **Three tools** (your "APIs"): weather, current time, calculator
- **Two transports** so the same server runs locally (stdio) *or* over HTTP
- **Registration steps** for ChatGPT, Claude Desktop, and MCP Inspector
- A working baseline you can extend with your own tools

---

## The tools

| Tool | Inputs | What it does |
|------|--------|--------------|
| `get_weather` | `latitude`, `longitude` | Calls the free [Open-Meteo](https://open-meteo.com) API and returns current temperature, wind speed, weather code. **No API key required.** |
| `get_current_time` | `timezone` *(optional, IANA name, defaults to `UTC`)* | Returns the current time formatted for the given timezone, plus an ISO timestamp. |
| `calculate` | `expression` (string) | Safely evaluates a basic arithmetic expression (`+`, `-`, `*`, `/`, parentheses, decimals) using a small parser — **no `eval`**. |

---

## Project layout

```
my-mcp/
├── package.json     ESM Node project
├── tools.js         tool definitions (one place for all three tools)
├── stdio.js         entrypoint: stdio transport (for Claude Desktop / Code)
├── http.js          entrypoint: Express + Streamable HTTP transport
└── README.md
```

`tools.js` exports `registerTools(server)` which attaches the three tools to any `McpServer` instance. Each entrypoint (`stdio.js`, `http.js`) creates the server, registers the tools, then wires up its transport. Tool logic lives in one place; transports are interchangeable.

---

## Install & run

Requires **Node.js 18+** (uses native `fetch` and ESM).

```bash
npm install

# HTTP transport — for MCP Inspector, ChatGPT, or any HTTP-capable client
npm run http        # → http://localhost:3000/mcp

# stdio transport — for Claude Desktop / Claude Code
npm run stdio
```

---

## Pick your client

Same server, four ways to drive it. Pick whichever matches what you have:

| Client | Transport | Cost | Setup difficulty | Best for |
|--------|-----------|------|------------------|----------|
| **MCP Inspector** | HTTP (`http.js`) | Free | ★ Easiest — zero install | First test, debugging, live demos |
| **Claude Desktop** | stdio (`stdio.js`) | Free | ★★ Edit one JSON file | Day-to-day chat with the tools |
| **Claude Code** | stdio (`stdio.js`) | Free | ★★ Edit one JSON file | Using the tools while coding |
| **ChatGPT** | HTTP (`http.js`) + ngrok | Plus / Team / Enterprise | ★★★ Public URL + Dev Mode toggle | Showing it works in ChatGPT |

Detailed steps for each below.

---

## Option 1 — MCP Inspector (easiest, recommended for the demo)

[MCP Inspector](https://github.com/modelcontextprotocol/inspector) is a browser UI for poking at any MCP server. Zero install, works for everyone.

```bash
# Terminal 1 — start this server
cd my-mcp
npm install
npm run http                          # → http://localhost:3000/mcp

# Terminal 2 — start the Inspector
npx @modelcontextprotocol/inspector   # opens a browser tab automatically
```

In the Inspector UI:

1. **Transport Type:** `Streamable HTTP`
2. **URL:** `http://localhost:3000/mcp`
3. Click **Connect**
4. Open the **Tools** tab → you'll see `get_weather`, `get_current_time`, `calculate`
5. Click a tool → fill the form → **Run Tool** → result appears below

**Try these inputs:**

| Tool | Inputs |
|------|--------|
| `calculate` | `expression`: `(15 * 3) + 100 / 4` |
| `get_current_time` | `timezone`: `Asia/Kolkata` |
| `get_weather` | `latitude`: `23.03`, `longitude`: `72.58` (Ahmedabad) |

---

## Option 2 — Claude Desktop

Free, works on Mac / Windows / Linux. Uses the **stdio** transport (no HTTP server needed).

**1.** Install Claude Desktop: <https://claude.ai/download>

**2.** Open the config file (create it if it doesn't exist):

| OS | Path |
|----|------|
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

**3.** Paste this (replace the path with the absolute path to **your** `stdio.js`):

```json
{
  "mcpServers": {
    "my-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/my-mcp/stdio.js"]
    }
  }
}
```

**4.** Fully quit and reopen Claude Desktop. Click the tools icon in the chat input — you should see `my-mcp` listed with the three tools.

**5.** Try these prompts:

- *"What's the weather at latitude 23.03, longitude 72.58?"*
- *"What time is it right now in Asia/Kolkata?"*
- *"Calculate (15 * 3) + 100 / 4."*

---

## Option 3 — Claude Code

Same `stdio.js`, different config file. Works at the project level.

**1.** Install Claude Code if you don't have it: <https://docs.claude.com/claude-code>

**2.** In the directory where you want the tools available, create `.mcp.json`:

```json
{
  "mcpServers": {
    "my-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/my-mcp/stdio.js"]
    }
  }
}
```

**3.** Run `claude` in that directory. Run `/mcp` inside the session to confirm `my-mcp` is connected. The tools become callable in chat — try the same prompts as above.

---

## Option 4 — ChatGPT (Developer Mode / Custom Connectors)

ChatGPT can call any standard MCP server via **Developer Mode → Custom Connectors**. Available on **Plus / Pro / Team / Enterprise / Edu** plans.

> If you don't see **Connectors** in Settings, your plan or region may not have it yet. Use Option 1 (Inspector) or Option 2 (Claude Desktop) instead — both are free.

**1.** Expose the server over HTTPS (ChatGPT can't reach `localhost`). Use [ngrok](https://ngrok.com):

```bash
# Terminal 1
npm run http              # → http://localhost:3000/mcp

# Terminal 2
ngrok http 3000           # → https://<random>.ngrok-free.app
```

Your public MCP endpoint is now `https://<random>.ngrok-free.app/mcp`.

**2.** Enable Developer Mode in ChatGPT:

- Go to <https://chatgpt.com> on desktop.
- **Settings → Connectors** (or **Settings → Beta features → Developer Mode**, depending on rollout).

**3.** Add the connector:

- Click **Add custom connector**.
- **Name:** `my-mcp`
- **MCP Server URL:** paste your `https://.../mcp` URL.
- **Authentication:** *None*
- Save. ChatGPT will connect and list the three tools.

**4.** Start a new chat with the connector enabled and try:

- *"Use my-mcp to calculate 13 * 47 + 9."*
- *"What's the weather at lat 23.03, lon 72.58?"*
- *"What time is it in Asia/Kolkata?"*

> ⚠️ This demo has **no authentication**. Don't leave it exposed publicly with sensitive tools — anyone with the URL can call it. For production, add a bearer token or OAuth and lock down CORS.

---

## Extending it

To add a new tool:

1. Open `tools.js`
2. Write a handler function that returns `{ content: [{ type: "text", text: "..." }] }`
3. Call `server.registerTool("your_tool_name", { title, description, inputSchema }, handler)` inside `registerTools`
4. Restart the server — the tool is immediately available to every connected client

That's the whole loop: **write a function → register it → an LLM can use it.**

---

## License

[MIT](./LICENSE) © Sandeep Thakkar
