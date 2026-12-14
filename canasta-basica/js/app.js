/* Smart Groceries SV — Interfaz */
(function () {
  "use strict";

  var D = window.SG_DATA, P = window.SG_PLANNER, R = window.SG_RECIPES;
  var STORE_KEY = "sg-settings-v1";

  var CART_URL = {
    selectos: "https://www.superselectos.com/",
    walmart: "https://www.walmart.com.sv/checkout/#/cart",
    despensa: "https://www.ladespensadedonjuan.com.sv/checkout/#/cart",
    maxi: "https://www.maxidespensa.com.sv/checkout/#/cart"
  };
  var PERIOD_LABEL = { 7: "semana", 15: "quincena", 30: "mes" };

  var state = {
    budget: 100, days: 7, people: 2, store: null, diet: null,
    plan: null, checked: {}, opened: {}
  };

  // ---------- Utilidades ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(c) { return "$" + (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function icon(name) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function personas(n) { return n + (n === 1 ? " persona" : " personas"); }

  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 4500);
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        budget: state.budget, days: state.days, people: state.people, store: state.store, diet: state.diet
      }));
    } catch (e) { /* almacenamiento no disponible */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!s) return;
      if (typeof s.budget === "number") state.budget = clamp(Math.round(s.budget), 5, 1500);
      if ([7, 15, 30].indexOf(s.days) !== -1) state.days = s.days;
      if (typeof s.people === "number") state.people = clamp(Math.round(s.people), 1, 10);
      if (s.store && D.STORES[s.store]) state.store = s.store;
      if (s.diet && D.DIETS[s.diet]) state.diet = s.diet;
    } catch (e) { /* datos corruptos: se ignoran */ }
  }

  // ---------- Navegación ----------
  function go(step) {
    $all(".screen").forEach(function (s) { s.classList.toggle("active", s.id === "step-" + step); });
    $all(".steps li").forEach(function (li) {
      var n = +li.getAttribute("data-step");
      li.classList.toggle("active", n === step);
      li.classList.toggle("done", n < step);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Paso 1 ----------
  function setBudget(v) {
    state.budget = clamp(Math.round(v / 5) * 5 || 5, 5, 1500);
    $("#budget").value = state.budget;
    if (document.activeElement !== $("#budget-number")) $("#budget-number").value = state.budget;
    updateHint();
    save();
  }
  function setPeople(n) {
    state.people = clamp(n, 1, 10);
    $("#people").value = state.people;
    $("#people-out").textContent = state.people;
    $("#people-minus").disabled = state.people <= 1;
    $("#people-plus").disabled = state.people >= 10;
    updateHint();
    save();
  }
  function setDays(d) {
    state.days = d;
    $all("#period button").forEach(function (b) {
      b.setAttribute("aria-checked", String(+b.getAttribute("data-days") === d));
    });
    updateHint();
    save();
  }
  function updateHint() {
    var costs = Object.keys(D.STORES).map(function (s) {
      return P.fullCost({ store: s, people: state.people, days: state.days, diet: "balanceada" });
    });
    var lo = Math.min.apply(null, costs), hi = Math.max.apply(null, costs);
    $("#budget-hint").innerHTML = icon("info") + " Referencia: una canasta balanceada completa para " +
      personas(state.people) + " por " + state.days + " días cuesta entre <b>" + money(lo) + "</b> y <b>" + money(hi) +
      "</b> según el supermercado. Si tu presupuesto es menor, ajustamos la lista para no pasarnos.";
  }

  // ---------- Paso 2 ----------
  function renderStores() {
    var diet = state.diet || "balanceada";
    var wrap = $("#stores");
    wrap.innerHTML = "";
    Object.keys(D.STORES).forEach(function (id) {
      var s = D.STORES[id];
      var req = P.requirements(state.people, state.days, diet);
      var total = Object.keys(req).length;
      var have = Object.keys(req).filter(function (k) {
        return D.PRODUCTS[id].some(function (p) { return p.key === k; });
      }).length;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "store";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(state.store === id));
      b.setAttribute("data-store", id);
      b.innerHTML =
        '<span class="store-logo"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://www.google.com/s2/favicons?domain=' +
        encodeURIComponent(s.domain) + '&sz=128"></span>' +
        "<strong>" + esc(s.name) + "</strong>" +
        '<span class="meta">' + have + " de " + total + " productos de la canasta en línea</span>";
      var img = b.querySelector("img");
      img.addEventListener("error", function () {
        var box = img.parentNode;
        box.innerHTML = '<span class="initials" style="background:' + s.color + '">' + esc(s.initials) + "</span>";
      });
      img.alt = "Logo de " + s.name;
      b.addEventListener("click", function () {
        state.store = id;
        save();
        $all(".store").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
        $("#diet-panel").hidden = false;
        updateGenerate();
        if (!state.diet) $("#diet-panel").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      wrap.appendChild(b);
    });
    $("#diet-panel").hidden = !state.store;
  }

  function renderDiets() {
    var wrap = $("#diets");
    wrap.innerHTML = "";
    Object.keys(D.DIETS).forEach(function (id) {
      var d = D.DIETS[id];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "diet";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(state.diet === id));
      b.innerHTML = icon(d.icon) + "<strong>" + esc(d.label) + "</strong><span>" + esc(d.desc) + "</span>";
      b.addEventListener("click", function () {
        state.diet = id;
        save();
        $all(".diet").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
        renderStoresMeta();
        updateGenerate();
      });
      wrap.appendChild(b);
    });
  }
  function renderStoresMeta() {
    var req = P.requirements(state.people, state.days, state.diet || "balanceada");
    var total = Object.keys(req).length;
    $all(".store").forEach(function (b) {
      var id = b.getAttribute("data-store");
      var have = Object.keys(req).filter(function (k) {
        return D.PRODUCTS[id].some(function (p) { return p.key === k; });
      }).length;
      b.querySelector(".meta").textContent = have + " de " + total + " productos de la canasta en línea";
    });
  }
  function updateGenerate() { $("#generate").disabled = !(state.store && state.diet); }

  // ---------- Paso 3: lista ----------
  var generating = false;
  function generate() {
    if (generating) return;
    var plan;
    try {
      plan = P.buildPlan({
        store: state.store, budget: state.budget, people: state.people, days: state.days, diet: state.diet
      });
    } catch (e) {
      toast("No pudimos crear la lista. Intenta con otro presupuesto.");
      return;
    }
    generating = true;
    $("#generate").disabled = true;
    var storeName = D.STORES[state.store].name;
    var msgs = [
      "Revisando precios en " + storeName + "…",
      "Calculando porciones para " + personas(state.people) + "…",
      "Eligiendo productos para tu dieta " + D.DIETS[state.diet].label.toLowerCase() + "…",
      "Ajustando la lista a tu presupuesto de " + money(P.cents(state.budget)) + "…",
      "Preparando el menú de " + state.days + " días…",
      "Revisando que no te pases del presupuesto…"
    ];
    var duration = 5000 + Math.floor(Math.random() * 5001); // entre 5 y 10 segundos
    var overlay = $("#loading"), bar = $("#loading-bar"), pct = $("#loading-pct"), msg = $("#loading-msg");
    bar.style.width = "0%"; pct.textContent = "0%"; msg.textContent = msgs[0];
    overlay.hidden = false;
    document.body.classList.add("busy");
    loadPdfLib(); // se adelanta la carga del generador de PDF
    var start = Date.now();
    var timer = setInterval(function () {
      var t = Math.min(1, (Date.now() - start) / duration);
      var shown = Math.round(t * 100);
      bar.style.width = shown + "%";
      pct.textContent = shown + "%";
      msg.textContent = msgs[Math.min(msgs.length - 1, Math.floor(t * msgs.length))];
      if (t >= 1) {
        clearInterval(timer);
        state.plan = plan;
        state.checked = {};
        state.opened = {};
        selectTab("list");
        renderResult();
        overlay.hidden = true;
        document.body.classList.remove("busy");
        generating = false;
        updateGenerate();
        go(3);
        toast("¡Tu lista está lista!");
        if (window.SG_PWA) window.SG_PWA.suggest();
      }
    }, 100);
  }

  function totals() {
    var t = 0;
    state.plan.items.forEach(function (i) { t += P.cents(i.product.price) * i.qty; });
    return t;
  }
  function boughtByKey() {
    var b = {};
    state.plan.items.forEach(function (i) { b[i.key] = (b[i.key] || 0) + i.product.amount * i.qty; });
    return b;
  }
  function coveragePct() {
    var b = boughtByKey(), req = state.plan.requirements, sum = 0, n = 0;
    var avail = {};
    D.PRODUCTS[state.plan.store].forEach(function (p) { avail[p.key] = true; });
    Object.keys(req).forEach(function (k) {
      if (!avail[k]) return;
      sum += Math.min(1, (b[k] || 0) / req[k]); n++;
    });
    return n ? Math.round(sum / n * 100) : 0;
  }
  function purchasedKeys() {
    var b = boughtByKey();
    return Object.keys(b).filter(function (k) { return b[k] > 0; });
  }
  function activeItems() { return state.plan.items.filter(function (i) { return i.qty > 0; }); }

  function renderResult() {
    var p = state.plan, s = D.STORES[p.store], d = D.DIETS[p.diet];
    $("#result-sub").textContent = s.name + " · " + d.label + " · " + personas(p.people) + " · " + p.days + " días";
    renderSummary();
    renderNotices();
    renderList();
    renderMeals();
    $("#price-date").innerHTML = icon("calendar-check") + "<span>Precios actualizados hasta: <b>" + esc(D.DATA_DATE) +
      "</b> · Tienda en línea de " + esc(s.name) + "</span>";
    $("#data-note").innerHTML = "Precios en dólares tomados de la tienda en línea de " + esc(s.name) +
      " (actualizados hasta el " + esc(D.DATA_DATE) + "). Los precios y la disponibilidad pueden cambiar; confirma el total en la tienda antes de pagar. " +
      "Cuando un producto tenía varios precios publicados usamos el más alto, para no pasarnos de tu presupuesto.";
  }

  function renderSummary() {
    var p = state.plan, t = totals(), cov = coveragePct();
    $("#summary").innerHTML =
      '<div class="stat total"><small>Total de la lista</small><b>' + money(t) + "</b></div>" +
      '<div class="stat"><small>Tu presupuesto</small><b>' + money(p.budgetCents) + "</b></div>" +
      '<div class="stat"><small>Te sobra</small><b>' + money(p.budgetCents - t) + "</b></div>" +
      '<div class="stat"><small>Cubre lo recomendado</small><b>' + cov + '%</b><div class="bar"><i style="width:' + cov + '%"></i></div></div>';
  }

  function renderNotices() {
    var p = state.plan, html = "";
    var cov = coveragePct();
    if (!activeItems().length) {
      html += notice("alert-triangle", "Tu presupuesto no alcanza para ningún producto de esta tienda. Prueba con un monto mayor.");
    } else if (cov < 100) {
      var full = P.fullCost({ store: p.store, people: p.people, days: p.days, diet: p.diet });
      html += notice("info", "Con " + money(p.budgetCents) + " cubres aproximadamente el <b>" + cov +
        "%</b> de lo recomendado para " + personas(p.people) + " por " + p.days + " días. La canasta completa en esta tienda cuesta cerca de <b>" +
        money(full) + "</b>. Dimos prioridad a los básicos: tortillas, arroz, frijol, huevos y aceite.");
    } else {
      html += notice("circle-check", "¡Tu presupuesto cubre toda la canasta recomendada!", true);
    }
    if (p.dropped.length) {
      html += notice("info", "No alcanzó para: " + p.dropped.map(function (k) { return esc(D.INGREDIENTS[k].label); }).join(", ") + ".");
    }
    if (p.missing.length) {
      html += notice("store", "No encontramos en la tienda en línea de " + esc(D.STORES[p.store].name) + ": " +
        p.missing.map(function (k) { return esc(D.INGREDIENTS[k].label); }).join(", ") +
        ". Puedes buscarlos en la tienda física o en otro supermercado.");
    }
    $("#notices").innerHTML = html;
  }
  function notice(ic, text, ok) {
    return '<div class="notice' + (ok ? " ok" : "") + '">' + icon(ic) + "<div>" + text + "</div></div>";
  }

  var GROUPS = [
    { id: "granos", label: "Granos y harinas", icon: "wheat", keys: ["maseca", "arroz", "frijol", "pasta", "avena", "pan", "lentejas", "soya"] },
    { id: "prote", label: "Huevos, carnes y lácteos", icon: "drumstick", keys: ["huevo", "pollo", "carne", "atun", "leche"] },
    { id: "verdu", label: "Frutas y verduras", icon: "carrot", keys: ["tomate", "cebolla", "papa", "platano", "guineo"] },
    { id: "despensa", label: "Despensa", icon: "droplet", keys: ["aceite", "azucar"] }
  ];

  function renderList() {
    var p = state.plan, t = totals();
    var wrap = $("#list");
    if (!p.items.length) { wrap.innerHTML = '<div class="empty">No hay productos en tu lista.</div>'; return; }
    var html = "";
    GROUPS.forEach(function (g) {
      var rows = p.items.map(function (it, idx) { return { it: it, idx: idx }; })
        .filter(function (r) { return g.keys.indexOf(r.it.key) !== -1; });
      if (!rows.length) return;
      html += '<div class="list-group"><h3>' + icon(g.icon) + esc(g.label) + "</h3>";
      rows.forEach(function (r) {
        var it = r.it, pr = it.product;
        var canAdd = t + P.cents(pr.price) <= p.budgetCents;
        var checked = !!state.checked[r.idx];
        html += '<div class="item' + (checked ? " checked" : "") + (it.qty === 0 ? " zero" : "") + '">' +
          '<input type="checkbox" data-check="' + r.idx + '"' + (checked ? " checked" : "") + ' aria-label="Marcar ' + esc(pr.name) + ' como listo">' +
          "<div>" +
          '<div class="name"><a href="' + esc(pr.url) + '" target="_blank" rel="noopener">' + esc(pr.name) + " " + icon("external-link") + "</a></div>" +
          '<div class="sub">' + esc(D.INGREDIENTS[it.key].label) + " · " + money(P.cents(pr.price)) + " c/u</div>" +
          '<div class="qty">' +
          '<button type="button" data-minus="' + r.idx + '" aria-label="Quitar uno"' + (it.qty <= 0 ? " disabled" : "") + ">" + icon("minus") + "</button>" +
          "<span>" + it.qty + "</span>" +
          '<button type="button" data-plus="' + r.idx + '" aria-label="Agregar uno"' + (canAdd ? "" : ' disabled title="Superaría tu presupuesto"') + ">" + icon("plus") + "</button>" +
          "</div></div>" +
          '<div class="right"><div class="price">' + money(P.cents(pr.price) * it.qty) + "</div></div>" +
          "</div>";
      });
      html += "</div>";
    });
    wrap.innerHTML = html;
    updateWhatsApp();
  }

  function onListClick(e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var p = state.plan;
    if (btn.hasAttribute("data-plus")) {
      var it = p.items[+btn.getAttribute("data-plus")];
      if (totals() + P.cents(it.product.price) > p.budgetCents) { toast("Eso superaría tu presupuesto."); return; }
      it.qty += 1;
    } else if (btn.hasAttribute("data-minus")) {
      var it2 = p.items[+btn.getAttribute("data-minus")];
      if (it2.qty > 0) it2.qty -= 1;
    } else return;
    renderSummary();
    renderNotices();
    renderList();
    renderMeals();
  }
  function onListChange(e) {
    if (!e.target.hasAttribute("data-check")) return;
    var idx = +e.target.getAttribute("data-check");
    state.checked[idx] = e.target.checked;
    e.target.closest(".item").classList.toggle("checked", e.target.checked);
  }

  // ---------- Texto para copiar / compartir ----------
  function listText() {
    var p = state.plan, s = D.STORES[p.store];
    var lines = ["🛒 Smart Groceries SV — Canasta Básica",
      s.name + " · " + D.DIETS[p.diet].label + " · " + personas(p.people) + " · " + p.days + " días", ""];
    activeItems().forEach(function (it) {
      lines.push("☐ " + it.qty + " × " + it.product.name + " — " + money(P.cents(it.product.price) * it.qty));
    });
    lines.push("", "Total: " + money(totals()) + " (presupuesto " + money(p.budgetCents) + ")");
    lines.push("Precios actualizados hasta: " + D.DATA_DATE);
    return lines.join("\n");
  }
  function updateWhatsApp() {
    $("#btn-whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(listText());
  }
  function copyList() {
    var text = listText();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? "Lista copiada" : "No se pudo copiar automáticamente");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast("Lista copiada"); }, fallback);
    } else fallback();
  }

  // ---------- Imprimir ----------
  function printList() {
    var p = state.plan, s = D.STORES[p.store];
    var rows = activeItems().map(function (it) {
      return '<tr><td><span class="box"></span></td><td>' + esc(it.product.name) +
        '<div class="url">' + esc(it.product.url) + '</div></td><td class="num">' + it.qty +
        '</td><td class="num">' + money(P.cents(it.product.price)) + '</td><td class="num">' +
        money(P.cents(it.product.price) * it.qty) + "</td></tr>";
    }).join("");
    var plan = R.mealPlan(p.diet, purchasedKeys(), p.days);
    var days = plan.map(function (d) {
      return "<div><b>Día " + d.day + ":</b> " + d.meals.map(function (m) {
        return m.meal.label + ": " + esc(m.recipe ? m.recipe.name : "—");
      }).join(" · ") + "</div>";
    }).join("");
    $("#print-area").innerHTML =
      "<h1>Smart Groceries SV — Lista de compras</h1>" +
      '<div class="meta">' + esc(s.name) + " · " + esc(D.DIETS[p.diet].label) + " · " + personas(p.people) + " · " + p.days +
      " días · Presupuesto " + money(p.budgetCents) + " · Precios actualizados hasta: " + esc(D.DATA_DATE) + "</div>" +
      '<table><thead><tr><th></th><th>Producto</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead>' +
      "<tbody>" + rows + "</tbody>" +
      '<tfoot><tr><td></td><td>Total</td><td></td><td></td><td class="num">' + money(totals()) + "</td></tr></tfoot></table>" +
      "<h2>Menú sugerido</h2><div class=\"days\">" + days + "</div>" +
      '<p class="meta">Precios de ' + esc(s.name) + " en línea (" + esc(D.DATA_DATE) + "); pueden variar.</p>";
    var framed = false;
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    if (framed) toast("Si no aparece la ventana de impresión, abre la app en tu navegador o usa Copiar / WhatsApp.");
    try { window.print(); } catch (e) { /* impresión no disponible */ }
  }

  // ---------- PDF ----------
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var sc = document.createElement("script");
      sc.src = src;
      sc.onload = resolve;
      sc.onerror = function () { reject(new Error("No se pudo cargar " + src)); };
      document.head.appendChild(sc);
    });
  }
  var pdfLib = null;
  function loadPdfLib() {
    if (window.jspdf && window.autoTable) return Promise.resolve();
    if (!pdfLib) {
      pdfLib = loadScript("js/vendor/jspdf.umd.min.js")
        .then(function () { return loadScript("js/vendor/jspdf.plugin.autotable.min.js"); });
      pdfLib.catch(function () { pdfLib = null; });
    }
    return pdfLib;
  }

  // En el visor de Claude las descargas pasan por su permiso de descargas.
  var claudeDownloads;
  function getClaudeDownloads() {
    if (!(window.claude && typeof window.claude.use === "function")) return Promise.resolve(null);
    if (!claudeDownloads) claudeDownloads = window.claude.use("downloads").catch(function () { return null; });
    return claudeDownloads;
  }

  function pdfText(s) {
    // Las fuentes estándar del PDF no traen algunos símbolos.
    return String(s).replace(/[≈]/g, "aprox. ").replace(/[…]/g, "...").replace(/[☐✓]/g, "");
  }

  var GROUP_LABEL = { carb: "Cereales y granos", legume: "Leguminosas", egg: "Huevo", fat: "Grasas", meat: "Carnes",
    dairy: "Lácteos", veg: "Verduras", sugar: "Azúcares", fruit: "Frutas", fish: "Pescado" };
  var DIET_TIPS = {
    balanceada: "Mantén la variedad: en cada tiempo de comida combina un cereal, una proteína y una verdura o fruta.",
    carbohidratos: "Prefiere avena, tortilla y arroz como base de energía, siempre acompañados de frijol, huevo o carne y verduras.",
    proteina: "Distribuye la proteína en las tres comidas y aumenta el consumo de agua.",
    vegetariana: "El huevo y la leche aportan vitamina B12 y proteína completa; combina frijol o lentejas con tortilla o arroz.",
    vegana: "Combina leguminosas (frijol, lentejas, soya) con cereales en cada comida. Consulta a un profesional sobre un suplemento de vitamina B12."
  };

  function fmtAmount(unit, v) {
    if (unit === "u") return (Math.round(v * 10) / 10) + (v === 1 ? " unidad" : " unidades");
    if (unit === "ml") {
      var cups = v / 240;
      return Math.round(v) + " ml" + (cups >= 0.25 ? " (aprox. " + (Math.round(cups * 4) / 4) + " taza)" : " (aprox. " + Math.max(1, Math.round(v / 15)) + " cda.)");
    }
    return Math.round(v) + " g";
  }

  function buildPdf() {
    var p = state.plan, s = D.STORES[p.store], diet = D.DIETS[p.diet];
    var jsPDF = window.jspdf.jsPDF;
    var autoTable = window.autoTable;
    var doc = new jsPDF({ unit: "mm", format: "letter" });
    var W = doc.internal.pageSize.getWidth(), M = 14;
    var GREEN = [15, 122, 74], DARK = [11, 92, 56], SOFT = [230, 244, 236], INK = [23, 33, 27], MUTED = [93, 107, 99];

    function header(title, sub) {
      doc.setFillColor.apply(doc, GREEN);
      doc.rect(0, 0, W, 30, "F");
      doc.setFillColor(255, 200, 69);
      doc.roundedRect(M, 7, 16, 16, 3, 3, "F");
      doc.setDrawColor.apply(doc, DARK);
      doc.setLineWidth(0.9);
      // carrito sencillo
      doc.line(M + 3.5, 11, M + 5.2, 11); doc.line(M + 5.2, 11, M + 7, 18); doc.line(M + 7, 18, M + 12.8, 18);
      doc.line(M + 6, 13, M + 13, 13); doc.line(M + 13, 13, M + 12.2, 16.4); doc.line(M + 12.2, 16.4, M + 6.7, 16.4);
      doc.circle(M + 7.6, 20, 0.9, "S"); doc.circle(M + 12, 20, 0.9, "S");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold"); doc.setFontSize(16);
      doc.text(title, M + 21, 14);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
      doc.text(sub, M + 21, 20.5);
      doc.setFontSize(8.5);
      doc.text("Precios actualizados hasta: " + D.DATA_DATE, W - M, 26, { align: "right" });
      doc.setTextColor.apply(doc, INK);
    }
    function sectionTitle(text, y) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor.apply(doc, DARK);
      doc.text(text, M, y);
      doc.setDrawColor.apply(doc, GREEN); doc.setLineWidth(0.6);
      doc.line(M, y + 1.8, M + 30, y + 1.8);
      doc.setTextColor.apply(doc, INK); doc.setFont("helvetica", "normal");
      return y + 6;
    }
    var tableBase = {
      margin: { left: M, right: M, top: 36, bottom: 18 },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 2.2, textColor: INK, lineColor: [223, 231, 226], lineWidth: 0.2 },
      headStyles: { fillColor: GREEN, textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [247, 250, 248] },
      didDrawPage: function () { header("Plan de alimentación y lista de compras", "Smart Groceries SV · Canasta Básica"); }
    };
    function table(opts) {
      var o = {};
      Object.keys(tableBase).forEach(function (k) { o[k] = tableBase[k]; });
      Object.keys(opts).forEach(function (k) { o[k] = opts[k]; });
      autoTable(doc, o);
      return doc.lastAutoTable.finalY;
    }

    // ---- Página 1: datos del plan y lista de compras ----
    header("Plan de alimentación y lista de compras", "Smart Groceries SV · Canasta Básica");
    var y = 38;
    var t = totals(), cov = coveragePct();
    var info = [
      ["Personas", String(p.people)], ["Periodo", p.days + " días (" + PERIOD_LABEL[p.days] + ")"],
      ["Tipo de alimentación", diet.label], ["Supermercado", s.name],
      ["Presupuesto", money(p.budgetCents)], ["Total de la lista", money(t)],
      ["Cubre lo recomendado", cov + "%"], ["Precios actualizados hasta", D.DATA_DATE]
    ];
    doc.setFillColor.apply(doc, SOFT);
    doc.roundedRect(M, y, W - 2 * M, 27, 2.5, 2.5, "F");
    doc.setFontSize(8.5);
    info.forEach(function (row, i) {
      var col = i % 4, line = Math.floor(i / 4);
      var x = M + 4 + col * ((W - 2 * M - 8) / 4), yy = y + 8 + line * 11;
      doc.setTextColor.apply(doc, MUTED); doc.setFont("helvetica", "normal");
      doc.text(row[0], x, yy);
      doc.setTextColor.apply(doc, INK); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
      doc.text(pdfText(row[1]), x, yy + 4.6);
      doc.setFontSize(8.5);
    });
    y = sectionTitle("Lista de compras", y + 36);

    var items = activeItems();
    table({
      startY: y,
      head: [["", "Producto", "Grupo", "Cant.", "Precio", "Subtotal"]],
      body: items.map(function (it) {
        return ["", pdfText(it.product.name), pdfText(D.INGREDIENTS[it.key].label), String(it.qty),
          money(P.cents(it.product.price)), money(P.cents(it.product.price) * it.qty)];
      }),
      foot: [["", "Total", "", "", "", money(t)]],
      footStyles: { fillColor: SOFT, textColor: DARK, fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 8 }, 1: { cellWidth: 78 }, 3: { halign: "center", cellWidth: 14 },
        4: { halign: "right", cellWidth: 20 }, 5: { halign: "right", cellWidth: 22 }
      },
      didParseCell: function (h) { if (h.section !== "body" && (h.column.index === 4 || h.column.index === 5)) h.cell.styles.halign = "right"; },
      didDrawCell: function (h) {
        if (h.section !== "body") return;
        if (h.column.index === 0) {
          doc.setDrawColor(80, 80, 80); doc.setLineWidth(0.3);
          doc.rect(h.cell.x + 2.2, h.cell.y + h.cell.height / 2 - 1.8, 3.6, 3.6);
        }
        if (h.column.index === 1) {
          var it = items[h.row.index];
          if (it) doc.link(h.cell.x, h.cell.y, h.cell.width, h.cell.height, { url: it.product.url });
        }
      }
    });
    y = doc.lastAutoTable.finalY + 5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor.apply(doc, MUTED);
    var note = doc.splitTextToSize("Toca el nombre de un producto para abrirlo en la tienda en línea de " + s.name +
      ". Precios en dólares actualizados hasta el " + D.DATA_DATE + "; pueden cambiar. Confirma el total en la tienda antes de pagar.", W - 2 * M);
    doc.text(note, M, y + 2);
    doc.setTextColor.apply(doc, INK);

    // ---- Menú diario ----
    doc.addPage();
    header("Plan de alimentación y lista de compras", "Smart Groceries SV · Canasta Básica");
    y = sectionTitle("Menú diario · " + diet.label + " · " + p.days + " días", 40);
    var plan = R.mealPlan(p.diet, purchasedKeys(), p.days);
    table({
      startY: y,
      head: [["Día", "Desayuno", "Almuerzo", "Cena"]],
      body: plan.map(function (d) {
        return ["Día " + d.day].concat(d.meals.map(function (m) { return pdfText(m.recipe ? m.recipe.name : "-"); }));
      }),
      styles: { font: "helvetica", fontSize: 8.6, cellPadding: 2.4, textColor: INK, lineColor: [223, 231, 226], lineWidth: 0.2, valign: "middle" },
      columnStyles: { 0: { cellWidth: 16, fontStyle: "bold", textColor: DARK, fillColor: SOFT } },
      rowPageBreak: "avoid"
    });

    // ---- Porciones y recomendaciones ----
    y = doc.lastAutoTable.finalY + 10;
    var portionRows = Object.keys(P.requirements(1, 1, p.diet)).length;
    if (y + 16 + portionRows * 7.6 > doc.internal.pageSize.getHeight() - 18) {
      doc.addPage(); header("Plan de alimentación y lista de compras", "Smart Groceries SV · Canasta Básica"); y = 40;
    }
    y = sectionTitle("Porciones diarias recomendadas por persona", y);
    var req = P.requirements(1, 1, p.diet);
    var avail = {};
    D.PRODUCTS[p.store].forEach(function (pr) { avail[pr.key] = true; });
    var rows = Object.keys(req).filter(function (k) { return avail[k]; }).map(function (k) {
      var ing = D.INGREDIENTS[k];
      return [pdfText(ing.label), GROUP_LABEL[ing.group] || "", fmtAmount(ing.unit, req[k])];
    });
    table({
      startY: y,
      head: [["Alimento", "Grupo", "Cantidad al día (crudo)"]],
      body: rows,
      columnStyles: { 2: { halign: "right" } },
      didParseCell: function (h) { if (h.column.index === 2) h.cell.styles.halign = "right"; },
      rowPageBreak: "avoid"
    });

    y = doc.lastAutoTable.finalY + 10;
    var tips = [
      "Toma de 6 a 8 vasos de agua al día.",
      "Incluye verduras en el almuerzo y la cena, y al menos una fruta al día.",
      "La tortilla o el arroz junto con el frijol forman una proteína más completa: combínalos.",
      "Cocina guisado, cocido o a la plancha y usa el aceite con moderación (1 a 2 cucharadas por comida).",
      "Modera el azúcar en bebidas y postres: no más de 6 cucharaditas al día por adulto.",
      "Guarda carnes y pollo en el congelador si no los usarás en 2 días, y lava bien frutas y verduras.",
      DIET_TIPS[p.diet]
    ];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    var tipLines = [];
    tips.forEach(function (tip) { tipLines = tipLines.concat(doc.splitTextToSize("•  " + tip, W - 2 * M - 6)); });
    doc.setFontSize(8.2);
    var disclaimer = doc.splitTextToSize("Plan orientativo generado automáticamente con recomendaciones nutricionales generales. " +
      "No sustituye la evaluación de un nutricionista o médico, sobre todo en embarazo, niñez, diabetes, hipertensión u otras condiciones de salud.", W - 2 * M - 8);
    var needed = 10 + tipLines.length * 4.6 + 8 + disclaimer.length * 4 + 6;
    if (y + needed > doc.internal.pageSize.getHeight() - 18) {
      doc.addPage(); header("Plan de alimentación y lista de compras", "Smart Groceries SV · Canasta Básica"); y = 40;
    }
    y = sectionTitle("Recomendaciones nutricionales", y);
    doc.setFontSize(9.5);
    doc.text(tipLines, M + 2, y + 1);
    y += tipLines.length * 4.6 + 5;
    doc.setFillColor(255, 248, 230);
    doc.roundedRect(M, y, W - 2 * M, disclaimer.length * 4 + 5, 2, 2, "F");
    doc.setFontSize(8.2); doc.setTextColor(122, 90, 0);
    doc.text(disclaimer, M + 4, y + 5);

    // ---- Pie de página ----
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFontSize(7.8); doc.setTextColor.apply(doc, MUTED);
      var H = doc.internal.pageSize.getHeight();
      doc.text("Smart Groceries SV · " + s.name + " · Precios actualizados hasta: " + D.DATA_DATE, M, H - 8);
      doc.text("Página " + i + " de " + n, W - M, H - 8, { align: "right" });
    }
    return doc;
  }

  var pdfBusy = false;
  function downloadPdf() {
    if (pdfBusy || !state.plan) return;
    if (!activeItems().length) { toast("Tu lista está vacía."); return; }
    pdfBusy = true;
    var btn = $("#btn-pdf");
    btn.disabled = true;
    var filename = "lista-y-menu-" + state.plan.store + "-" + D.DATA_DATE_ISO + ".pdf";
    loadPdfLib().then(function () {
      var blob = buildPdf().output("blob");
      return getClaudeDownloads().then(function (dl) {
        if (dl) {
          return dl.save({ filename: filename, data: blob }).then(function () { toast("PDF listo"); }, function (err) {
            var code = err && err.code;
            if (code === "declined") toast("Descarga cancelada.");
            else if (code === "rate_limited") toast("Espera un momento e inténtalo de nuevo.");
            else toast("Aquí no se puede descargar. Abre la app en tu navegador para bajar el PDF.");
          });
        }
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = filename; a.rel = "noopener";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        toast("PDF descargado");
      });
    }).catch(function () {
      toast("No se pudo crear el PDF. Revisa tu conexión e inténtalo de nuevo.");
    }).then(function () { pdfBusy = false; btn.disabled = false; });
  }

  // ---------- Asistente de carrito ----------
  function openWin(url) {
    var w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (e) { /* sin acceso */ } }
    return !!w;
  }
  function openCart() {
    var p = state.plan, s = D.STORES[p.store];
    var items = activeItems();
    if (!items.length) { toast("Tu lista está vacía."); return; }
    $("#cart-explain").innerHTML = "Las tiendas en línea de El Salvador no permiten que otra página llene tu carrito automáticamente. " +
      "Por eso abrimos cada producto en <b>" + esc(s.name) + "</b>: solo toca <b>«Agregar»</b> en la tienda con la cantidad indicada. " +
      "Inicia sesión en la tienda primero para que todo quede en el mismo carrito.";
    $("#cart-go").href = CART_URL[p.store];
    $("#cart-go").textContent = p.store === "selectos" ? "Ir a Super Selectos" : "Ir a mi carrito";
    $("#cart-blocked").hidden = true;
    renderCartList();
    showModal("#cart-modal");
  }
  function renderCartList() {
    var items = activeItems();
    var done = items.filter(function (it) { return state.opened[state.plan.items.indexOf(it)]; }).length;
    $("#cart-list").innerHTML = items.map(function (it) {
      var idx = state.plan.items.indexOf(it);
      var ok = !!state.opened[idx];
      return '<li class="' + (ok ? "done" : "") + '"><a href="' + esc(it.product.url) + '" target="_blank" rel="noopener" data-open="' + idx + '">' +
        esc(it.product.name) + "</a> — cantidad: <b>" + it.qty + "</b>" + (ok ? '<span class="ok">✓ abierto</span>' : "") + "</li>";
    }).join("");
    $("#cart-progress").style.width = Math.round(done / items.length * 100) + "%";
    $("#cart-count").textContent = done + " de " + items.length + " productos abiertos";
    var next = items.filter(function (it) { return !state.opened[state.plan.items.indexOf(it)]; })[0];
    var nb = $("#cart-next");
    if (next) {
      nb.href = next.product.url;
      nb.setAttribute("data-open", String(state.plan.items.indexOf(next)));
      nb.removeAttribute("aria-disabled");
    } else {
      nb.removeAttribute("href");
      nb.removeAttribute("data-open");
      nb.setAttribute("aria-disabled", "true");
    }
  }
  function cartNext() {
    // Enlace normal: el navegador abre la tienda; aquí solo se marca como abierto.
    var idx = $("#cart-next").getAttribute("data-open");
    if (idx === null) return;
    state.opened[+idx] = true;
    setTimeout(renderCartList, 0);
  }
  function cartAll() {
    var fails = 0;
    activeItems().forEach(function (it) {
      var idx = state.plan.items.indexOf(it);
      if (state.opened[idx]) return;
      if (openWin(it.product.url)) state.opened[idx] = true; else fails++;
    });
    if (fails) blocked(fails);
    renderCartList();
  }
  function blocked(n) {
    var el = $("#cart-blocked");
    el.hidden = false;
    el.textContent = "Tu navegador bloqueó " + n + (n === 1 ? " pestaña" : " pestañas") +
      ". Usa «Abrir siguiente producto» o toca cada producto de la lista.";
  }

  // ---------- Platos ----------
  var imgCache = {};
  function loadImage(title) {
    if (imgCache[title]) return imgCache[title];
    var cacheKey = "sg-img-" + title;
    try {
      var c = JSON.parse(localStorage.getItem(cacheKey) || "null");
      if (c && c.src) { imgCache[title] = Promise.resolve(c); return imgCache[title]; }
    } catch (e) { /* ignorar */ }
    imgCache[title] = fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        if (!j.thumbnail || !j.thumbnail.source) throw new Error("sin imagen");
        var out = {
          src: j.thumbnail.source,
          page: (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page) || ("https://en.wikipedia.org/wiki/" + title)
        };
        try { localStorage.setItem(cacheKey, JSON.stringify(out)); } catch (e) { /* lleno */ }
        return out;
      })
      .catch(function () { return null; });
    return imgCache[title];
  }
  function fillImage(box, recipe, alt) {
    box.innerHTML = icon("utensils-crossed");
    loadImage(recipe.wiki).then(function (img) {
      if (!img) return;
      var el = new Image();
      el.alt = alt;
      el.loading = "lazy";
      el.referrerPolicy = "no-referrer";
      el.onload = function () { box.innerHTML = ""; box.appendChild(el); };
      el.src = img.src;
    });
  }

  function renderMeals() {
    var p = state.plan, keys = purchasedKeys();
    var recipes = R.possibleRecipes(p.diet, keys);
    var wrap = $("#recipes");
    wrap.innerHTML = "";
    if (!recipes.length) {
      wrap.innerHTML = '<div class="empty">Con los productos actuales no hay platos sugeridos. Aumenta tu presupuesto o agrega productos.</div>';
    }
    var mealLabel = {};
    R.MEALS.forEach(function (m) { mealLabel[m.id] = m.label; });
    recipes.forEach(function (r) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "recipe";
      b.innerHTML = '<div class="recipe-img"></div><div class="body"><span class="tag">' + esc(mealLabel[r.meal]) +
        "</span><strong>" + esc(r.name) + "</strong></div>";
      fillImage(b.querySelector(".recipe-img"), r, r.name);
      b.addEventListener("click", function () { openRecipe(r); });
      wrap.appendChild(b);
    });

    var plan = R.mealPlan(p.diet, keys, p.days);
    $("#menu-title").textContent = "Menú día por día (" + p.days + " días)";
    var mp = $("#menu-plan");
    mp.innerHTML = "";
    if (!recipes.length) return;
    mp.innerHTML = '<table class="menu-table"><thead><tr><th>Día</th>' + R.MEALS.map(function (m) {
      return "<th>" + icon(m.icon) + " " + esc(m.label) + "</th>";
    }).join("") + "</tr></thead><tbody>" + plan.map(function (d, di) {
      return "<tr><th scope=\"row\">Día " + d.day + "</th>" + d.meals.map(function (m, mi) {
        return '<td data-l="' + esc(m.meal.label) + '">' + (m.recipe
          ? '<button type="button" data-d="' + di + '" data-m="' + mi + '">' + esc(m.recipe.name) + "</button>" : "—") + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody></table>";
    $all("button", mp).forEach(function (btn) {
      var m = plan[+btn.getAttribute("data-d")].meals[+btn.getAttribute("data-m")];
      btn.addEventListener("click", function () { openRecipe(m.recipe); });
    });
  }

  function openRecipe(r) {
    var keys = purchasedKeys();
    $("#recipe-title").textContent = r.name;
    $("#recipe-steps").textContent = r.steps;
    $("#recipe-ings").innerHTML = r.needs.concat(r.extra).map(function (k) {
      var have = keys.indexOf(k) !== -1;
      return '<li class="' + (have ? "" : "off") + '">' + esc(D.INGREDIENTS[k].label) + (have ? "" : " (opcional)") + "</li>";
    }).join("");
    var box = $("#recipe-img");
    fillImage(box, r, r.name);
    $("#recipe-credit").innerHTML = "";
    loadImage(r.wiki).then(function (img) {
      if (img) $("#recipe-credit").innerHTML = 'Imagen ilustrativa: <a href="' + esc(img.page) +
        '" target="_blank" rel="noopener">Wikipedia / Wikimedia Commons</a> (licencia libre).';
    });
    showModal("#recipe-modal");
  }

  // ---------- Ventanas modales ----------
  var lastFocus = null;
  function showModal(sel) {
    lastFocus = document.activeElement;
    var m = $(sel);
    m.hidden = false;
    var c = $("[data-close]", m);
    if (c) c.focus();
  }
  function hideModals() {
    $all(".modal").forEach(function (m) { m.hidden = true; });
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- Pestañas ----------
  function selectTab(which) {
    var list = which === "list";
    $("#tab-list").setAttribute("aria-selected", String(list));
    $("#tab-meals").setAttribute("aria-selected", String(!list));
    $("#panel-list").hidden = !list;
    $("#panel-meals").hidden = list;
  }

  // ---------- Inicio ----------
  function init() {
    load();
    if (window.claude && typeof window.claude.use === "function") setTimeout(getClaudeDownloads, 0);
    setBudget(state.budget);
    $("#budget-number").value = state.budget;
    setPeople(state.people);
    setDays(state.days);

    $("#budget").addEventListener("input", function (e) { setBudget(+e.target.value); });
    $("#budget-number").addEventListener("input", function (e) {
      var v = parseFloat(e.target.value);
      if (!isNaN(v)) setBudget(v);
    });
    $("#budget-number").addEventListener("blur", function (e) { e.target.value = state.budget; });
    $("#people").addEventListener("input", function (e) { setPeople(+e.target.value); });
    $("#people-minus").addEventListener("click", function () { setPeople(state.people - 1); });
    $("#people-plus").addEventListener("click", function () { setPeople(state.people + 1); });
    $all("#period button").forEach(function (b) {
      b.addEventListener("click", function () { setDays(+b.getAttribute("data-days")); });
    });

    $("#to-step-2").addEventListener("click", function () {
      renderStores();
      renderDiets();
      updateGenerate();
      go(2);
    });
    $all("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var step = +b.getAttribute("data-go");
        if (step === 2) { renderStores(); renderDiets(); updateGenerate(); }
        go(step);
      });
    });
    $("#generate").addEventListener("click", generate);

    $("#tab-list").addEventListener("click", function () { selectTab("list"); });
    $("#tab-meals").addEventListener("click", function () { selectTab("meals"); });
    $("#list").addEventListener("click", onListClick);
    $("#list").addEventListener("change", onListChange);

    $("#btn-cart").addEventListener("click", openCart);
    $("#btn-print").addEventListener("click", printList);
    $("#btn-pdf").addEventListener("click", downloadPdf);
    $("#btn-copy").addEventListener("click", copyList);
    $("#cart-next").addEventListener("click", cartNext);
    $("#cart-all").addEventListener("click", cartAll);
    $("#cart-list").addEventListener("click", function (e) {
      var a = e.target.closest("a[data-open]");
      if (!a) return;
      state.opened[+a.getAttribute("data-open")] = true;
      setTimeout(renderCartList, 0);
    });

    $all(".modal").forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (e.target === m || e.target.closest("[data-close]")) hideModals();
      });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideModals(); });
  }

  init();
})();
