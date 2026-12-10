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

async function getStats(db) {
  const row = await db.prepare(
    "SELECT COUNT(*) AS total, SUM(CASE WHEN first_seen >= date('now') THEN 1 ELSE 0 END) AS today FROM visiteurs"
  ).first();
  return { total: Number(row?.total || 0), today: Number(row?.today || 0) };
}

export async function onRequestGet({ env }) {
  if (!env.NEWS_DB) return json({ error: "Base de données indisponible." }, 503);
  try {
    return json(await getStats(env.NEWS_DB));
  } catch (error) {
    console.error("Erreur de lecture des statistiques visiteurs.", error);
    return json({ error: "Impossible de lire les statistiques." }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.NEWS_DB) return json({ error: "Base de données indisponible." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Requête invalide." }, 400); }
  const visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
    return json({ error: "Identifiant visiteur invalide." }, 400);
  }
  try {
    await env.NEWS_DB.prepare(
      "INSERT OR IGNORE INTO visiteurs (visitor_id, first_seen) VALUES (?, datetime('now'))"
    ).bind(visitorId).run();
    return json(await getStats(env.NEWS_DB));
  } catch (error) {
    console.error("Erreur d’enregistrement d’un visiteur.", error);
    return json({ error: "Impossible d’enregistrer la visite." }, 500);
  }
}
