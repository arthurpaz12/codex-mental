/**
 * Proxy de leitura da YouTube Data API v3 para as dashboards.
 *
 * A chave fica só na variável de ambiente YOUTUBE_API_KEY da Vercel
 * (Settings → Environment Variables), nunca no código da página.
 *
 * Uso: /api/yt?endpoint=videos&part=statistics&id=ID1,ID2
 * Só aceita os endpoints de leitura que as dashboards usam.
 */

export const config = { runtime: "edge" };

const ENDPOINTS = new Set(["channels", "playlistItems", "videos"]);
const PARAMS = new Set(["part", "id", "forHandle", "playlistId", "maxResults", "pageToken"]);
const REFERER = "https://codex-mental.vercel.app/";

const json = (status, body, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache } });

export default async function handler(req) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return json(503, { error: "YOUTUBE_API_KEY não configurada na Vercel" });

  const url = new URL(req.url);
  const endpoint = url.searchParams.get("endpoint");
  if (!ENDPOINTS.has(endpoint)) return json(400, { error: "endpoint não permitido" });

  const params = new URLSearchParams();
  for (const [k, v] of url.searchParams) if (PARAMS.has(k)) params.set(k, v.slice(0, 2000));
  params.set("key", key);

  const r = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${params}`, { headers: { Referer: REFERER } });
  const body = await r.text();
  return new Response(body, {
    status: r.status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": r.ok ? "public, s-maxage=300" : "no-store" },
  });
}
