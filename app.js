/* Booth Math — calculator logic.
   Set KIT_URL below once the Gumroad / Polar product page is live. */
(function () {
  "use strict";

  var KIT_URL = ""; // e.g. "https://boothmath.gumroad.com/l/boothpro"

  var DEFAULTS = {
    rent: 300, rentBasis: "weekly",
    hours: 25,
    target: 3500, targetBasis: "monthly",
    backbar: 9, card: 2.9, tax: 22,
    ticket: 90
  };

  var DEFAULT_SERVICES = [
    { name: "Haircut", price: 50, minutes: 40, product: 2 },
    { name: "Root Touch-up", price: 85, minutes: 75, product: 20 },
    { name: "Full Color / Balayage", price: 200, minutes: 180, product: 58 },
    { name: "Perm / Texture", price: 180, minutes: 135, product: 32 }
  ];

  var services = JSON.parse(JSON.stringify(DEFAULT_SERVICES));

  var $ = function (id) { return document.getElementById(id); };

  function num(v, fallback) {
    var n = parseFloat(v);
    return isFinite(n) ? n : (fallback || 0);
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function money(n, dec) {
    if (!isFinite(n)) return "—";
    var d = dec === undefined ? 0 : dec;
    var sign = n < 0 ? "-" : "";
    return sign + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function pctf(n, dec) {
    if (!isFinite(n)) return "—";
    var d = dec === undefined ? 1 : dec;
    return n.toFixed(d) + "%";
  }

  /* ---------------- read inputs ---------------- */
  function state() {
    return {
      rent: Math.max(0, num($("rent").value, DEFAULTS.rent)),
      rentBasis: $("rentBasis").value,
      hours: clamp(num($("hours").value, DEFAULTS.hours), 0, 168),
      target: Math.max(0, num($("target").value, DEFAULTS.target)),
      targetBasis: $("targetBasis").value,
      backbar: clamp(num($("backbar").value, 0), 0, 80) / 100,
      card: clamp(num($("card").value, 0), 0, 15) / 100,
      tax: clamp(num($("tax").value, 0), 0, 60) / 100,
      ticket: Math.max(0, num($("ticket").value, 0))
    };
  }

  function model(s) {
    var rentWeekly = s.rentBasis === "weekly" ? s.rent : s.rent * 12 / 52;
    var targetWeekly = s.targetBasis === "weekly" ? s.target : s.target * 12 / 52;
    var keep = 1 - s.backbar - s.card - s.tax;
    var chairHour = s.hours > 0 ? rentWeekly / s.hours : NaN;
    var floorHour = s.hours > 0 ? targetWeekly / s.hours : NaN;
    var reqWeek = keep > 0 ? (rentWeekly + targetWeekly) / keep : NaN;
    var reqHour = s.hours > 0 ? reqWeek / s.hours : NaN;
    var breakEven = keep > 0 ? rentWeekly / keep : NaN;
    var clients = s.ticket > 0 ? reqWeek / s.ticket : NaN;
    var rentShare = reqWeek > 0 ? rentWeekly / reqWeek : NaN;
    return {
      rentWeekly: rentWeekly,
      targetWeekly: targetWeekly,
      keep: keep,
      chairHour: chairHour,
      floorHour: floorHour,
      reqWeek: reqWeek,
      reqMonth: reqWeek * 52 / 12,
      reqHour: reqHour,
      breakEven: breakEven,
      breakEvenHour: s.hours > 0 ? breakEven / s.hours : NaN,
      clients: clients,
      rentShare: rentShare
    };
  }

  /* ---------------- chair section ---------------- */
  function renderChair() {
    var s = state();
    var m = model(s);

    $("chairHour").innerHTML = (isFinite(m.chairHour) ? money(m.chairHour, 2) : "—") +
      '<span style="font-size:20px;font-family:var(--sans);color:var(--ink-3)"> / billable hour</span>';
    $("chairMinute").textContent = isFinite(m.chairHour)
      ? money(m.chairHour / 60, 2) + " per minute — before product, card fees or tax."
      : "Enter your billable hours to see the per-minute cost.";

    $("floorHour").textContent = money(m.floorHour, 2);
    $("reqWeek").textContent = money(m.reqWeek, 0);
    $("reqMonth").textContent = money(m.reqMonth, 0) + " per month";
    $("reqHour").textContent = money(m.reqHour, 0);
    $("clients").textContent = isFinite(m.clients) ? Math.ceil(m.clients).toString() : "—";
    $("clientsSub").textContent = s.ticket > 0
      ? "at " + money(s.ticket, 0) + " average ticket"
      : "add an average ticket";

    // verdict line
    var v = "";
    var chairPct = s.rent * (s.rentBasis === "weekly" ? 1 : 12 / 52) / m.reqWeek * 100;
    v = "<b>Break-even:</b> " + money(m.breakEven, 0) + " in sales per week (" +
        money(m.breakEvenHour, 0) + " per chair hour) just to cover rent. ";
    if (isFinite(m.rentShare)) {
      v += "<b>At your target, rent takes " + pctf(m.rentShare * 100, 1) + " of revenue.</b> ";
      if (m.rentShare > 0.25) {
        v += "That is high: every empty hour hurts twice, and one slow month pushes you under.";
      } else if (m.rentShare < 0.10) {
        v += "That is low — the chair is cheap relative to what it earns, which is where you want to be.";
      } else {
        v += "That is inside the 12–20% band most healthy rentals live in.";
      }
    }
    if (m.keep <= 0) {
      v = "<b>Check your percentages:</b> backbar, card fees and tax add up to 100% or more, so no revenue can cover rent.";
    }
    $("verdict").innerHTML = v;

    // math panel
    $("m1").textContent = money(m.rentWeekly, 2);
    $("m2").textContent = money(m.chairHour, 2);
    $("m3").textContent = money(m.floorHour, 2);
    $("m4").textContent = pctf(m.keep * 100, 1);
    $("m5").textContent = money(m.reqWeek, 0);
    $("m6").textContent = money(m.reqHour, 2);
    $("m7").textContent = money(m.breakEven, 0);
    $("m8").textContent = pctf(m.rentShare * 100, 1);

    $("legendChair").textContent = money(m.chairHour, 2) + "/hr";
    $("legendFloor").textContent = money(m.floorHour, 2) + "/hr";

    return { s: s, m: m };
  }

  /* ---------------- services ---------------- */
  function svcMath(svc, s, m) {
    var hours = Math.max(0, num(svc.minutes, 0)) / 60;
    var product = Number(svc.product);
    product = isFinite(product) && svc.product !== "" ? Math.max(0, product) : Math.max(0, num(svc.price, 0) * s.backbar);
    var price = Math.max(0, num(svc.price, 0));
    var chair = isFinite(m.chairHour) ? m.chairHour * hours : 0;
    var cardFee = price * s.card;
    var taxFee = price * s.tax;
    var profit = price - product - cardFee - taxFee - chair;
    var realHour = hours > 0 ? profit / hours : NaN;
    var margin = price > 0 ? profit / price : NaN;
    var floorPrice = (1 - s.card - s.tax) > 0
      ? ((isFinite(m.floorHour) ? m.floorHour : 0) * hours + product + chair) / (1 - s.card - s.tax)
      : NaN;

    var status = "bad", label = "Underpriced";
    if (!isFinite(realHour) || price === 0) { status = "bad"; label = "Check inputs"; }
    else {
      var ratio = m.floorHour > 0 ? realHour / m.floorHour : Infinity;
      if (margin < 0.15) { status = "bad"; label = "Underpriced"; }
      else if (ratio >= 1) { status = "good"; label = "Healthy"; }
      else if (ratio >= 0.6) { status = "warn"; label = "Tight"; }
      else { status = "bad"; label = "Underpriced"; }
    }
    return {
      hours: hours, product: product, price: price, chair: chair,
      cardFee: cardFee, taxFee: taxFee, profit: profit,
      realHour: realHour, margin: margin, floorPrice: floorPrice,
      status: status, label: label
    };
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function buildRows() {
    var body = $("svcBody");
    body.innerHTML = services.map(function (svc, i) {
      return '<tr data-i="' + i + '">' +
        '<td><div style="display:flex;align-items:center;gap:6px">' +
          '<input class="name" type="text" data-k="name" value="' + esc(svc.name) + '" aria-label="Service name">' +
          (services.length > 1 ? '<button type="button" class="btn ghost sm rm" data-rm="' + i + '" title="Remove service" aria-label="Remove ' + esc(svc.name) + '">×</button>' : '') +
        '</div></td>' +
        '<td class="num"><input type="number" min="0" step="5" data-k="price" value="' + svc.price + '" aria-label="Price"></td>' +
        '<td class="num"><input type="number" min="0" step="5" data-k="minutes" value="' + svc.minutes + '" aria-label="Minutes"></td>' +
        '<td class="num"><input type="number" min="0" step="1" data-k="product" value="' + svc.product + '" aria-label="Product cost"></td>' +
        '<td class="num" data-out="profit"></td>' +
        '<td class="num" data-out="hour"></td>' +
        '<td class="num" data-out="margin"></td>' +
        '<td data-out="status"></td>' +
        '<td class="num" data-out="floor"></td>' +
      '</tr>';
    }).join("");
  }

  // Recalculates the output cells in place so an input keeps keyboard focus while typing.
  function updateOuts(s, m) {
    services.forEach(function (svc, i) {
      var tr = document.querySelector('#svcBody tr[data-i="' + i + '"]');
      if (!tr) return;
      var r = svcMath(svc, s, m);
      var empty = !(num(svc.price, 0) > 0);
      tr.querySelector('[data-out="profit"]').textContent = empty ? "—" : money(r.profit, 2);
      var hourCell = tr.querySelector('[data-out="hour"]');
      hourCell.innerHTML = empty ? "—" : "<b>" + money(r.realHour, 2) + "</b>";
      tr.querySelector('[data-out="margin"]').textContent = empty ? "—" : pctf(r.margin * 100, 1);
      tr.querySelector('[data-out="status"]').innerHTML = empty
        ? '<span class="pill bad">Add a price</span>'
        : '<span class="pill ' + r.status + '">' + r.label + '</span>';
      tr.querySelector('[data-out="floor"]').textContent = money(r.floorPrice, 2);
    });

    // math panel follows the first row
    if (services.length) {
      var first = svcMath(services[0], s, m);
      $("s1").textContent = money(first.chair, 2);
      $("s2").textContent = money(first.cardFee, 2);
      $("s3").textContent = money(first.taxFee, 2);
      $("s4").textContent = money(first.product, 2);
      $("s5").textContent = money(first.profit, 2);
      $("s6").textContent = money(first.realHour, 2);
      $("s7").textContent = pctf(first.margin * 100, 1);
      $("s8").textContent = money(first.floorPrice, 2);
      var sum = document.querySelector("#svcMath summary");
      if (sum) sum.textContent = "Show the math for \u201c" + (services[0].name || "service 1") + "\u201d";
    }
  }

  function recalc() {
    var out = renderChair();
    updateOuts(out.s, out.m);
  }
  function update() {
    buildRows();
    recalc();
  }

  /* ---------------- events ---------------- */
  ["rent", "rentBasis", "hours", "target", "targetBasis", "backbar", "card", "tax", "ticket"].forEach(function (id) {
    var el = $(id);
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });

  $("svcBody").addEventListener("input", function (e) {
    var inp = e.target.closest("input");
    if (!inp) return;
    var tr = inp.closest("tr");
    var i = parseInt(tr.getAttribute("data-i"), 10);
    var k = inp.getAttribute("data-k");
    services[i][k] = inp.value;
    recalc();
  });

  $("svcBody").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-rm]");
    if (!btn) return;
    var i = parseInt(btn.getAttribute("data-rm"), 10);
    if (services.length > 1) {
      services.splice(i, 1);
      update();
    }
  });

  $("loadExample").addEventListener("click", function () {
    for (var k in DEFAULTS) { if ($(k)) $(k).value = DEFAULTS[k]; }
    services = JSON.parse(JSON.stringify(DEFAULT_SERVICES));
    update();
  });

  $("addSvc").addEventListener("click", function () {
    services.push({ name: "New service", price: 0, minutes: 60, product: 0 });
    update();
    var rows = document.querySelectorAll("#svcBody tr");
    var last = rows[rows.length - 1];
    if (last) { var inp = last.querySelector('input[data-k="name"]'); if (inp) { inp.focus(); inp.select(); } }
  });

  $("resetAll").addEventListener("click", function () {
    $("rent").value = 0;
    $("rentBasis").value = "weekly";
    $("hours").value = 30;
    $("target").value = 0;
    $("targetBasis").value = "monthly";
    $("backbar").value = 8;
    $("card").value = 2.9;
    $("tax").value = 20;
    $("ticket").value = 85;
    services = [{ name: "Haircut", price: 0, minutes: 45, product: 0 }];
    update();
  });

  // keep an emptied number field from staying blank
  $("svcBody").addEventListener("blur", function (e) {
    var inp = e.target;
    if (inp.tagName !== "INPUT" || inp.getAttribute("data-k") === "name") return;
    if (inp.value === "") {
      inp.value = "0";
      var tr = inp.closest("tr");
      var i = parseInt(tr.getAttribute("data-i"), 10);
      services[i][inp.getAttribute("data-k")] = "0";
      recalc();
    }
  }, true);

  // kit link
  if (KIT_URL) {
    var link = $("kitLink");
    link.href = KIT_URL;
    link.target = "_blank";
    link.rel = "noopener";
    var note = $("kit-note");
    if (note) note.textContent = "Secure checkout · instant download";
  }

  update();
})();
