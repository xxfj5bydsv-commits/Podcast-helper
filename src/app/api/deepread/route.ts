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
      max_tokens: 8192,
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

    if (text && typeof text === "string" && text.trim()) {
      transcript = text.trim();
    }

    if (!transcript || transcript.length < 50) {
      return Response.json(
        { error: "请提供视频链接或粘贴至少50字的文本内容" },
        { status: 400 }
      );
    }

    const contentToRead = transcript.slice(0, 30000);

    const prompt = `你是一位顶尖 VC 科技投资人的研究助理。请对以下视频/播客内容进行**精读分析**，以中文输出。

格式要求 — 严格返回以下 JSON（不要 markdown 代码块，纯 JSON）：

{
  "title": "内容主题概括（15字以内）",
  "sections": [
    {
      "heading": "章节标题（概括该段主题）",
      "content": "该章节的完整内容总结（保留关键细节、数据、引用，200-500字）"
    }
  ],
  "glossary": [
    {
      "term": "关键术语/人名/公司名/产品名",
      "explanation": "一句话解释其在内容中的角色、背景或意义"
    }
  ]
}

要求：
- sections 按内容逻辑分成 4-8 个章节，涵盖全部重要内容
- 每个 section 的 content 要详细，保留原文的关键数据、观点、引用
- glossary 提取所有关键术语、人名、公司名、产品名，每条简明解释
- 所有内容以中文输出（英文专有名词保留原名）

内容如下：
${contentToRead}`;

    const responseText = await chatWithDeepSeek(prompt);
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return Response.json(
        { error: "AI 精读解析失败，请重试" },
        { status: 500 }
      );
    }

    const result = JSON.parse(jsonMatch[0]);

    return Response.json({ ...result, rawTranscript: transcript });
  } catch (error) {
    console.error("Deepread error:", error);
    return Response.json(
      { error: "精读分析过程出错，请稍后重试" },
      { status: 500 }
    );
  }
}
