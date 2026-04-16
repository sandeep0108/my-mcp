import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerTools } from "./tools.js";

const PORT = Number(process.env.PORT || 3000);

const app = express();
app.use(express.json());

// CORS — required so browser-based MCP clients (ChatGPT custom connectors,
// hosted MCP Inspector, etc.) can call this server.
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, mcp-session-id, mcp-protocol-version",
  );
  res.setHeader("Access-Control-Expose-Headers", "mcp-session-id");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Stateless: build a fresh server + transport per request, no session tracking.
app.post("/mcp", async (req, res) => {
  const server = new McpServer({ name: "my-mcp", version: "1.0.0" });
  registerTools(server);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    transport.close();
    server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

// In stateless mode, GET/DELETE aren't used; reply with 405 so clients fail clearly.
app.get("/mcp", (_req, res) =>
  res.status(405).json({ error: "Method Not Allowed (stateless mode)" }),
);
app.delete("/mcp", (_req, res) =>
  res.status(405).json({ error: "Method Not Allowed (stateless mode)" }),
);

app.listen(PORT, () => {
  console.log(`MCP Server (HTTP) running on http://localhost:${PORT}/mcp`);
});
