import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VC Tech 播客/视频 智能助手",
  description: "发现高质量播客和视频，AI 驱动的深度内容总结，为科技投资人打造",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
