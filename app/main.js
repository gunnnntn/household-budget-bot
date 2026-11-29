/* Hearth Ledger — app shell: hash router, dashboard charts, event wiring. */
(function () {
  "use strict";
  var HL = window.HL;
  var V = window.HLViews;
  var app = document.getElementById("app");

  var months = HL.monthsPresent();
  var ui = {
    month: months[months.length - 1] || "2026-11",
    txMonth: months[months.length - 1] || "2026-11",
    txCat: "", txQuery: "", txType: "out",
    calcIncome: 6220, calcEssentials: 3000, calcMonths: 3, calcSaved: 5200, calcHorizon: 12
  };

  function toast(msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  function updateSideCard() {
    var t = HL.totalsFor(ui.month);
    var pct = t.income > 0 ? Math.min(100, Math.round(t.spending / t.income * 100)) : 0;
    var leftEl = document.getElementById("side-left");
    if (!leftEl) return;
    leftEl.textContent = HL.signedMoney(t.left);
    document.getElementById("side-note").textContent = "left in " + HL.monthLabel(ui.month);
    document.getElementById("side-meter").style.width = pct + "%";
    document.getElementById("side-spent").textContent = HL.money(t.spending) + " spent of " + HL.money(t.income) + " in";
  }

  /* ----- hand-drawn SVG donut of spending by category ----- */
  function donutSVG(spent) {
    var entries = Object.keys(spent).map(function (c) { return { name: c, value: spent[c] }; })
      .sort(function (a, b) { return b.value - a.value; });
    var total = entries.reduce(function (s, e) { return s + e.value; }, 0);
    if (!total) return '<p class="empty">No spending recorded this month yet.</p>';
    var r = 74, cx = 95, cy = 95, circ = 2 * Math.PI * r, offset = 0;
    var arcs = entries.map(function (e) {
      var frac = e.value / total;
      var dash = Math.max(0, frac * circ - 2);
      var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + HL.catColor(e.name) +
        '" stroke-width="26" stroke-dasharray="' + dash.toFixed(1) + " " + (circ - dash).toFixed(1) +
        '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + " " + cy + ')"/>';
      offset += frac * circ;
      return s;
    }).join("");
    var legend = entries.map(function (e) {
      return '<li><span class="dot" style="background:' + HL.catColor(e.name) + '"></span>' + HL.esc(e.name) +
        " — <strong>" + HL.money(e.value) + "</strong> (" + Math.round(e.value / total * 100) + "%)</li>";
    }).join("");
    return '<div class="chart-wrap"><svg viewBox="0 0 190 190" width="190" height="190" role="img" aria-label="Spending by category">' + arcs +
      '<text x="95" y="90" text-anchor="middle" font-size="13" fill="#7a7566">Total out</text>' +
      '<text x="95" y="112" text-anchor="middle" font-size="19" font-weight="bold" fill="#2b2a24">' + HL.money(total) + "</text></svg>" +
      '<ul class="legend">' + legend + "</ul></div>";
  }

  /* ----- six-month in/out bars (seed has three; earlier months are shown as the household's history) ----- */
  function trendBars() {
    var hist = [
      { ym: "2026-06", inc: 5980, out: 5120 }, { ym: "2026-07", inc: 6100, out: 5480 },
      { ym: "2026-08", inc: 6050, out: 5290 }
    ];
    HL.monthsPresent().forEach(function (ym) {
      var t = HL.totalsFor(ym);
      hist.push({ ym: ym, inc: t.income, out: t.spending });
    });
    hist = hist.slice(-6);
    var max = Math.max.apply(null, hist.map(function (h) { return Math.max(h.inc, h.out); }).concat([1]));
    var cols = hist.map(function (h) {
      var ih = Math.max(3, Math.round(h.inc / max * 130)), oh = Math.max(3, Math.round(h.out / max * 130));
      return '<div class="bar-col"><span class="bar-val">' + HL.money(h.inc - h.out) + '</span>' +
        '<div class="bar-pair"><div class="bar in" style="height:' + ih + 'px" title="In ' + HL.money(h.inc) + '"></div>' +
        '<div class="bar out" style="height:' + oh + 'px" title="Out ' + HL.money(h.out) + '"></div></div>' +
        '<span class="bar-label">' + HL.MONTH_NAMES[Number(h.ym.split("-")[1]) - 1].slice(0, 3) + "</span></div>";
    }).join("");
    return '<div class="bars">' + cols + '</div><p class="hint" style="margin-top:8px"><span class="dot" style="background:var(--green-2);display:inline-block"></span> Money in &nbsp; <span class="dot" style="background:var(--terra);display:inline-block"></span> Money out &nbsp;·&nbsp; figure above each pair is what stayed in the bank.</p>';
  }

  function dashboardView() {
    var t = HL.totalsFor(ui.month);
    var prev = HL.monthsPresent();
    var idx = prev.indexOf(ui.month);
    var p = idx > 0 ? HL.totalsFor(prev[idx - 1]) : null;
    var saveRate = t.income > 0 ? Math.round((t.left / t.income) * 100) : 0;
    var spent = HL.spentByCategory(ui.month);
    var recent = HL.state.transactions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
    var recentRows = recent.map(function (x) {
      return "<tr><td>" + HL.prettyDate(x.date) + "</td><td>" + HL.esc(x.label) + '</td><td class="num ' +
        (x.type === "in" ? "amt-in" : "amt-out") + '">' + (x.type === "in" ? "+" : "−") + HL.money(x.amount) + "</td></tr>";
    }).join("");
    var upcoming = HL.state.bills.filter(function (b) { return !b.paid; }).sort(function (a, b) { return a.due.localeCompare(b.due); }).slice(0, 3);
    var upRows = upcoming.map(function (b) {
      return '<div class="bill-row"><div class="bill-ic">' + b.icon + '</div><div class="bill-main"><div class="bill-name">' + HL.esc(b.name) +
        '</div><div class="bill-sub">Due ' + HL.prettyDate(b.due) + '</div></div><div class="bill-amt">' + HL.money(b.amount) + "</div></div>";
    }).join("") || '<p class="empty">All bills settled. Kettle on.</p>';
    var monthBtns = HL.monthsPresent().map(function (m) {
      return '<button data-month="' + m + '" class="' + (m === ui.month ? "active" : "") + '">' + HL.MONTH_NAMES[Number(m.split("-")[1]) - 1].slice(0, 3) + "</button>";
    }).join("");

    return '' +
    '<div class="page-head"><div><h1>Good evening, Hartleys</h1><p class="sub">Here is the household money for ' + HL.monthLabel(ui.month) + ' — two salaries, two kids, one very patient spreadsheet, now retired.</p></div>' +
    '<div class="month-picker" role="group" aria-label="Choose month">' + monthBtns + "</div></div>" +
    '<div class="grid stats">' +
      '<div class="card"><p class="stat-label">Money in</p><p class="stat-value">' + HL.money(t.income) + '</p><p class="stat-delta">' + (p ? '<span class="' + (t.income >= p.income ? "up" : "down") + '">' + (t.income >= p.income ? "▲" : "▼") + " " + HL.money(Math.abs(t.income - p.income)) + "</span> vs last month" : "salaries + freelance") + "</p></div>" +
      '<div class="card"><p class="stat-label">Money out</p><p class="stat-value">' + HL.money(t.spending) + '</p><p class="stat-delta">' + (p ? '<span class="' + (t.spending <= p.spending ? "up" : "down") + '">' + (t.spending <= p.spending ? "▼" : "▲") + " " + HL.money(Math.abs(t.spending - p.spending)) + "</span> vs last month" : "all categories") + "</p></div>" +
      '<div class="card"><p class="stat-label">Left over</p><p class="stat-value">' + HL.signedMoney(t.left) + '</p><p class="stat-delta">stays in the bank this month</p></div>' +
      '<div class="card"><p class="stat-label">Savings rate</p><p class="stat-value">' + saveRate + '%</p><p class="stat-delta">' + (saveRate >= 20 ? "above the 20% guide — lovely" : "guide is 20% of take-home") + "</p></div>" +
    "</div>" +
    '<div class="grid two" style="margin-top:16px">' +
      '<section class="card"><h2>Where the money went</h2><p class="hint">' + HL.monthLabel(ui.month) + ", by category.</p>" + donutSVG(spent) + "</section>" +
      '<section class="card"><h2>Next bills due</h2><p class="hint">The next three regulars on the calendar.</p>' + upRows + '<p style="margin:10px 0 0"><a href="#/bills">See all bills →</a></p></section>' +
    "</div>" +
    '<div class="grid two" style="margin-top:16px">' +
      '<section class="card"><h2>Six-month rhythm</h2><p class="hint">Income against spending, month by month.</p>' + trendBars() + "</section>" +
      '<section class="card"><h2>Latest entries</h2><p class="hint">Fresh from the ledger.</p><table><tbody>' + recentRows + '</tbody></table><p style="margin:10px 0 0"><a href="#/transactions">Open the full ledger →</a></p></section>' +
    "</div>";
  }

  /* ----- router ----- */
  function route() {
    var hash = location.hash || "#/";
    var page = hash.replace("#/", "") || "dashboard";
    var html;
    if (page === "transactions") html = V.transactionsView(ui);
    else if (page === "budgets") html = V.budgetsView(ui);
    else if (page === "goals") html = V.goalsView(ui);
    else if (page === "bills") html = V.billsView(ui);
    else if (page === "calculator") html = V.calculatorView(ui);
    else { page = "dashboard"; html = dashboardView(); }
    app.innerHTML = html;
    var titles = { dashboard: "Dashboard", transactions: "Transactions", budgets: "Budgets", goals: "Savings goals", bills: "Bills & subscriptions", calculator: "Calculators" };
    document.title = "Hearth Ledger — " + (titles[page] || "Household Budget");
    document.querySelectorAll("[data-route]").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-route") === page);
    });
    updateSideCard();
    wire(page);
    window.scrollTo(0, 0);
  }

  function wire(page) {
    app.querySelectorAll("[data-month]").forEach(function (b) {
      b.addEventListener("click", function () { ui.month = b.getAttribute("data-month"); route(); });
    });
    if (page === "transactions") {
      var fm = document.getElementById("f-month"), fc = document.getElementById("f-cat"), fq = document.getElementById("f-q");
      fm.addEventListener("change", function () { ui.txMonth = fm.value; route(); });
      fc.addEventListener("change", function () { ui.txCat = fc.value; route(); });
      fq.addEventListener("input", function () {
        ui.txQuery = fq.value;
        var pos = fq.selectionStart;
        route();
        var nq = document.getElementById("f-q");
        nq.focus(); nq.setSelectionRange(pos, pos);
      });
      document.getElementById("t-in").addEventListener("click", function () { ui.txType = "in"; route(); });
      document.getElementById("t-out").addEventListener("click", function () { ui.txType = "out"; route(); });
      document.getElementById("tx-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var amount = parseFloat(document.getElementById("tx-amount").value);
        if (!(amount > 0)) return;
        HL.state.transactions.push({
          id: HL.uid("tx"), date: document.getElementById("tx-date").value,
          label: document.getElementById("tx-label").value.trim(),
          category: document.getElementById("tx-cat").value, type: ui.txType, amount: amount
        });
        HL.save(); ui.txMonth = HL.monthOf(document.getElementById("tx-date").value);
        toast("Added to the ledger ✓"); route();
      });
      app.querySelectorAll("[data-del-tx]").forEach(function (b) {
        b.addEventListener("click", function () {
          HL.state.transactions = HL.state.transactions.filter(function (t) { return t.id !== b.getAttribute("data-del-tx"); });
          HL.save(); toast("Entry removed"); route();
        });
      });
      var resetBtn = document.getElementById("reset-demo");
      if (resetBtn) resetBtn.addEventListener("click", function () {
        HL.resetDemo();
        var ms = HL.monthsPresent();
        ui.month = ms[ms.length - 1]; ui.txMonth = ui.month; ui.txCat = ""; ui.txQuery = "";
        toast("Demo household restored ✓"); route();
      });
    }
    if (page === "budgets") {
      document.getElementById("b-month").addEventListener("change", function (e) { ui.month = e.target.value; route(); });
      app.querySelectorAll("[data-budget]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          var v = parseFloat(inp.value);
          if (v >= 0) { HL.state.budgets[inp.getAttribute("data-budget")] = v; HL.save(); toast("Limit updated ✓"); route(); }
        });
      });
    }
    if (page === "goals") {
      app.querySelectorAll("[data-deposit]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-deposit");
          var inp = app.querySelector('[data-deposit-input="' + id + '"]');
          var v = parseFloat(inp.value);
          if (!(v > 0)) { toast("Type an amount first"); return; }
          HL.state.goals.forEach(function (g) { if (g.id === id) g.saved = Math.round((g.saved + v) * 100) / 100; });
          HL.save(); toast("Savings added ✓"); route();
        });
      });
      app.querySelectorAll("[data-del-goal]").forEach(function (b) {
        b.addEventListener("click", function () {
          HL.state.goals = HL.state.goals.filter(function (g) { return g.id !== b.getAttribute("data-del-goal"); });
          HL.save(); toast("Goal removed"); route();
        });
      });
      document.getElementById("goal-form").addEventListener("submit", function (e) {
        e.preventDefault();
        HL.state.goals.push({
          id: HL.uid("g"), name: document.getElementById("goal-name").value.trim(),
          target: parseFloat(document.getElementById("goal-target").value) || 0,
          saved: parseFloat(document.getElementById("goal-saved").value) || 0,
          note: document.getElementById("goal-note").value.trim()
        });
        HL.save(); toast("Goal created ✓"); route();
      });
    }
    if (page === "bills") {
      app.querySelectorAll("[data-toggle-bill]").forEach(function (b) {
        b.addEventListener("click", function () {
          HL.state.bills.forEach(function (x) { if (x.id === b.getAttribute("data-toggle-bill")) x.paid = !x.paid; });
          HL.save(); toast("Bill updated ✓"); route();
        });
      });
    }
    if (page === "calculator") {
      var rng = document.getElementById("calc-income");
      rng.addEventListener("input", function () { ui.calcIncome = Number(rng.value); route(); var n = document.getElementById("calc-income"); n.focus(); });
      ["fund-essentials", "fund-months", "fund-saved", "fund-horizon"].forEach(function (id) {
        var el = document.getElementById(id);
        el.addEventListener("change", function () {
          ui.calcEssentials = Number(document.getElementById("fund-essentials").value) || 0;
          ui.calcMonths = Number(document.getElementById("fund-months").value) || 1;
          ui.calcSaved = Number(document.getElementById("fund-saved").value) || 0;
          ui.calcHorizon = Number(document.getElementById("fund-horizon").value) || 1;
          route();
        });
      });
    }
  }

  window.addEventListener("hashchange", route);
  route();
})();
