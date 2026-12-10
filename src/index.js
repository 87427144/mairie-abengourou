import { onRequestGet as getActualites, onRequestPost as postActualites } from "../functions/api/actualites.js";
import { onRequestGet as getImage } from "../functions/api/actualites/image/[id].js";
import { onRequestGet as getAudio } from "../functions/api/actualites/audio/[id].js";
import { onRequestGet as getJT, onRequestPost as postJT, onRequestUpload as uploadJT, onRequestVideo as getJTVideo, onRequestDelete as deleteJT } from "../functions/api/jt.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

async function getVisitorStats(db) {
  const row = await db.prepare(
    "SELECT COUNT(*) AS total, SUM(CASE WHEN date(first_seen) = date('now') THEN 1 ELSE 0 END) AS today FROM visiteurs"
  ).first();

  return {
    total: Number(row?.total || 0),
    today: Number(row?.today || 0)
  };
}

async function handleVisitors(request, env) {
  if (!env.NEWS_DB) {
    return json({ error: "Base de données indisponible." }, 503);
  }

  try {
    if (request.method === "GET") {
      return json(await getVisitorStats(env.NEWS_DB));
    }

    if (request.method !== "POST") {
      return json({ error: "Méthode non autorisée." }, 405);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Requête invalide." }, 400);
    }

    const visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
    const validUuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!validUuidV4.test(visitorId)) {
      return json({ error: "Identifiant visiteur invalide." }, 400);
    }

    await env.NEWS_DB.prepare(
      "INSERT OR IGNORE INTO visiteurs (visitor_id, first_seen) VALUES (?, datetime('now'))"
    ).bind(visitorId).run();

    return json(await getVisitorStats(env.NEWS_DB));
  } catch (error) {
    console.error("Erreur du compteur de visiteurs.", error);
    return json({ error: "Le compteur est momentanément indisponible." }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/visiteurs" || path === "/api/visiteurs/") {
      return handleVisitors(request, env);
    }

    if (path === "/api/jt" || path === "/api/jt/") {
      if (request.method === "GET") return getJT({ request, env, params: {} });
      if (request.method === "POST") return postJT({ request, env, params: {} });
      return json({ error: "Méthode non autorisée." }, 405);
    }


    const jtDeleteMatch = path.match(/^\/api\/jt\/([^/]+)\/?$/);
    if (jtDeleteMatch && request.method === "DELETE") {
      return deleteJT({ request, env, params: { id: decodeURIComponent(jtDeleteMatch[1]) } });
    }

    if (path === "/api/jt/upload" && request.method === "PUT") {
      return uploadJT({ request, env, params: {} });
    }

    const jtVideoMatch = path.match(/^\/api\/jt\/video\/([^/]+)\/?$/);
    if (jtVideoMatch && (request.method === "GET" || request.method === "HEAD")) {
      return getJTVideo({ request, env, params: { id: decodeURIComponent(jtVideoMatch[1]) } });
    }

    if (path === "/api/actualites" || path === "/api/actualites/") {
      if (request.method === "GET") {
        return getActualites({ request, env, params: {} });
      }
      if (request.method === "POST") {
        return postActualites({ request, env, params: {} });
      }
      return json({ error: "Méthode non autorisée." }, 405);
    }

    const imageMatch = path.match(/^\/api\/actualites\/image\/([^/]+)\/?$/);
    if (imageMatch && request.method === "GET") {
      return getImage({ request, env, params: { id: decodeURIComponent(imageMatch[1]) } });
    }

    const audioMatch = path.match(/^\/api\/actualites\/audio\/([^/]+)\/?$/);
    if (audioMatch && request.method === "GET") {
      return getAudio({ request, env, params: { id: decodeURIComponent(audioMatch[1]) } });
    }

    return env.ASSETS.fetch(request);
  }
};
