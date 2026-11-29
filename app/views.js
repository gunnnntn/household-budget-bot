/* Hearth Ledger — page views: transactions, budgets, goals, bills, calculators.
   Each view returns HTML; main.js wires events after render. */
(function () {
  "use strict";
  var HL = window.HL;

  function categoryOptions(selected, includeAll) {
    var h = includeAll ? '<option value="">All categories</option>' : "";
    HL.CATEGORIES.forEach(function (c) {
      h += '<option value="' + HL.esc(c.name) + '"' + (c.name === selected ? " selected" : "") + ">" + HL.esc(c.name) + "</option>";
    });
    return h;
  }
  function monthOptions(selected) {
    return HL.monthsPresent().map(function (m) {
      return '<option value="' + m + '"' + (m === selected ? " selected" : "") + ">" + HL.monthLabel(m) + "</option>";
    }).join("");
  }

  /* ---------------- Transactions ---------------- */
  function transactionsView(ui) {
    var rows = HL.state.transactions.filter(function (t) {
      if (ui.txMonth && HL.monthOf(t.date) !== ui.txMonth) return false;
      if (ui.txCat && t.category !== ui.txCat) return false;
      if (ui.txQuery && t.label.toLowerCase().indexOf(ui.txQuery.toLowerCase()) === -1) return false;
      return true;
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });

    var sumIn = 0, sumOut = 0;
    rows.forEach(function (t) { if (t.type === "in") sumIn += t.amount; else sumOut += t.amount; });

    var body = rows.length ? rows.map(function (t) {
      return "<tr><td>" + HL.prettyDate(t.date) + '</td><td>' + HL.esc(t.label) +
        '</td><td class="hide-sm"><span class="chip" style="background:' + HL.catColor(t.category) + '22;color:' + HL.catColor(t.category) + '">' + HL.esc(t.category) + "</span></td>" +
        '<td class="num ' + (t.type === "in" ? "amt-in" : "amt-out") + '">' + (t.type === "in" ? "+" : "−") + HL.money(t.amount) + "</td>" +
        '<td class="row-actions"><button class="icon-btn" data-del-tx="' + t.id + '" title="Delete this entry" aria-label="Delete">✕</button></td></tr>';
    }).join("") : '<tr><td colspan="5" class="empty">No entries match those filters. Try clearing the search.</td></tr>';

    return '' +
    '<div class="page-head"><div><h1>Transactions</h1><p class="sub">Every dollar in and out, newest first. Add an entry and the totals update straight away.</p></div></div>' +
    '<div class="grid two">' +
      '<section class="card"><h2>Ledger</h2>' +
        '<div class="filters">' +
          '<select id="f-month" aria-label="Month">' + monthOptions(ui.txMonth) + "</select>" +
          '<select id="f-cat" aria-label="Category">' + categoryOptions(ui.txCat, true) + "</select>" +
          '<input id="f-q" type="search" placeholder="Search entries…" value="' + HL.esc(ui.txQuery) + '" aria-label="Search">' +
        "</div>" +
        "<table><thead><tr><th>Date</th><th>Entry</th><th class='hide-sm'>Category</th><th class='num'>Amount</th><th></th></tr></thead><tbody>" + body + "</tbody></table>" +
        '<p class="hint" style="margin-top:12px">Showing <strong>' + rows.length + "</strong> entries · In <strong class='amt-in'>" + HL.money(sumIn) + "</strong> · Out <strong>" + HL.money(sumOut) + "</strong> · Net <strong>" + HL.signedMoney(sumIn - sumOut) + "</strong></p>" +
      "</section>" +
      '<section class="card"><h2>Add an entry</h2><p class="hint">Payday, the weekly shop, a surprise bill — write it down while it is fresh.</p>' +
        '<div class="toggle" role="group" aria-label="Money in or out">' +
          '<button type="button" id="t-out" class="' + (ui.txType === "out" ? "on-out" : "") + '">Money out</button>' +
          '<button type="button" id="t-in" class="' + (ui.txType === "in" ? "on-in" : "") + '">Money in</button>' +
        "</div>" +
        '<form id="tx-form" class="form-grid" style="margin-top:12px">' +
          '<label class="full">What was it?<input id="tx-label" required placeholder="e.g. Weekly groceries — FreshMart"></label>' +
          '<label>Amount ($)<input id="tx-amount" required type="number" min="0.01" step="0.01" placeholder="0.00"></label>' +
          '<label>Date<input id="tx-date" required type="date" value="2026-11-29"></label>' +
          '<label class="full">Category<select id="tx-cat">' + categoryOptions(ui.txType === "in" ? "Income" : "Groceries", false) + "</select></label>" +
          '<button class="btn primary full" type="submit">Add to the ledger</button>' +
        "</form>" +
        '<h3 style="margin-top:22px">Quick tips</h3>' +
        '<p class="hint">• Log spending the same day — small leaks hide in “I’ll remember it later”.<br>• One category per entry keeps the budget bars honest.<br>• Savings transfers count as money out here, and grow your goals on the Goals page.</p>' +
        '<p style="margin-top:14px"><button class="btn small" id="reset-demo" type="button">Reset the demo household</button></p>' +
        '<p class="hint">Resetting restores the Hartleys’ original three months and clears your edits in this browser.</p>' +
      "</section>" +
    "</div>";
  }

  /* ---------------- Budgets ---------------- */
  function budgetsView(ui) {
    var spent = HL.spentByCategory(ui.month);
    var rows = Object.keys(HL.state.budgets).map(function (cat) {
      var limit = HL.state.budgets[cat];
      var used = spent[cat] || 0;
      var pct = limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0;
      var state = used > limit ? "over" : pct >= 80 ? "warn" : "";
      var chip = used > limit
        ? '<span class="chip over">Over by ' + HL.money(used - limit) + "</span>"
        : pct >= 80 ? '<span class="chip warn">Nearly there — ' + HL.money(limit - used) + " left</span>"
        : '<span class="chip">' + HL.money(limit - used) + " left</span>";
      return '<div class="budget-row"><div class="budget-top"><span class="budget-name">' + HL.esc(cat) + '</span>' +
        '<span class="budget-nums">' + HL.money(used) + " of " + HL.money(limit) + " · " + pct + "%</span>" + chip + "</div>" +
        '<div class="progress"><div class="progress-fill ' + state + '" style="width:' + pct + '%;background:' + (state ? "" : HL.catColor(cat)) + '"></div></div>' +
        '<label class="budget-nums">Monthly limit $ <input type="number" min="0" step="10" value="' + limit + '" data-budget="' + HL.esc(cat) + '" style="width:90px;font:inherit;padding:4px 8px;border:1px solid var(--line);border-radius:8px"></label></div>';
    }).join("");

    var totalLimit = Object.keys(HL.state.budgets).reduce(function (s, c) { return s + HL.state.budgets[c]; }, 0);
    var totalSpent = Object.keys(spent).reduce(function (s, c) { return s + spent[c]; }, 0);

    return '' +
    '<div class="page-head"><div><h1>Budgets</h1><p class="sub">A monthly limit for each part of household life. Bars turn amber near the line and red past it.</p></div>' +
    '<div class="month-picker"><select id="b-month" aria-label="Month">' + monthOptions(ui.month) + "</select></div></div>" +
    '<div class="grid stats" style="margin-bottom:16px">' +
      '<div class="card"><p class="stat-label">Planned spending</p><p class="stat-value">' + HL.money(totalLimit) + '</p><p class="stat-delta">across ' + Object.keys(HL.state.budgets).length + " categories</p></div>" +
      '<div class="card"><p class="stat-label">Spent so far</p><p class="stat-value">' + HL.money(totalSpent) + '</p><p class="stat-delta">' + (totalLimit ? Math.round(totalSpent / totalLimit * 100) : 0) + '% of plan in ' + HL.monthLabel(ui.month) + "</p></div>" +
      '<div class="card"><p class="stat-label">Still to spend</p><p class="stat-value">' + HL.money(Math.max(0, totalLimit - totalSpent)) + '</p><p class="stat-delta">before the plan runs out</p></div>' +
      '<div class="card"><p class="stat-label">Categories over</p><p class="stat-value">' + Object.keys(HL.state.budgets).filter(function (c) { return (spent[c] || 0) > HL.state.budgets[c]; }).length + '</p><p class="stat-delta">need a look this month</p></div>' +
    "</div>" +
    '<section class="card"><h2>Category limits — ' + HL.monthLabel(ui.month) + '</h2><p class="hint">Change a limit and the bar re-judges instantly. Limits are saved in this browser.</p>' + rows + "</section>";
  }

  /* ---------------- Goals ---------------- */
  function goalsView() {
    var cards = HL.state.goals.map(function (g) {
      var pct = g.target > 0 ? Math.min(100, Math.round(g.saved / g.target * 100)) : 0;
      var left = Math.max(0, g.target - g.saved);
      return '<section class="card"><h3>' + HL.esc(g.name) + '</h3><p class="goal-meta">' + HL.esc(g.note) + '</p>' +
        '<p class="goal-amount">' + HL.money(g.saved) + ' <span style="font-size:14px;color:var(--muted)">of ' + HL.money(g.target) + "</span></p>" +
        '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<p class="goal-meta">' + pct + "% there" + (left > 0 ? " · " + HL.money(left) + " to go" : " · goal reached 🎉") + "</p>" +
        '<div class="deposit"><input type="number" min="1" step="1" placeholder="Add $…" data-deposit-input="' + g.id + '" aria-label="Amount to add"><button class="btn primary small" data-deposit="' + g.id + '">Add savings</button></div>' +
        '<p style="margin:8px 0 0"><button class="btn small danger" data-del-goal="' + g.id + '">Remove goal</button></p></section>';
    }).join("");

    var totalSaved = HL.state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
    var totalTarget = HL.state.goals.reduce(function (s, g) { return s + g.target; }, 0);

    return '' +
    '<div class="page-head"><div><h1>Savings goals</h1><p class="sub">Name the thing, set the number, feed it a little every payday.</p></div></div>' +
    '<div class="grid stats" style="margin-bottom:16px">' +
      '<div class="card"><p class="stat-label">Saved in goals</p><p class="stat-value">' + HL.money(totalSaved) + '</p><p class="stat-delta">across ' + HL.state.goals.length + " goals</p></div>" +
      '<div class="card"><p class="stat-label">Combined target</p><p class="stat-value">' + HL.money(totalTarget) + '</p><p class="stat-delta">' + (totalTarget ? Math.round(totalSaved / totalTarget * 100) : 0) + "% funded</p></div>" +
      '<div class="card"><p class="stat-label">Emergency cover</p><p class="stat-value">' + (HL.state.goals[0] ? Math.round(HL.state.goals[0].saved / 3000 * 10) / 10 : 0) + ' mo</p><p class="stat-delta">of core bills, roughly</p></div>' +
      '<div class="card"><p class="stat-label">This month’s transfer</p><p class="stat-value">$400</p><p class="stat-delta">to the emergency fund</p></div>' +
    "</div>" +
    '<div class="grid three">' + cards + "</div>" +
    '<section class="card" style="margin-top:16px"><h2>Start a new goal</h2><p class="hint">A holiday, a repair, a deposit — if it has a price, it can have a plan.</p>' +
    '<form id="goal-form" class="form-grid">' +
      '<label>Goal name<input id="goal-name" required placeholder="e.g. Bikes for the kids"></label>' +
      '<label>Target ($)<input id="goal-target" required type="number" min="1" step="1" placeholder="1000"></label>' +
      '<label>Already saved ($)<input id="goal-saved" type="number" min="0" step="1" value="0"></label>' +
      '<label>Note<input id="goal-note" placeholder="Why this matters"></label>' +
      '<button class="btn primary full" type="submit">Create goal</button></form></section>';
  }

  /* ---------------- Bills ---------------- */
  function billsView() {
    var today = "2026-11-29";
    var rows = HL.state.bills.slice().sort(function (a, b) { return a.due.localeCompare(b.due); }).map(function (b) {
      var days = Math.round((new Date(b.due + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000);
      var when = b.paid ? "Paid ✓" : days < 0 ? Math.abs(days) + " days overdue" : days === 0 ? "Due today" : "Due in " + days + " days";
      return '<div class="bill-row"><div class="bill-ic" aria-hidden="true">' + b.icon + '</div>' +
        '<div class="bill-main"><div class="bill-name">' + HL.esc(b.name) + '</div>' +
        '<div class="bill-sub">' + HL.esc(b.cycle) + " · " + HL.prettyDate(b.due) + ' · <span class="' + (!b.paid && days <= 7 ? "due-soon" : "") + '">' + when + "</span></div></div>" +
        '<div class="bill-amt">' + HL.money(b.amount) + "</div>" +
        '<button class="btn small' + (b.paid ? "" : " primary") + '" data-toggle-bill="' + b.id + '">' + (b.paid ? "Undo" : "Mark paid") + "</button></div>";
    }).join("");

    var unpaid = HL.state.bills.filter(function (b) { return !b.paid; });
    var unpaidTotal = unpaid.reduce(function (s, b) { return s + b.amount; }, 0);
    var subs = HL.state.bills.filter(function (b) { return /streaming|internet|phone/i.test(b.name); });
    var subsTotal = subs.reduce(function (s, b) { return s + b.amount; }, 0);

    return '' +
    '<div class="page-head"><div><h1>Bills &amp; subscriptions</h1><p class="sub">The regulars, in due-date order. Tick them off as they clear so nothing sneaks up.</p></div></div>' +
    '<div class="grid stats" style="margin-bottom:16px">' +
      '<div class="card"><p class="stat-label">Still to pay</p><p class="stat-value">' + HL.money(unpaidTotal) + '</p><p class="stat-delta">' + unpaid.length + " bills coming up</p></div>" +
      '<div class="card"><p class="stat-label">Subscriptions</p><p class="stat-value">' + HL.money(subsTotal) + '</p><p class="stat-delta">per month, all-in</p></div>' +
      '<div class="card"><p class="stat-label">Next due</p><p class="stat-value" style="font-size:20px">' + (unpaid.length ? HL.esc(unpaid.slice().sort(function (a, b) { return a.due.localeCompare(b.due); })[0].name.split(" — ")[0]) : "All clear") + '</p><p class="stat-delta">' + (unpaid.length ? HL.prettyDate(unpaid.slice().sort(function (a, b) { return a.due.localeCompare(b.due); })[0].due) : "nothing outstanding") + "</p></div>" +
      '<div class="card"><p class="stat-label">Paid this cycle</p><p class="stat-value">' + HL.state.bills.filter(function (b) { return b.paid; }).length + " / " + HL.state.bills.length + '</p><p class="stat-delta">bills settled</p></div>' +
    "</div>" +
    '<section class="card"><h2>Coming up</h2><p class="hint">“Mark paid” moves a bill to settled; “Undo” brings it back. Amounts are the usual monthly figures.</p>' + rows + "</section>";
  }

  /* ---------------- Calculators ---------------- */
  function calculatorView(ui) {
    var income = ui.calcIncome;
    var needs = Math.round(income * 0.5), wants = Math.round(income * 0.3), save = Math.round(income * 0.2);
    var essentials = ui.calcEssentials, months = ui.calcMonths;
    var fund = essentials * months;
    var perMonth = Math.max(0, Math.round((fund - ui.calcSaved) / Math.max(1, ui.calcHorizon)));

    return '' +
    '<div class="page-head"><div><h1>Calculators</h1><p class="sub">Two kitchen-table rules that do most of the work: split the pay, then size the safety net.</p></div></div>' +
    '<div class="grid two">' +
      '<section class="card"><h2>The 50 / 30 / 20 split</h2><p class="hint">Half of take-home pay for needs, a third for wants, a fifth for future-you. Drag to your pay and see the buckets.</p>' +
        '<label style="font-weight:600">Monthly take-home pay: <span id="calc-income-label">' + HL.money(income) + '</span></label>' +
        '<input id="calc-income" type="range" min="1500" max="12000" step="50" value="' + income + '">' +
        '<div class="split-bar"><div style="background:var(--green);width:50%">Needs 50%</div><div style="background:var(--gold);width:30%">Wants 30%</div><div style="background:var(--terra);width:20%">Save 20%</div></div>' +
        '<table><tbody>' +
          "<tr><td>Needs — rent, food, bills, transport</td><td class='num'><strong>" + HL.money(needs) + "</strong></td></tr>" +
          "<tr><td>Wants — eating out, fun, upgrades</td><td class='num'><strong>" + HL.money(wants) + "</strong></td></tr>" +
          "<tr><td>Savings &amp; extra debt payments</td><td class='num'><strong>" + HL.money(save) + "</strong></td></tr>" +
        "</tbody></table>" +
        '<div class="calc-out">At this pay, a year of the 20% bucket builds <span class="big">' + HL.money(save * 12) + "</span> — before any interest.</div>" +
      "</section>" +
      '<section class="card"><h2>Emergency fund planner</h2><p class="hint">How big should the cushion be, and what does it take each month to get there?</p>' +
        '<form class="form-grid" id="fund-form">' +
          '<label>Core monthly essentials ($)<input id="fund-essentials" type="number" min="0" step="10" value="' + essentials + '"></label>' +
          '<label>Months of cover<input id="fund-months" type="number" min="1" max="12" step="1" value="' + months + '"></label>' +
          '<label>Already saved ($)<input id="fund-saved" type="number" min="0" step="10" value="' + ui.calcSaved + '"></label>' +
          '<label>Reach it in (months)<input id="fund-horizon" type="number" min="1" max="60" step="1" value="' + ui.calcHorizon + '"></label>' +
        "</form>" +
        '<div class="calc-out"><p style="margin:0">Your target cushion is <span class="big">' + HL.money(fund) + "</span></p>" +
        '<p style="margin:6px 0 0">Set aside <strong>' + HL.money(perMonth) + " a month</strong> for " + ui.calcHorizon + " months and you are covered. " +
        (perMonth === 0 ? "You are already there — nicely done." : "That is about " + HL.money(Math.round(perMonth / 4.33)) + " a week.") + "</p></div>" +
        '<p class="hint" style="margin-top:12px">Rule of thumb: 3 months for two incomes, 6 for one, more if work is seasonal. Keep it in an easy-access savings account, not invested.</p>' +
      "</section>" +
    "</div>";
  }

  window.HLViews = {
    transactionsView: transactionsView, budgetsView: budgetsView,
    goalsView: goalsView, billsView: billsView, calculatorView: calculatorView
  };
})();
