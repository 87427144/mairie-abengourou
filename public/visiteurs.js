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


  function mountQuickScroll() {
    if (document.querySelector("#quickScrollControls")) return;
    const controls = document.createElement("div");
    controls.id = "quickScrollControls";
    controls.setAttribute("aria-label", "Navigation rapide dans la page");
    controls.innerHTML = '<button type="button" class="quick-scroll-btn" data-scroll="top" aria-label="Remonter en haut de page" title="Remonter en haut">↑</button><button type="button" class="quick-scroll-btn" data-scroll="bottom" aria-label="Descendre en bas de page" title="Descendre en bas">↓</button>';
    const style = document.createElement("style");
    style.textContent = `
      #quickScrollControls{position:fixed;right:22px;bottom:112px;z-index:90;display:flex;flex-direction:column;gap:10px}
      #quickScrollControls .quick-scroll-btn{width:48px;height:48px;border:1px solid rgba(255,255,255,.28);border-radius:50%;display:grid;place-items:center;
        background:#0d6b45;color:#fff;font-size:27px;font-weight:800;line-height:1;cursor:pointer;
        box-shadow:0 5px 18px rgba(0,0,0,.24);transition:transform .2s,background .2s}
      #quickScrollControls .quick-scroll-btn:hover{background:#e87918;transform:scale(1.08)}
      #quickScrollControls .quick-scroll-btn:focus-visible{outline:3px solid #e87918;outline-offset:3px}
      @media(max-width:600px){#quickScrollControls{right:14px;bottom:104px;gap:8px}#quickScrollControls .quick-scroll-btn{width:44px;height:44px;font-size:24px}}
      @media(prefers-reduced-motion:reduce){#quickScrollControls .quick-scroll-btn{transition:none}}
    `;
    document.head.appendChild(style);
    document.body.appendChild(controls);
    controls.addEventListener("click", event => {
      const button = event.target.closest("button[data-scroll]");
      if (!button) return;
      const destination = button.dataset.scroll === "top"
        ? 0
        : Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      window.scrollTo({ top: destination, behavior: "smooth" });
    });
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
    mountQuickScroll();
    updateCounter();
  });
})();
