(() => {
  const API = "/api/visiteurs";
  const KEY = "abengourou_visitor_id";

  function visitorId() {
    try {
      let id = localStorage.getItem(KEY);
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(KEY, id);
      }
      return id;
    } catch (error) {
      // Sans stockage local, la visite reste comptée pour cette session seulement.
      return crypto.randomUUID();
    }
  }

  function mountCounter() {
    const copyright = document.querySelector(".copyright");
    if (!copyright || document.querySelector("#publicVisitorCounter")) return;
    const counter = document.createElement("span");
    counter.id = "publicVisitorCounter";
    counter.className = "public-visitor-counter";
    counter.setAttribute("aria-live", "polite");
    counter.innerHTML = '<span class="visitor-dot" aria-hidden="true"></span><span>Visiteurs du site :</span> <strong>…</strong>';
    copyright.appendChild(counter);

    const style = document.createElement("style");
    style.textContent = `
      .public-visitor-counter{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;
        padding:7px 12px;border:1px solid rgba(255,255,255,.16);border-radius:999px;
        color:#dcebe4;font-size:.78rem;font-weight:700}
      .public-visitor-counter strong{color:#ffd28e;font-variant-numeric:tabular-nums}
      .public-visitor-counter .visitor-dot{width:7px;height:7px;border-radius:50%;background:#53c78a;
        box-shadow:0 0 0 3px rgba(83,199,138,.14)}
    `;
    document.head.appendChild(style);
  }

  async function updateCounter() {
    const id = visitorId();
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: id }),
        credentials: "same-origin"
      });
      if (!response.ok) throw new Error("API visiteurs indisponible");
      const stats = await response.json();
      const value = document.querySelector("#publicVisitorCounter strong");
      if (value) value.textContent = Number(stats.total || 0).toLocaleString("fr-FR");
    } catch (error) {
      const value = document.querySelector("#publicVisitorCounter strong");
      if (value) value.textContent = "indisponible";
      console.warn("Compteur de visiteurs momentanément indisponible.", error);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    mountCounter();
    updateCounter();
  });
})();
