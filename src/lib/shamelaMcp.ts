const MCP_URL = "https://mcp.shamela.ws";

function parseMcpResponse(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  const dataLines = trimmed
    .split("\n")
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim())
    .filter((l) => l && l !== "[DONE]");
  for (let i = dataLines.length - 1; i >= 0; i--) {
    try {
      return JSON.parse(dataLines[i]);
    } catch {
      // devam et
    }
  }
  return null;
}

async function callMcpRpc(
  method: string,
  params: Record<string, unknown>,
  sessionId?: string
): Promise<{ data: Record<string, unknown> | null; sessionId?: string }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;

  const res = await fetch(MCP_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method,
      params,
    }),
  });

  const nextSession = res.headers.get("Mcp-Session-Id") || sessionId;
  const text = await res.text();
  return { data: parseMcpResponse(text), sessionId: nextSession };
}

export interface ShamelaMcpSnippet {
  title: string;
  excerpt: string;
}

export async function queryShamelaMcp(arabicOrTurkishQuery: string): Promise<ShamelaMcpSnippet[]> {
  try {
    const initRes = await callMcpRpc("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "mizan-ut-tarih", version: "1.0.0" },
    });
    const sid = initRes.sessionId;

    const listRes = await callMcpRpc("tools/list", {}, sid);
    const tools =
      ((listRes.data?.result as {
        tools?: Array<{ name: string; inputSchema?: { properties?: Record<string, unknown> } }>;
      })?.tools) || [];
    const searchTool = tools.find((t) => /search/i.test(t.name)) || tools[0];
    if (!searchTool) return [];

    const props = Object.keys(searchTool.inputSchema?.properties || {});
    const queryParamKey =
      props.find((k) => /^(query|q|keyword|text|search)$/i.test(k)) || props[0] || "query";

    const callRes = await callMcpRpc(
      "tools/call",
      {
        name: searchTool.name,
        arguments: { [queryParamKey]: arabicOrTurkishQuery },
      },
      sid
    );

    const content =
      ((callRes.data?.result as { content?: Array<{ type: string; text?: string }> })?.content) ||
      [];
    const rawText = content
      .filter((c) => c.type === "text" && c.text)
      .map((c) => c.text || "")
      .join("\n")
      .trim();

    if (!rawText) return [];

    const blocks = rawText
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter((b) => b.length > 20)
      .slice(0, 3);

    return blocks.map((b, idx) => ({
      title: `el-Mektebetü'ş-Şâmile Kaydı #${idx + 1}`,
      excerpt: b.slice(0, 420),
    }));
  } catch {
    return [];
  }
}