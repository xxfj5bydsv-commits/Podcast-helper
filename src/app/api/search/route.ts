import { NextRequest } from "next/server";

interface SearchResult {
  title: string;
  url: string;
  platform: string;
  duration?: string;
  score: number;
  snippet: string;
}

function detectPlatform(url: string): string {
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "YouTube";
  if (url.includes("bilibili.com")) return "Bilibili";
  if (url.includes("spotify.com")) return "Spotify";
  if (url.includes("apple.com/podcast") || url.includes("podcasts.apple.com"))
    return "Apple Podcasts";
  if (url.includes("xiaoyuzhoufm.com")) return "小宇宙";
  if (url.includes("ximalaya.com")) return "喜马拉雅";
  return "Web";
}

async function chatWithDeepSeek(prompt: string): Promise<string> {
  const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 4096,
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`DeepSeek API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

export async function POST(request: NextRequest) {
  try {
    const { keyword } = await request.json();

    if (!keyword || typeof keyword !== "string" || keyword.trim().length === 0) {
      return Response.json({ error: "请输入搜索关键词" }, { status: 400 });
    }

    const tavilyKey = process.env.TAVILY_API_KEY;
    const deepseekKey = process.env.DEEPSEEK_API_KEY;

    if (!tavilyKey || !deepseekKey) {
      return Response.json(
        { error: "API 密钥未配置，请设置 TAVILY_API_KEY 和 DEEPSEEK_API_KEY 环境变量" },
        { status: 500 }
      );
    }

    // Step 1: Search via Tavily
    const searchQuery = `site:youtube.com OR site:bilibili.com OR site:spotify.com OR site:podcasts.apple.com OR site:xiaoyuzhoufm.com ${keyword.trim()}`;

    const tavilyRes = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: searchQuery,
        search_depth: "advanced",
        max_results: 15,
        include_domains: [
          "youtube.com",
          "bilibili.com",
          "spotify.com",
          "podcasts.apple.com",
          "xiaoyuzhoufm.com",
          "ximalaya.com",
        ],
      }),
    });

    if (!tavilyRes.ok) {
      return Response.json(
        { error: "搜索服务暂时不可用，请稍后重试" },
        { status: 502 }
      );
    }

    const tavilyData = await tavilyRes.json();
    const rawResults = (tavilyData.results || []).map((r: any) => ({
      title: r.title || "Untitled",
      url: r.url || "",
      platform: detectPlatform(r.url || ""),
      snippet: r.content || r.snippet || "",
      score: r.score || 0,
    }));

    if (rawResults.length === 0) {
      return Response.json({ results: [] });
    }

    // Step 2: DeepSeek ranks and filters results
    const prompt = `You are a VC tech investor's research assistant. Review these search results for "${keyword.trim()}" and:

1. Filter out low-quality, spammy, or irrelevant results
2. Rank the remaining by relevance and depth for a tech investor
3. Give each a score from 1-10
4. Write a one-line Chinese summary for each

Return ONLY a JSON array (no markdown, no code blocks):
[{"title": "original title", "url": "original url", "platform": "original platform", "score": 8, "snippet": "Chinese one-line summary"}]

Search results:
${JSON.stringify(rawResults, null, 2)}`;

    const text = await chatWithDeepSeek(prompt);
    const jsonMatch = text.match(/\[[\s\S]*\]/);

    if (!jsonMatch) {
      return Response.json({ results: rawResults.slice(0, 10) });
    }

    const filtered: SearchResult[] = JSON.parse(jsonMatch[0]);

    return Response.json({ results: filtered });
  } catch (error) {
    console.error("Search error:", error);
    return Response.json(
      { error: "搜索过程出错，请稍后重试" },
      { status: 500 }
    );
  }
}
