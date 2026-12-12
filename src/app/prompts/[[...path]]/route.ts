import { taskPromptFor } from "@/lib/ai-task-prompt.mjs";

export const runtime = "nodejs";

// /prompts/<page path> returns the AI task brief behind that page's "复制提示词" button, so agents can also curl it.
export async function GET(_request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const prompt = taskPromptFor(path.join("/"));
  if (!prompt) return new Response("Not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(prompt, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
      "x-robots-tag": "noindex",
    },
  });
}
