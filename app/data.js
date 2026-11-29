/* Hearth Ledger — data layer: seed household, localStorage store, money helpers. */
(function () {
  "use strict";

  var CATEGORIES = [
    { name: "Housing", color: "#2f5d3a" },
    { name: "Groceries", color: "#7a9e43" },
    { name: "Utilities", color: "#d9a441" },
    { name: "Transport", color: "#4a7d9e" },
    { name: "Dining out", color: "#c25e3a" },
    { name: "Health", color: "#9e5a7d" },
    { name: "Kids & school", color: "#5a8a7d" },
    { name: "Fun & gifts", color: "#b07d4f" },
    { name: "Savings", color: "#6b7f59" },
    { name: "Income", color: "#3d7a52" }
  ];

  function catColor(name) {
    for (var i = 0; i < CATEGORIES.length; i++) if (CATEGORIES[i].name === name) return CATEGORIES[i].color;
    return "#8a8574";
  }

  /* Three months of a believable household ledger: Sep–Nov 2026.
     Amounts in dollars; type "in" = money in, "out" = money out. */
  function seedTransactions() {
    var rows = [
      // September
      ["2026-09-01", "Maya's salary — Northwind Studio", "Income", "in", 3240],
      ["2026-09-01", "Daniel's salary — City Transit", "Income", "in", 2980],
      ["2026-09-02", "Rent — Maple Court 2B", "Housing", "out", 1650],
      ["2026-09-03", "Weekly groceries — FreshMart", "Groceries", "out", 186.40],
      ["2026-09-05", "Electricity bill", "Utilities", "out", 94.20],
      ["2026-09-06", "Fuel for the hatchback", "Transport", "out", 58.00],
      ["2026-09-08", "School supplies for Leo", "Kids & school", "out", 74.50],
      ["2026-09-10", "Weekly groceries — FreshMart", "Groceries", "out", 201.15],
      ["2026-09-12", "Dinner with Sam & Priya", "Dining out", "out", 86.00],
      ["2026-09-14", "Internet — home fibre", "Utilities", "out", 59.99],
      ["2026-09-15", "Freelance illustration — cafe menu", "Income", "in", 420],
      ["2026-09-16", "Pharmacy — inhaler refill", "Health", "out", 32.75],
      ["2026-09-17", "Weekly groceries — FreshMart", "Groceries", "out", 178.90],
      ["2026-09-19", "Bus passes (family)", "Transport", "out", 96.00],
      ["2026-09-21", "Birthday gift for Grandma Rose", "Fun & gifts", "out", 45.00],
      ["2026-09-24", "Weekly groceries — FreshMart", "Groceries", "out", 195.30],
      ["2026-09-26", "Transfer to emergency fund", "Savings", "out", 400],
      ["2026-09-28", "Water & sewer", "Utilities", "out", 47.60],
      // October
      ["2026-10-01", "Maya's salary — Northwind Studio", "Income", "in", 3240],
      ["2026-10-01", "Daniel's salary — City Transit", "Income", "in", 2980],
      ["2026-10-02", "Rent — Maple Court 2B", "Housing", "out", 1650],
      ["2026-10-03", "Weekly groceries — FreshMart", "Groceries", "out", 212.60],
      ["2026-10-05", "Electricity bill", "Utilities", "out", 88.40],
      ["2026-10-07", "Car service — brakes", "Transport", "out", 240.00],
      ["2026-10-09", "Weekly groceries — FreshMart", "Groceries", "out", 189.25],
      ["2026-10-11", "Pizza night at home", "Dining out", "out", 38.50],
      ["2026-10-13", "Internet — home fibre", "Utilities", "out", 59.99],
      ["2026-10-15", "Freelance illustration — book cover", "Income", "in", 650],
      ["2026-10-16", "Dentist check-up (Maya)", "Health", "out", 120.00],
      ["2026-10-17", "Weekly groceries — FreshMart", "Groceries", "out", 205.80],
      ["2026-10-19", "Fuel for the hatchback", "Transport", "out", 62.00],
      ["2026-10-21", "School field trip fee", "Kids & school", "out", 25.00],
      ["2026-10-23", "Weekly groceries — FreshMart", "Groceries", "out", 193.45],
      ["2026-10-25", "Streaming + music subscriptions", "Fun & gifts", "out", 27.98],
      ["2026-10-27", "Transfer to emergency fund", "Savings", "out", 400],
      ["2026-10-29", "Water & sewer", "Utilities", "out", 49.10],
      ["2026-10-30", "Halloween costumes (Leo & June)", "Kids & school", "out", 56.00],
      // November (current month, in progress)
      ["2026-11-01", "Maya's salary — Northwind Studio", "Income", "in", 3240],
      ["2026-11-01", "Daniel's salary — City Transit", "Income", "in", 2980],
      ["2026-11-02", "Rent — Maple Court 2B", "Housing", "out", 1650],
      ["2026-11-03", "Weekly groceries — FreshMart", "Groceries", "out", 198.75],
      ["2026-11-05", "Electricity bill", "Utilities", "out", 102.30],
      ["2026-11-06", "Fuel for the hatchback", "Transport", "out", 55.00],
      ["2026-11-08", "Weekly groceries — FreshMart", "Groceries", "out", 187.20],
      ["2026-11-10", "Brunch with the neighbours", "Dining out", "out", 54.00],
      ["2026-11-12", "Internet — home fibre", "Utilities", "out", 59.99],
      ["2026-11-14", "Freelance illustration — poster set", "Income", "in", 380],
      ["2026-11-15", "Weekly groceries — FreshMart", "Groceries", "out", 210.40],
      ["2026-11-17", "Winter coats for Leo & June", "Kids & school", "out", 118.00],
      ["2026-11-19", "Bus passes (family)", "Transport", "out", 96.00],
      ["2026-11-21", "Weekly groceries — FreshMart", "Groceries", "out", 176.85],
      ["2026-11-22", "Pharmacy — vitamins & cold care", "Health", "out", 28.40],
      ["2026-11-24", "Book club & coffee", "Fun & gifts", "out", 19.50],
      ["2026-11-26", "Transfer to emergency fund", "Savings", "out", 400],
      ["2026-11-27", "Weekly groceries — FreshMart", "Groceries", "out", 164.10]
    ];
    return rows.map(function (r, i) {
      return { id: "seed-" + i, date: r[0], label: r[1], category: r[2], type: r[3], amount: r[4] };
    });
  }

  function seedState() {
    return {
      transactions: seedTransactions(),
      budgets: {
        "Housing": 1700, "Groceries": 850, "Utilities": 280, "Transport": 260,
        "Dining out": 160, "Health": 150, "Kids & school": 220, "Fun & gifts": 120, "Savings": 400
      },
      goals: [
        { id: "g1", name: "Emergency fund (3 months)", target: 9000, saved: 5200, note: "Covers rent, food and bills if work dries up." },
        { id: "g2", name: "Summer trip to the coast", target: 2400, saved: 860, note: "Five nights, train fares and a cottage." },
        { id: "g3", name: "New washing machine", target: 750, saved: 610, note: "The old one rattles like a drum kit." }
      ],
      bills: [
        { id: "b1", name: "Rent — Maple Court 2B", icon: "⌂", amount: 1650, due: "2026-12-02", cycle: "Monthly", paid: false },
        { id: "b2", name: "Electricity", icon: "ϟ", amount: 96, due: "2026-12-05", cycle: "Monthly", paid: false },
        { id: "b3", name: "Home internet (fibre)", icon: "≋", amount: 59.99, due: "2026-12-12", cycle: "Monthly", paid: false },
        { id: "b4", name: "Phone plans ×2", icon: "✆", amount: 74, due: "2026-12-08", cycle: "Monthly", paid: true },
        { id: "b5", name: "Streaming & music", icon: "♪", amount: 27.98, due: "2026-12-15", cycle: "Monthly", paid: false },
        { id: "b6", name: "Car insurance", icon: "▣", amount: 142, due: "2026-12-18", cycle: "Monthly", paid: false },
        { id: "b7", name: "Water & sewer", icon: "≈", amount: 48, due: "2026-12-20", cycle: "Monthly", paid: false }
      ]
    };
  }

  var KEY = "hearth-ledger-v1";
  var state;
  try {
    var raw = localStorage.getItem(KEY);
    state = raw ? JSON.parse(raw) : seedState();
    if (!state || !state.transactions) state = seedState();
  } catch (e) { state = seedState(); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
  }
  save();

  function money(n) {
    var v = Math.round(Math.abs(n) * 100) / 100;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  function signedMoney(n) { return (n < 0 ? "−" : "") + money(n); }
  function monthOf(dateStr) { return dateStr.slice(0, 7); }
  var MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  function monthLabel(ym) {
    var p = ym.split("-");
    return MONTH_NAMES[Number(p[1]) - 1] + " " + p[0];
  }
  function prettyDate(dateStr) {
    var p = dateStr.split("-");
    return Number(p[2]) + " " + MONTH_NAMES[Number(p[1]) - 1].slice(0, 3) + " " + p[0];
  }
  function monthsPresent() {
    var seen = {};
    state.transactions.forEach(function (t) { seen[monthOf(t.date)] = true; });
    return Object.keys(seen).sort();
  }
  function totalsFor(ym) {
    var inc = 0, out = 0;
    state.transactions.forEach(function (t) {
      if (monthOf(t.date) !== ym) return;
      if (t.type === "in") inc += t.amount; else out += t.amount;
    });
    return { income: inc, spending: out, left: inc - out };
  }
  function spentByCategory(ym) {
    var map = {};
    state.transactions.forEach(function (t) {
      if (t.type !== "out" || monthOf(t.date) !== ym) return;
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return map;
  }
  function uid(prefix) { return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36); }
  function totalSavedInGoals() {
    return state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  }
  function resetDemo() {
    var fresh = seedState();
    state.transactions = fresh.transactions;
    state.budgets = fresh.budgets;
    state.goals = fresh.goals;
    state.bills = fresh.bills;
    save();
    return state;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.HL = {
    CATEGORIES: CATEGORIES, catColor: catColor, state: state, save: save,
    money: money, signedMoney: signedMoney, monthOf: monthOf, monthLabel: monthLabel,
    prettyDate: prettyDate, monthsPresent: monthsPresent, totalsFor: totalsFor,
    spentByCategory: spentByCategory, uid: uid, esc: esc, MONTH_NAMES: MONTH_NAMES,
    totalSavedInGoals: totalSavedInGoals, resetDemo: resetDemo
  };
})();
