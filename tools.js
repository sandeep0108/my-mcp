import { z } from "zod";

function textResult(text) {
  return { content: [{ type: "text", text }] };
}

function errorResult(message) {
  return {
    content: [{ type: "text", text: `Error: ${message}` }],
    isError: true,
  };
}

async function getWeather({ latitude, longitude }) {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
      `&longitude=${longitude}&current=temperature_2m,wind_speed_10m,weather_code`;
    const res = await fetch(url);
    if (!res.ok) return errorResult(`Open-Meteo returned HTTP ${res.status}`);
    const data = await res.json();
    return textResult(JSON.stringify(data.current, null, 2));
  } catch (err) {
    return errorResult(err.message);
  }
}

function getCurrentTime({ timezone }) {
  const tz = timezone || "UTC";
  try {
    const now = new Date();
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      dateStyle: "full",
      timeStyle: "long",
    }).format(now);
    return textResult(
      JSON.stringify({ timezone: tz, iso: now.toISOString(), formatted }, null, 2),
    );
  } catch (err) {
    return errorResult(`Invalid timezone "${tz}": ${err.message}`);
  }
}

// Tiny recursive-descent calculator. Supports + - * / parens, decimals, unary minus.
function evaluateExpression(input) {
  let pos = 0;
  const src = input.replace(/\s+/g, "");

  function peek() {
    return src[pos];
  }

  function parseExpression() {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = src[pos++];
      const rhs = parseTerm();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = src[pos++];
      const rhs = parseFactor();
      if (op === "/" && rhs === 0) throw new Error("Division by zero");
      value = op === "*" ? value * rhs : value / rhs;
    }
    return value;
  }

  function parseFactor() {
    if (peek() === "+") {
      pos++;
      return parseFactor();
    }
    if (peek() === "-") {
      pos++;
      return -parseFactor();
    }
    if (peek() === "(") {
      pos++;
      const value = parseExpression();
      if (peek() !== ")") throw new Error("Missing closing parenthesis");
      pos++;
      return value;
    }
    return parseNumber();
  }

  function parseNumber() {
    const start = pos;
    while (pos < src.length && /[0-9.]/.test(src[pos])) pos++;
    if (start === pos) throw new Error(`Unexpected character "${src[pos] ?? "EOF"}"`);
    const value = Number(src.slice(start, pos));
    if (Number.isNaN(value)) throw new Error(`Invalid number "${src.slice(start, pos)}"`);
    return value;
  }

  if (src.length === 0) throw new Error("Empty expression");
  const result = parseExpression();
  if (pos !== src.length) throw new Error(`Unexpected character "${src[pos]}"`);
  return result;
}

function calculate({ expression }) {
  try {
    const value = evaluateExpression(expression);
    return textResult(String(value));
  } catch (err) {
    return errorResult(err.message);
  }
}

export function registerTools(server) {
  server.registerTool(
    "get_weather",
    {
      title: "Get Current Weather",
      description:
        "Get the current weather for a latitude/longitude using the Open-Meteo API.",
      inputSchema: {
        latitude: z.number().describe("Latitude in decimal degrees"),
        longitude: z.number().describe("Longitude in decimal degrees"),
      },
    },
    getWeather,
  );

  server.registerTool(
    "get_current_time",
    {
      title: "Get Current Time",
      description: "Return the current time in the given IANA timezone (defaults to UTC).",
      inputSchema: {
        timezone: z
          .string()
          .optional()
          .describe('IANA timezone name, e.g. "Asia/Kolkata". Defaults to UTC.'),
      },
    },
    getCurrentTime,
  );

  server.registerTool(
    "calculate",
    {
      title: "Calculator",
      description:
        "Evaluate a basic arithmetic expression (+, -, *, /, parentheses, decimals).",
      inputSchema: {
        expression: z.string().describe('Arithmetic expression, e.g. "2 + 3 * 4"'),
      },
    },
    calculate,
  );
}
