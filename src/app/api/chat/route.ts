import { NextRequest } from "next/server";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

async function chatWithDeepSeek(
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      max_tokens: 4096,
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`DeepSeek API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

async function searchWeb(query: string): Promise<string> {
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (!tavilyKey) return "";

  try {
    const tavilyRes = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: tavilyKey,
        query,
        search_depth: "advanced",
        max_results: 5,
      }),
    });

    if (!tavilyRes.ok) return "";

    const data = await tavilyRes.json();
    const results = (data.results || []).map(
      (r: any, i: number) => `[${i + 1}] ${r.title}\n${r.content || r.snippet}\n来源: ${r.url}`
    );
    return results.join("\n\n");
  } catch {
    return "";
  }
}

export async function POST(request: NextRequest) {
  try {
    const {
      messages,
      context,
      searchWeb: shouldSearch,
    }: {
      messages: ChatMessage[];
      context?: string;
      searchWeb?: boolean;
    } = await request.json();

    const deepseekKey = process.env.DEEPSEEK_API_KEY;

    if (!deepseekKey) {
      return Response.json(
        { error: "API 密钥未配置，请设置 DEEPSEEK_API_KEY 环境变量" },
        { status: 500 }
      );
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { error: "请提供对话消息" },
        { status: 400 }
      );
    }

    // Build system prompt
    let systemPrompt =
      "你是一位顶尖 VC 科技投资人的研究助理。你擅长深度分析科技内容，帮助投资人理解技术趋势、市场格局和投资机会。请以中文回复，保持专业、深入、有洞察力。";

    if (context && context.length > 50) {
      systemPrompt += `\n\n以下是用户正在研究的视频/播客内容，请基于这些内容回答后续问题：\n\n---\n${context.slice(0, 15000)}\n---\n\n在回答时，优先基于上述内容，但也可以结合你的知识进行补充。`;
    }

    // Web search if requested
    if (shouldSearch) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
      if (lastUserMsg) {
        const searchResults = await searchWeb(lastUserMsg.content);
        if (searchResults) {
          systemPrompt += `\n\n以下是与用户问题相关的互联网搜索结果，请结合这些最新信息回答：\n\n---\n${searchResults}\n---`;
        }
      }
    }

    const reply = await chatWithDeepSeek(messages, systemPrompt);

    return Response.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);
    return Response.json(
      { error: "对话出错，请稍后重试" },
      { status: 500 }
    );
  }
}
