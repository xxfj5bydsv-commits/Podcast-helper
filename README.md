# VC Tech 播客/视频 智能助手

为科技投资人打造的播客和视频内容 AI 分析工具。输入链接即可自动抓取字幕，生成深度结构化总结；支持关键词搜索高质量内容；还可基于内容进行多轮追问交流。

## 功能概览

### 内容总结
粘贴 YouTube / Bilibili / 播客链接，自动抓取字幕或 transcript，AI 生成：
- **TL;DR** — 一句话总结
- **核心要点** — 3-5 个观点，带原文引用
- **关键人物/公司/术语** — 提取并解释
- **投资人视角洞察** — VC 视角的市场信号与投资机会分析
- **行动建议** — 值得进一步研究的方向

### 精读分析
全文按逻辑分段为 4-8 个章节，每章包含详细内容总结，同时提取关键术语/人物/公司词汇表并附带解释。适合需要深入理解全部内容的场景。

### 追问交流
基于已加载的内容，与 AI 进行多轮深度对话。支持**联网搜索**开关——开启后自动搜索互联网最新信息补充回答。内容上下文在 Tab 间自动共享。

### 搜索发现
输入关键词（如 "AI agents"、"VC 出海"），搜索 YouTube、Bilibili、播客平台的高质量内容，AI 智能排序并打分。

## 技术栈

- **框架**: Next.js 16 (App Router) + TypeScript
- **样式**: Tailwind CSS v4，暗色简约风格
- **AI**: DeepSeek API（总结、精读、对话）
- **搜索**: Tavily Search API
- **字幕获取**: youtube-transcript（YouTube）、网页抓取（其他平台）、手动粘贴兜底

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/your-username/vc-summarizer.git
cd vc-summarizer
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置 API Keys

```bash
cp .env.example .env.local
```

编辑 `.env.local`，填入你的 API 密钥：

| 环境变量 | 用途 | 获取地址 |
|---------|------|---------|
| `DEEPSEEK_API_KEY` | AI 总结/精读/对话 | [platform.deepseek.com](https://platform.deepseek.com/api_keys) |
| `TAVILY_API_KEY` | 内容搜索 & 联网问答 | [app.tavily.com](https://app.tavily.com/home) |

> DeepSeek 费用极低（约 ¥1/百万 token），Tavily 提供免费额度（1000 次/月）。

### 4. 启动

```bash
npm run dev
```

浏览器打开 `http://localhost:3000` 即可使用。

### 5. （可选）构建生产版本

```bash
npm run build
npm start
```

## 项目结构

```
src/
├── app/
│   ├── api/
│   │   ├── summarize/route.ts   # 内容总结 API
│   │   ├── deepread/route.ts    # 精读分析 API
│   │   ├── chat/route.ts        # 追问对话 API
│   │   └── search/route.ts      # 关键词搜索 API
│   ├── globals.css              # Tailwind 主题 & 全局样式
│   ├── layout.tsx               # 根布局
│   └── page.tsx                 # 主页面（4 Tab）
├── .env.example                 # 环境变量模板
└── package.json
```

## 注意事项

- **路径限制**：Next.js 16 的 Turbopack 对含非 ASCII 字符（如中文）的文件路径存在兼容性问题。请将项目放在纯英文路径下运行。
- **YouTube 字幕**：部分视频可能未开启字幕，此时工具会自动提示手动粘贴文本。
- **API 费用**：DeepSeek 按 token 计费，每次总结约消耗 3000-8000 token，成本极低。

## License

MIT
