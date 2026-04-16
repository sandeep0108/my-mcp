# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Minimal demo of a Model Context Protocol (MCP) server exposed over HTTP. The entire server is `server.js` — an Express app that mounts an `McpServer` instance from `@modelcontextprotocol/sdk` at `POST /mcp` and registers one tool (`get_order_details`) whose input is validated with `zod`. Port 3000 is hardcoded.

The `getOrder` function in `server.js` is a stub — the comment notes it stands in for "Laravel, DB, anything." Treat it as the integration seam when wiring real data sources.

## Running

There is no `start` script in `package.json` (only the default placeholder `test`). Run the server directly:

```bash
node server.js
```

## Known inconsistency to fix before running

`package.json` declares `"type": "commonjs"`, but `server.js` uses ESM `import` syntax. As-is, `node server.js` will throw `SyntaxError: Cannot use import statement outside a module`. Either change `package.json` to `"type": "module"` or convert `server.js` to `require(...)`. Confirm which direction the user wants before changing — both are valid.

## Adding tools

New tools are registered via `server.tool(name, zodSchemaObject, handler)`. The handler must return `{ content: [{ type: "text", text: ... }] }`. Follow the shape of `get_order_details` in `server.js`.
