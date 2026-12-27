// כל התוכן באתר מגיע מ־data.json, שמתעדכן אוטומטית (מחירים: GitHub Actions; תוכן: סוכן Claude מתוזמן).
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NEW_TAB = '<span class="sr-only"> (נפתח בחלון חדש)</span>';
const heDate = (d, style = "long") => new Intl.DateTimeFormat("he-IL", { dateStyle: style, timeZone: "Asia/Jerusalem" }).format(new Date(d));
const shekel = v => new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 1 }).format(v);

const formatLabels = { digital: "דיגיטלי", print: "מודפס", audio: "קולי" };
const formatOrder = ["digital", "print", "audio"];

/* ---------- accessibility tools ---------- */
function connectA11y() {
  const saved = JSON.parse(localStorage.getItem("a11y") || "{}");
  $$("[data-a11y]").forEach(btn => {
    const key = btn.dataset.a11y;
    const apply = on => {
      document.documentElement.classList.toggle(`a11y-${key}`, on);
      btn.setAttribute("aria-pressed", on);
    };
    apply(!!saved[key]);
    btn.addEventListener("click", () => {
      saved[key] = btn.getAttribute("aria-pressed") !== "true";
      apply(saved[key]);
      localStorage.setItem("a11y", JSON.stringify(saved));
    });
  });
}

function connectNav() {
  const toggle = $(".nav-toggle"), nav = $("#main-nav");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", open);
    nav.classList.toggle("open", open);
  });
  $$("a", nav).forEach(a => a.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
  }));
  const header = $("#site-header");
  addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 30), { passive: true });
}

/* ---------- series (הסא״לית) ---------- */
// מתי הסדרה עולה: לפני התאריך "עולה ב־31.12", אחריו "מ־31.12", וכשיש פרקים "עכשיו"
function seriesWhen(series) {
  const live = series.status === "live" || (series.episodes || []).some(e => e.url);
  if (live) return { live, when: "עכשיו", short: "עכשיו", days: 0 };
  if (!series.launchDate) return { live, when: "בקרוב", short: "בקרוב", days: 0 };
  const [y, m, day] = series.launchDate.split("-").map(Number);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
  const days = Math.round((Date.UTC(y, m - 1, day) - Date.parse(today)) / 864e5), short = `${day}.${m}`;
  return { live, when: days > 0 ? `עולה ב־${short}` : `מ־${short}`, short, days: Math.max(0, days) };
}

// שיר הנושא: הנגן של יוטיוב נטען רק אחרי לחיצה
function renderThemeSong(song) {
  if (!song?.youtubeId && !song?.spotifyUrl) return;
  const box = $("#theme-song"), yt = song.youtubeId;
  box.innerHTML = `
    ${yt ? `<div class="song-video"><button type="button" class="song-play" aria-label="ניגון השיר ${esc(song.title)} של ${esc(song.artist)}">
      <img src="https://i.ytimg.com/vi/${esc(yt)}/maxresdefault.jpg" alt="" loading="lazy" width="1280" height="720"><span class="song-play-icon" aria-hidden="true">▶</span></button></div>` : ""}
    <div class="song-info">
      <p class="eyebrow">שיר הנושא של הסדרה</p>
      <h3 id="song-title">${esc(song.title)}</h3>
      <p class="song-artist">${esc(song.artist)}</p>
      <div class="song-links">
        ${song.spotifyUrl ? `<a class="btn btn-gold" href="${esc(song.spotifyUrl)}" target="_blank" rel="noopener">להאזנה בספוטיפיי${NEW_TAB}</a>` : ""}
        ${yt ? `<a class="btn btn-glass" href="https://www.youtube.com/watch?v=${esc(yt)}" target="_blank" rel="noopener">לצפייה ביוטיוב${NEW_TAB}</a>` : ""}
      </div>
    </div>`;
  $(".song-play", box)?.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?autoplay=1&rel=0`;
    frame.title = `${song.title} – ${song.artist}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    $(".song-video", box).replaceChildren(frame);
    frame.focus();
  });
  box.hidden = false;
}

function firstEpisode(series) {
  const eps = (series.episodes || []).filter(e => e.url);
  return (eps.find(e => Number(e.number) === 1) || eps[0])?.url || "";
}

function renderSeries(series) {
  if (!series) { $("#series").hidden = true; return; }
  const { when, short, live } = seriesWhen(series);
  $$("[data-series-when]").forEach(el => el.textContent = when);
  if (series.platformLogo) $$(".v1-logo, .phone-v1").forEach(img => img.src = series.platformLogo);
  // הלוגו של הסדרה: ברגע שיש קישור לפרק הראשון, לחיצה עליו פותחת אותו ב־V1
  const first = firstEpisode(series), logo = series.logo ? `<img class="series-logo" src="${esc(series.logo)}" alt="${esc(series.title)}" width="900" height="221">` : esc(series.title);
  $("#series-title").innerHTML = first ? `<a class="series-logo-link" href="${esc(first)}" target="_blank" rel="noopener">${logo}<span class="sr-only"> – לצפייה בפרק הראשון ב־${esc(series.platform)}</span>${NEW_TAB}</a>` : logo;
  $("#series-title").classList.toggle("has-logo", !!series.logo);
  $(".phone-title").innerHTML = logo;
  $("#series-desc").textContent = series.description;
  $("#series-eyebrow").textContent = `סדרה חדשה · ${when} ב־${series.platform}`;
  $("#series-badge-sub").textContent = when;
  $("#hero-series-link").textContent = `${series.title} · ${when} ב־${series.platform}`;
  $("#series").classList.toggle("is-live", live);

  const actions = [];
  if (first) actions.push(`<a class="btn btn-gold" href="${esc(first)}" target="_blank" rel="noopener">לצפייה בפרק הראשון${NEW_TAB} ▶</a>`);
  if (live && series.url) actions.push(`<a class="btn btn-gold" href="${esc(series.url)}" target="_blank" rel="noopener">לצפייה בכל הפרקים ב־${esc(series.platform)}${NEW_TAB} ↗</a>`);
  if (series.trailerUrl) actions.push(`<a class="btn btn-glass" href="${esc(series.trailerUrl)}" target="_blank" rel="noopener">לצפייה בטריילר${NEW_TAB} ↗</a>`);
  $("#series-actions").innerHTML = actions.join("");
  renderThemeSong(series.themeSong);

  const eps = (series.episodes || []).filter(e => e.url);
  const list = $("#episodes");
  if (eps.length) {
    list.innerHTML = eps.map((e, i) => `
      <li><a class="episode" href="${esc(e.url)}" target="_blank" rel="noopener">
        ${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy">` : `<span class="ep-num" aria-hidden="true">${e.number ?? i + 1}</span>`}
        <span class="ep-text"><small>פרק ${e.number ?? i + 1}${e.publishedAt ? ` · ${heDate(e.publishedAt, "medium")}` : ""}</small><strong>${esc(e.title || `פרק ${i + 1}`)}</strong></span>
        <span class="ep-play" aria-hidden="true">▶</span>${NEW_TAB}
      </a></li>`).join("");
  } else {
    // עדיין אין פרקים: פרקים נעולים להמחשה בתוך הטלפון
    list.setAttribute("aria-label", "הפרקים יופיעו כאן כשהסדרה תעלה");
    list.innerHTML = [1, 2, 3, 4].map(n => `
      <li><span class="episode locked"><span class="ep-num" aria-hidden="true">${n}</span>
        <span class="ep-text"><small>פרק ${n}</small><strong>${short}</strong></span><span class="ep-play" aria-hidden="true">🔒</span></span></li>`).join("");
  }
}

/* ---------- cover carousel (כל הכריכות, מתעדכן לבד לפי data.json) ---------- */
function renderCarousel(books) {
  const stage = $("#cc-stage"), dots = $("#cc-dots"), caption = $("#cc-caption"), root = $(".cover-carousel");
  const n = books.length;
  let active = 0, timer = null;
  stage.innerHTML = books.map((b, i) => `
    <a class="cc-cover" href="#book-${esc(b.id)}" data-i="${i}" tabindex="-1">
      <img src="${esc(b.cover)}" alt="עטיפת הספר ${esc(b.title)}" width="300" height="450">
    </a>`).join("");
  dots.innerHTML = books.map((b, i) => `<button type="button" class="cc-dot" data-i="${i}" aria-label="${esc(b.title)}"></button>`).join("");
  const covers = $$(".cc-cover", stage), dotBtns = $$(".cc-dot", dots);
  const show = i => {
    active = (i + n) % n;
    covers.forEach((c, k) => {
      let o = k - active;
      if (o > n / 2) o -= n;
      if (o < -n / 2) o += n;
      const abs = Math.abs(o);
      // RTL: הספר הבא מופיע משמאל
      c.style.transform = `translateX(${-o * 42}%) scale(${1 - abs * .16}) rotateY(${o * 14}deg)`;
      c.style.zIndex = 10 - abs;
      c.style.opacity = abs > 2 ? 0 : 1 - abs * .25;
      c.style.pointerEvents = abs > 2 ? "none" : "";
      c.tabIndex = o === 0 ? 0 : -1;
      c.setAttribute("aria-hidden", o !== 0);
      c.classList.toggle("is-active", o === 0);
    });
    dotBtns.forEach((d, k) => d.setAttribute("aria-current", k === active));
    caption.textContent = books[active].title;
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const play = () => {
    stop();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-motion");
    if (!reduced) timer = setInterval(() => show(active + 1), 4500);
  };
  $("#cc-next").addEventListener("click", () => { show(active + 1); stop(); });
  $("#cc-prev").addEventListener("click", () => { show(active - 1); stop(); });
  dotBtns.forEach(d => d.addEventListener("click", () => { show(+d.dataset.i); stop(); }));
  covers.forEach(c => c.addEventListener("click", e => {
    const i = +c.dataset.i;
    if (i !== active) { e.preventDefault(); show(i); stop(); }
  }));
  root.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { show(active + 1); stop(); }
    if (e.key === "ArrowRight") { show(active - 1); stop(); }
  });
  let startX = null;
  stage.addEventListener("pointerdown", e => { startX = e.clientX; });
  stage.addEventListener("pointerup", e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 40) { show(active + (dx < 0 ? 1 : -1)); stop(); }
  });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("focusin", stop);
  show(0); play();
}

/* ---------- books ---------- */
function offersFor(book, format, direct) {
  const rows = (book.prices[format] || []).filter(o => o.price != null).map(o => ({ ...o }));
  if (format === "print" && direct) rows.unshift({ store: "ישירות מהסופרת", price: direct.price, compare: direct.price + direct.shipping, note: `+ ${direct.shipping} ₪ משלוח`, direct: true });
  const best = Math.min(...rows.map(o => o.compare ?? o.price));
  return rows.map(o => ({ ...o, best: (o.compare ?? o.price) === best }));
}

function renderBook(book, index, direct) {
  const formats = formatOrder.filter(f => (f === "print" && direct) || book.prices[f]?.some(p => p.price != null));
  const tabs = formats.map((f, i) => `<button role="tab" type="button" id="tab-${book.id}-${f}" aria-controls="panel-${book.id}-${f}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-format="${f}">${formatLabels[f]}</button>`).join("");
  const panels = formats.map((f, i) => `
    <div role="tabpanel" id="panel-${book.id}-${f}" aria-labelledby="tab-${book.id}-${f}" ${i ? "hidden" : ""}>
      <ul class="offers">${offersFor(book, f, direct).map(o => `
        <li><a class="offer${o.best ? " best" : ""}${o.direct ? " direct" : ""}" href="${o.direct ? "#direct-shop" : esc(o.url)}" ${o.direct ? `data-direct-order data-book-id="${esc(book.id)}"` : 'target="_blank" rel="noopener"'}>
          <span class="offer-store">${esc(o.store)}${o.note ? `<small>${esc(o.note)}</small>` : ""}</span>
          <span class="offer-price">${shekel(o.price)}</span>
          <span class="offer-cta">${o.best ? '<span class="best-badge">★ הכי משתלם</span>' : ""}${o.direct ? "להזמנה" : `לרכישה${NEW_TAB} ↗`}</span>
        </a></li>`).join("")}
      </ul>
    </div>`).join("");
  const extras = (book.extras || []).map(x => `<a class="text-link" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}${NEW_TAB}</a>`).join("");
  return `
    <article class="book" id="book-${esc(book.id)}" aria-labelledby="title-${esc(book.id)}">
      <div class="book-cover"><img src="${esc(book.cover)}" alt="עטיפת הספר ${esc(book.title)}" loading="lazy" width="300" height="450"><span class="book-num" aria-hidden="true">0${index + 1}</span></div>
      <div class="book-body">
        <p class="book-kicker">${esc(book.kicker)}</p>
        <h3 id="title-${esc(book.id)}">${esc(book.title)}</h3>
        <p class="book-desc">${esc(book.description)}</p>
        <ul class="tags" aria-label="תגיות">${book.tags.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        <div class="tabs" role="tablist" aria-label="פורמט של ${esc(book.title)}">${tabs}</div>
        ${panels}
        ${extras ? `<div class="book-extras">${extras}</div>` : ""}
      </div>
    </article>`;
}

function connectTabs() {
  $$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    const select = tab => tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", e => {
        // RTL: חץ שמאלה = הבא
        const step = { ArrowLeft: 1, ArrowRight: -1, Home: -i, End: tabs.length - 1 - i }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
  });
}

/* ---------- projects + news ---------- */
function renderProjects(projects) {
  if (!projects?.length) { $("#projects").hidden = true; return; }
  $("#projects-list").innerHTML = projects.map(p => `
    <article class="project">
      ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : `<div class="project-art" aria-hidden="true">✦</div>`}
      <div><p class="book-kicker">${esc(p.kind)}</p><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>
      ${p.url ? `<a class="btn btn-glass" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.cta || "לפרטים")}${NEW_TAB} ↗</a>` : ""}</div>
    </article>`).join("");
}

function renderSocial(links) {
  const items = [
    ["whatsapp", "קבוצת הוואטסאפ", "◉"], ["instagram", "אינסטגרם", "◎"],
    ["tiktok", "טיקטוק", "♪"], ["facebook", "פייסבוק", "f"], ["linktree", "כל הקישורים", "✦"]
  ].filter(([k]) => links[k]);
  $("#social-links").innerHTML = items.map(([k, label, icon]) => `<li><a href="${esc(links[k])}" target="_blank" rel="noopener"><span aria-hidden="true">${icon}</span>${label}${NEW_TAB}</a></li>`).join("");
}

/* ---------- direct shop (לוגיקת ההזמנה מהאתר הקודם) ---------- */
function directItems(books, d) {
  return [...books.map(b => ({ ...b, price: d.price, kind: "book" })), ...(d.launchPackages || []).map(p => ({ ...p, kind: "package" }))];
}

function renderShop(items) {
  $("#direct-shop-books").innerHTML = items.map(it => `
    <button class="shop-item${it.kind === "package" ? " package" : ""}" type="button" data-direct-shop-item="${esc(it.id)}">
      <img src="${esc(it.cover)}" alt="" loading="lazy">
      <span>${it.kind === "package" ? "<em>מהדורה מצומצמת</em>" : ""}<strong>${esc(it.title)}</strong><small>${it.price} ₪</small></span>
      <span class="sr-only">, להזמנה ישירה</span>
    </button>`).join("");
}

function orderNumber() {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const v = new Uint32Array(1); crypto.getRandomValues(v);
  return `MG-${date}-${v[0].toString(36).slice(0, 5).toUpperCase().padStart(5, "0")}`;
}

function connectOrders(d, books, items) {
  const dialog = $("#direct-order-dialog"), form = $("#direct-order-form"), payment = $("#order-payment");
  const status = $("#order-form-status"), submit = $(".order-submit", form);
  const byId = new Map(items.map(i => [i.id, i]));
  let opener = null;

  $("#order-book-options").innerHTML = items.map(it => `
    <label class="order-option"><input type="checkbox" name="orderedItems" value="${esc(it.id)}">
      <img src="${esc(it.cover)}" alt="" loading="lazy"><span><strong>${esc(it.title)}</strong><small>${it.price} ₪${it.kind === "package" ? " · מארז מצומצם" : ""}</small></span></label>`).join("");

  const selected = () => $$('input[name="orderedItems"]:checked', form).map(i => byId.get(i.value)).filter(Boolean);
  const update = () => {
    const s = selected(), sum = s.reduce((a, i) => a + i.price, 0), ship = s.length ? d.shipping : 0;
    $("#order-selection-text").textContent = s.length ? s.map(i => i.title).join(" · ") : "יש לבחור לפחות ספר אחד";
    $("#order-price-breakdown").textContent = s.length ? `מוצרים: ${sum} ₪ · משלוח: ${ship} ₪` : "";
    $("#order-total").textContent = s.length ? `סה״כ: ${sum + ship} ₪` : "";
  };
  const open = (ids, from) => {
    opener = from;
    form.reset();
    $$('input[name="orderedItems"]', form).forEach(i => i.checked = ids.includes(i.value));
    status.textContent = ""; submit.disabled = false; submit.textContent = "אישור ההזמנה וקבלת מספר הזמנה";
    form.hidden = false; payment.hidden = true;
    update(); dialog.showModal();
  };

  $$("[data-direct-order]").forEach(t => t.addEventListener("click", e => { e.preventDefault(); open([t.dataset.bookId], t); }));
  $$("[data-direct-shop-item]").forEach(t => t.addEventListener("click", () => open([t.dataset.directShopItem], t)));
  $("[data-open-direct-shop]").addEventListener("click", e => open(books.map(b => b.id), e.currentTarget));
  $("#order-book-options").addEventListener("change", update);
  $("[data-close-order]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => opener?.focus());

  $("#order-bit").href = d.bitUrl; $("#order-bit-qr").src = d.bitQr;
  $("#order-paybox").href = d.payboxUrl; $("#order-paybox-qr").src = d.payboxQr;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (form.elements.website.value) return;
    const s = selected();
    if (!s.length) { status.textContent = "יש לבחור לפחות ספר אחד."; $('input[name="orderedItems"]', form)?.focus(); return; }
    const missing = ["fullName", "address", "phone"].map(n => form.elements[n]).find(f => !f.value.trim());
    if (missing) { status.textContent = "נא למלא את כל השדות: שם, כתובת וטלפון."; missing.focus(); return; }
    const f = new FormData(form), sum = s.reduce((a, i) => a + i.price, 0), total = sum + d.shipping, num = orderNumber();
    const titles = s.map(i => `${i.title} (${i.price} ₪)`).join(", ");
    submit.disabled = true; submit.textContent = "שולחת את ההזמנה…"; status.textContent = "";
    try {
      const r = await fetch(`https://formsubmit.co/ajax/${d.orderEmail}`, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: `הזמנה חדשה מהאתר — ${num}`, _template: "table", _captcha: "false", _url: "https://mayalo22.github.io/#direct-shop",
          "מספר הזמנה": num, "מוצרים": titles, "כמות מוצרים": s.length, "מחיר מוצרים": `${sum} ₪`,
          "משלוח": `${d.shipping} ₪`, "סה״כ לתשלום": `${total} ₪`,
          "שם מלא": f.get("fullName"), "כתובת מלאה": f.get("address"), "טלפון": f.get("phone")
        })
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || res.success === false || res.success === "false") throw new Error("order failed");
      $("#order-number").textContent = num;
      $("#payment-total").textContent = `${total} ₪`;
      $("#order-whatsapp").href = `https://wa.me/${d.whatsappNumber}?text=${encodeURIComponent(`היי מעיין, ההזמנה שלי היא ${num}\nמוצרים: ${titles}\nסה״כ: ${total} ₪`)}`;
      form.hidden = true; payment.hidden = false; payment.focus();
    } catch {
      status.textContent = "לא הצלחנו לשלוח את ההזמנה כרגע. בדקו את החיבור ונסו שוב.";
      submit.disabled = false; submit.textContent = "ניסיון נוסף";
    }
  });
}

/* ---------- reveal on scroll ---------- */
function connectReveal() {
  const els = $$(".book, .project, .post, .section-head, .series-inner, .shop-copy, .community-card");
  els.forEach(el => el.classList.add("reveal"));
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } }), { threshold: .1 });
  els.forEach(el => io.observe(el));
}

async function init() {
  connectA11y(); connectNav();
  $("#year").textContent = new Date().getFullYear();
  try {
    const r = await fetch("data.json", { cache: "no-store" });
    if (!r.ok) throw new Error();
    const data = await r.json();
    const links = data.links || {};
    renderSeries(data.series);
    renderCarousel(data.books);
    $("#books-list").innerHTML = data.books.map((b, i) => renderBook(b, i, data.directSales)).join("");
    $("#books-list").setAttribute("aria-busy", "false");
    connectTabs();
    const items = directItems(data.books, data.directSales);
    renderShop(items);
    connectOrders(data.directSales, data.books, items);
    renderProjects(data.projects);
    renderSocial(links);
    $("#price-status").textContent = "המחיר הקובע הוא המחיר באתר החנות בזמן הרכישה.";
    return data;
  } catch {
    $("#books-list").innerHTML = "<p>לא הצלחנו לטעון את התוכן כרגע. אפשר לרענן את הדף.</p>";
  }
  finally { connectReveal(); }
}

const inRoom = document.documentElement.classList;
init().then(async data => {
  if (!inRoom.contains("room-on")) {
    // נכנסו ישר לאתר הרגיל: כפתור שמוביל לחדר
    const a = document.createElement("a"); a.className = "room-return"; a.href = "./"; a.textContent = "לחדר של מעיין"; document.body.append(a);
    // קישור ישיר: גוללים שוב אחרי שהספרים נטענו והעמוד קיבל את הגובה שלו
    const el = document.getElementById(location.hash.slice(1)), go = () => el.scrollIntoView({ behavior: "instant" });
    if (el) { go(); document.fonts.ready.then(go); if (document.readyState !== "complete") addEventListener("load", go, { once: true }); }
    return;
  }
  if (!data) throw new Error("no data");
  const { startRoom } = await import("./room/room.js?v=3");
  await startRoom({ data, seriesWhen });
}).catch(err => {
  // אין תלת־ממד במכשיר הזה? פשוט מציגים את האתר הרגיל
  console.warn(err); document.getElementById("room")?.remove(); inRoom.remove("room-on");
});
