import { NextRequest } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";

function fetchYouTubeTranscript(videoId: string): Promise<string> {
  return YoutubeTranscript.fetchTranscript(videoId).then((lines) =>
    lines.map((l) => l.text).join(" ")
  );
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const match = url.match(p);
    if (match) return match[1];
  }
  return null;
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
    const { url, text } = await request.json();
    const deepseekKey = process.env.DEEPSEEK_API_KEY;

    if (!deepseekKey) {
      return Response.json(
        { error: "API 密钥未配置，请设置 DEEPSEEK_API_KEY 环境变量" },
        { status: 500 }
      );
    }

    let transcript = "";

    // Try fetching transcript from URL
    if (url && typeof url === "string" && url.trim()) {
      const trimmedUrl = url.trim();
      const ytId = extractYouTubeId(trimmedUrl);

      if (ytId) {
        try {
          transcript = await fetchYouTubeTranscript(ytId);
        } catch {
          return Response.json({
            error: "无法获取该 YouTube 视频的字幕。请尝试手动粘贴文本。",
            needsManualInput: true,
          });
        }
      } else {
        // Try fetching the page content for other URLs
        try {
          const pageRes = await fetch(trimmedUrl, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            },
          });
          const html = await pageRes.text();
          const textContent = html
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 8000);

          if (textContent.length < 200) {
            return Response.json({
              error: "无法从该链接自动提取文本。请手动粘贴播客/视频的 transcript 或文字内容。",
              needsManualInput: true,
            });
          }
          transcript = textContent;
        } catch {
          return Response.json({
            error: "无法访问该链接。请手动粘贴文本内容。",
            needsManualInput: true,
          });
        }
      }
    }

    // Use manually provided text if available
    if (text && typeof text === "string" && text.trim()) {
      transcript = text.trim();
    }

    if (!transcript || transcript.length < 50) {
      return Response.json(
        { error: "请提供视频链接或粘贴至少50字的文本内容" },
        { status: 400 }
      );
    }

    const contentToSummarize = transcript.slice(0, 30000);

    const prompt = `你是一位顶尖 VC 科技投资人的研究助理。请深度分析以下视频/播客内容，以中文输出结构化总结。

格式要求 — 严格返回以下 JSON（不要 markdown 代码块，纯 JSON）：

{
  "tldr": "一句话总结（50字以内，点明最核心的观点或信息）",
  "takeaways": [
    {"point": "核心观点一句话", "quote": "支撑该观点的原文引用或具体细节"}
  ],
  "keyEntities": [{"name": "人物/公司/术语名", "note": "一句话说明其在内容中的角色或意义"}],
  "investorInsights": "从 VC 投资人视角的深度洞察：市场信号、竞争格局变化、可投资方向、技术成熟度判断等（2-4句话）",
  "actionItems": ["具体可执行的下一步研究建议"]
}

内容如下：
${contentToSummarize}`;

    const responseText = await chatWithDeepSeek(prompt);
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return Response.json(
        { error: "AI 总结解析失败，请重试" },
        { status: 500 }
      );
    }

    const result = JSON.parse(jsonMatch[0]);

    return Response.json({ ...result, rawTranscript: transcript });
  } catch (error) {
    console.error("Summarize error:", error);
    return Response.json(
      { error: "总结过程出错，请稍后重试" },
      { status: 500 }
    );
  }
}
