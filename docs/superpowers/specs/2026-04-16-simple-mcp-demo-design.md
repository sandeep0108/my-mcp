# Simple MCP Demo Server — Design

## Goal

Build a small, dependable Model Context Protocol (MCP) server suitable for a
live demo. It exposes three useful tools (weather, current time, calculator)
and runs over both transports — stdio (for Claude Desktop / Claude Code) and
HTTP (for MCP Inspector and remote clients).

The current `server.js` in the repo is a starter scaffold that does not run
(ESM/CommonJS mismatch and an outdated transport call). This design replaces
it.

## Non-Goals

- No database, authentication, or persistent storage.
- No paid third-party APIs (no API keys to fumble with on stage).
- No production hardening (rate-limiting, observability, etc.).

## Architecture

```
my-mcp/
├── package.json          ("type": "module")
├── tools.js              tool definitions, registered against an McpServer
├── stdio.js              entrypoint: stdio transport
├── http.js               entrypoint: Express + StreamableHTTPServerTransport
└── README.md             demo run instructions
```

A single `registerTools(server)` function in `tools.js` attaches all three
tools to a passed-in `McpServer` instance. Each entrypoint constructs the
server, calls `registerTools`, then connects its own transport. Tool logic
lives in one place; transports are interchangeable.

## Tools

### `get_weather`

- **Input:** `latitude` (number), `longitude` (number)
- **Behavior:** GETs
  `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,wind_speed_10m,weather_code`
  via `fetch`, returns the `current` block as pretty-printed JSON text.
- **Why Open-Meteo:** no API key, instant for a live demo.

### `get_current_time`

- **Input:** `timezone` (string, optional; defaults to `"UTC"`)
- **Behavior:** returns the current time formatted via
  `Intl.DateTimeFormat` for the given IANA timezone, plus the ISO timestamp.
- **Validation:** invalid timezone strings throw a descriptive error.

### `calculate`

- **Input:** `expression` (string, e.g. `"2 + 2 * (5 - 1)"`)
- **Behavior:** evaluates basic arithmetic (`+`, `-`, `*`, `/`, parentheses,
  decimals, unary minus) using a small recursive-descent parser. **Does not
  use `eval()`.**
- **Output:** the numeric result as text.

## Transports

### `stdio.js`

Uses `StdioServerTransport` from
`@modelcontextprotocol/sdk/server/stdio.js`. Run via `node stdio.js`. No
network I/O — Claude Desktop / Claude Code spawns the process and
communicates over stdin/stdout.

### `http.js`

Uses `StreamableHTTPServerTransport` from
`@modelcontextprotocol/sdk/server/streamableHttp.js`, mounted on Express at
`POST /mcp` (with matching `GET` and `DELETE` for the streamable-HTTP
session lifecycle). Listens on port 3000.

For demo simplicity, the HTTP server runs in **stateless mode** — each
request creates a fresh transport and server, no session IDs to manage.
This is the recommended pattern for demos and is documented in the SDK.

## Error Handling

Every tool wraps its body in `try/catch`. On failure it returns:

```js
{
  content: [{ type: "text", text: `Error: ${message}` }],
  isError: true,
}
```

This keeps the demo from crashing if (e.g.) Open-Meteo is briefly
unreachable or the user types `1/0`.

## Dependencies

Already in `package.json`:

- `@modelcontextprotocol/sdk` ^1.29.0
- `express` ^5.2.1
- `zod` ^4.3.6

`package.json` will be updated to `"type": "module"` so the ESM imports the
SDK requires actually work.

## Demo Flow

1. `node http.js` — start the HTTP server.
2. Open MCP Inspector (`npx @modelcontextprotocol/inspector`) →
   connect to `http://localhost:3000/mcp` → invoke each tool live.
3. Show stdio mode by adding the `stdio.js` entry to Claude Desktop's
   `claude_desktop_config.json` and invoking the same tools from chat.

## README Content

`README.md` is part of the deliverable and frames the project for someone
seeing MCP for the first time. It covers, in this order:

1. **What is MCP** — three framings, in this order:
   - One-line: *"Your API → wrapped as MCP tools → usable by ChatGPT
     like built-in tools."*
   - Pitch: *"MCP is the way to make your own tools usable by ChatGPT
     (and other MCP clients) globally."*
   - Mental model: *"Expose my app as a tool server → ChatGPT can call
     it anytime."*
2. **What you'll build** — bullet list: small MCP server in Node.js;
   define tools (your APIs); register it in ChatGPT / Claude Desktop;
   use it from any chat.
3. **The three tools** — short description of `get_weather`,
   `get_current_time`, `calculate`.
4. **Project layout** — the file tree from this spec.
5. **Install & run** — `npm install`, then `node http.js` or
   `node stdio.js`.
6. **Try it with MCP Inspector** — exact `npx` command, the URL to paste,
   and the tools that will appear.
7. **Hook it into Claude Desktop** — the JSON snippet to add to
   `claude_desktop_config.json`, with the absolute path to `stdio.js`.
8. **Hook it into ChatGPT** — note the current state of MCP support in
   ChatGPT and the equivalent registration step.
9. **Extending it** — one paragraph on how to add a new tool by editing
   `tools.js`.

## Out of Scope

- Tests (this is a demo scaffold; manual verification via MCP Inspector
  is the acceptance check).
- Multiple concurrent clients on HTTP (stateless mode handles them
  individually but this isn't load-tested).
