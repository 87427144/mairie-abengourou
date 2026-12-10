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
      #quickScrollControls{position:fixed;right:22px;bottom:158px;z-index:90;display:flex;flex-direction:column;gap:10px}
      #quickScrollControls .quick-scroll-btn{width:48px;height:48px;border:1px solid rgba(255,255,255,.28);border-radius:50%;display:grid;place-items:center;
        background:#0d6b45;color:#fff;font-size:27px;font-weight:800;line-height:1;cursor:pointer;
        box-shadow:0 5px 18px rgba(0,0,0,.24);transition:transform .2s,background .2s}
      #quickScrollControls .quick-scroll-btn:hover{background:#e87918;transform:scale(1.08)}
      #quickScrollControls .quick-scroll-btn:focus-visible{outline:3px solid #e87918;outline-offset:3px}
      @media(max-width:600px){#quickScrollControls{right:14px;bottom:146px;gap:8px}#quickScrollControls .quick-scroll-btn{width:44px;height:44px;font-size:24px}}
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

  function mountResponsivePolish() {
    if (document.querySelector("#siteResponsivePolish")) return;
    const style = document.createElement("style");
    style.id = "siteResponsivePolish";
    style.textContent = `
      html{scroll-padding-top:92px;-webkit-text-size-adjust:100%}
      body{overflow-x:hidden}
      img,video,iframe{max-width:100%;height:auto}
      .container{width:min(92%,1180px);margin-inline:auto}
      /* Logo institutionnel : dimensions fixes et image proportionnelle */
      header .brand{display:flex;align-items:center;gap:12px;min-width:0;flex-shrink:0}
      header .brand .logo{width:58px;height:58px;min-width:58px;min-height:58px;flex:0 0 58px;aspect-ratio:1/1;display:block;overflow:hidden;border-radius:50%;padding:0}
      header .brand .logo img{display:block;width:100%;height:100%;max-width:none;max-height:none;object-fit:contain;object-position:center;border-radius:50%}
      header .brand>span:last-child{min-width:0;line-height:1.2}
      header .brand strong{white-space:nowrap}
      .grid,.split,.footer-grid,.stats,.gallery,.form-grid{min-width:0}
      .card,.form,.stat,.hero-card{min-width:0}
      p,li,h1,h2,h3,a,button{overflow-wrap:anywhere}
      input,select,textarea{max-width:100%;font-size:16px}
      button,.btn{min-height:44px;touch-action:manipulation}
      .card{transition:transform .22s ease,box-shadow .22s ease}
      .card:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(9,48,35,.11)}
      .navlinks a:focus-visible,.btn:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #e87918;outline-offset:3px}
      table{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
      @media(max-width:1050px){
        .nav{min-height:72px}
        .navlinks{top:72px;max-height:calc(100vh - 72px);overflow-y:auto;padding:14px 4%;box-shadow:0 14px 24px rgba(9,48,35,.10)}
        .navlinks a{padding:13px 14px}
        .grid-4,.grid-3{grid-template-columns:repeat(2,minmax(0,1fr))}
        .footer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      }
      @media(max-width:760px){
        header .brand{gap:9px}
        header .brand .logo{width:48px;height:48px;min-width:48px;min-height:48px;flex-basis:48px}
        .container{width:min(92%,680px)}
        .nav{gap:10px}
        .brand{gap:9px;min-width:0}
        .brand strong{font-size:.88rem}
        .brand small{font-size:.58rem}
        .hero{min-height:62vh;background-position:center}
        .hero .container{padding:62px 0}
        .hero h1{font-size:clamp(2.05rem,9vw,3.7rem);line-height:1.06}
        .hero p{font-size:1rem}
        .page-hero{padding:56px 0}
        .page-hero h1{font-size:clamp(2rem,8vw,3.35rem);line-height:1.08}
        .section{padding:54px 0}
        .section-head{display:block;margin-bottom:24px}
        .section-head>*+*{margin-top:12px}
        .grid-2,.grid-3,.grid-4,.split,.form-grid{grid-template-columns:minmax(0,1fr)}
        .split{gap:24px}
        .split img{max-height:390px}
        .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
        .gallery{grid-template-columns:repeat(2,minmax(0,1fr))}
        .field.full{grid-column:auto}
        .form{padding:20px;border-radius:18px}
        .card-body{padding:19px}
        .footer-grid{grid-template-columns:minmax(0,1fr);gap:24px}
        .copyright{justify-content:center;text-align:center}
        .actions{gap:10px}
        .actions .btn{flex:1 1 180px}
        .map{min-height:290px}
      }
      @media(max-width:420px){
        header .brand .logo{width:44px;height:44px;min-width:44px;min-height:44px;flex-basis:44px}
        header .brand{gap:8px}
        .container{width:calc(100% - 28px)}
        .brand strong{font-size:.78rem}
        .brand small{font-size:.52rem}
        .hero .container{padding:50px 0}
        .hero h1{font-size:2.12rem}
        .section{padding:46px 0}
        .stats{gap:9px}
        .stat{padding:15px 10px}
        .stat strong{font-size:1.55rem}
        .gallery{gap:8px}
        .card-body{padding:16px}
        .actions .btn{width:100%;flex-basis:100%}
        .lightbox{padding:12px}
      }
      @media(prefers-reduced-motion:reduce){
        *,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
      }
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
    mountQuickScroll();
    mountResponsivePolish();
    updateCounter();
  });
})();
