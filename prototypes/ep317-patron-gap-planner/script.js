(function () {
  "use strict";

  var TIER_NAMES = ["Friend", "Partner", "Patron", "Benefactor"];

  var gapEl = document.getElementById("gap");
  var headcountEl = document.getElementById("headcount");
  var labnameEl = document.getElementById("labname");
  var conversionEl = document.getElementById("conversion");
  var conversionOut = document.getElementById("conversionOut");
  var resultsBody = document.getElementById("resultsBody");
  var noTiersNote = document.getElementById("noTiersNote");
  var calGrid = document.getElementById("calGrid");
  var copyBtn = document.getElementById("copyBtn");
  var copyFeedback = document.getElementById("copyFeedback");

  var tierInputs = [1, 2, 3, 4].map(function (n) {
    return document.getElementById("t" + n);
  });

  var CALENDAR_PLAN = [
    { month: 1, title: "Welcome WhatsApp message", detail: "Add every new donor to the group chat with a one-page impact summary." },
    { month: 2, title: "WhatsApp update", detail: "Short note on what the first gifts already paid for." },
    { month: 3, title: "Lab tour invite", detail: "In person or over video call, show donors the bench their money funds." },
    { month: 4, title: "WhatsApp update", detail: "Photo or short clip from a recent experiment." },
    { month: 5, title: "WhatsApp update", detail: "Milestone recap: what got done this quarter." },
    { month: 6, title: "Mid-year report + thank-you", detail: "One-page written recap, plus a personal thank-you note to each donor." },
    { month: 7, title: "WhatsApp update", detail: "Behind-the-scenes note from a grad student or postdoc." },
    { month: 8, title: "WhatsApp update", detail: "Share a new result or a setback, honestly." },
    { month: 9, title: "Save-the-date: annual meetup", detail: "Announce the date for the yearly in-person or virtual gathering." },
    { month: 10, title: "WhatsApp update", detail: "Preview what the annual meetup will cover." },
    { month: 11, title: "Annual donor meetup", detail: "Lab tour, short talk and open Q&A with the whole circle." },
    { month: 12, title: "Year-end thank-you + renewal ask", detail: "Recap the year's impact and ask donors to renew for next year." }
  ];

  function fmtMoney(n) {
    if (!isFinite(n)) return "$0";
    return "$" + Math.round(n).toLocaleString("en-US");
  }

  function fmtNum(n) {
    if (!isFinite(n)) return "0";
    return Math.round(n).toLocaleString("en-US");
  }

  function getTiers() {
    return tierInputs
      .map(function (input, i) {
        var amount = parseFloat(input.value);
        return { index: i, name: TIER_NAMES[i], amount: amount > 0 ? amount : 0 };
      })
      .filter(function (t) {
        return t.amount > 0;
      });
  }

  function render() {
    var gap = Math.max(0, parseFloat(gapEl.value) || 0);
    var headcount = Math.max(0, parseFloat(headcountEl.value) || 0);
    var conversionPct = Math.min(100, Math.max(1, parseFloat(conversionEl.value) || 1));
    var conversionRate = conversionPct / 100;
    conversionOut.textContent = conversionPct + "%";

    var monthlyBurnPerHead = headcount > 0 ? gap / headcount / 12 : 0;
    var tiers = getTiers();

    resultsBody.innerHTML = "";
    noTiersNote.hidden = tiers.length > 0;

    tiers.forEach(function (tier) {
      var donorsNeeded = gap > 0 ? Math.ceil(gap / tier.amount) : 0;
      var prospects = donorsNeeded > 0 ? Math.ceil(donorsNeeded / conversionRate) : 0;
      var staffMonths = monthlyBurnPerHead > 0 ? tier.amount / monthlyBurnPerHead : 0;

      var tr = document.createElement("tr");

      var tierCell = document.createElement("td");
      tierCell.innerHTML =
        '<span class="tiername">' + tier.name + "</span>" +
        '<span class="tiersub">Tier ' + (tier.index + 1) + "</span>";
      tr.appendChild(tierCell);

      var amountCell = document.createElement("td");
      amountCell.className = "num";
      amountCell.textContent = fmtMoney(tier.amount);
      tr.appendChild(amountCell);

      var donorsCell = document.createElement("td");
      donorsCell.className = "num";
      donorsCell.textContent = fmtNum(donorsNeeded);
      tr.appendChild(donorsCell);

      var prospectsCell = document.createElement("td");
      prospectsCell.className = "num";
      prospectsCell.textContent = fmtNum(prospects);
      tr.appendChild(prospectsCell);

      var staffCell = document.createElement("td");
      staffCell.className = "num";
      staffCell.textContent = headcount > 0 ? staffMonths.toFixed(1) : "—";
      tr.appendChild(staffCell);

      resultsBody.appendChild(tr);
    });
  }

  function renderCalendar() {
    calGrid.innerHTML = "";
    CALENDAR_PLAN.forEach(function (item) {
      var li = document.createElement("li");
      var mo = document.createElement("span");
      mo.className = "mo";
      mo.textContent = "Month " + item.month;
      var title = document.createElement("strong");
      title.textContent = item.title;
      var detail = document.createElement("span");
      detail.textContent = " — " + item.detail;
      li.appendChild(mo);
      li.appendChild(title);
      li.appendChild(detail);
      calGrid.appendChild(li);
    });
  }

  function calendarAsText() {
    var lab = (labnameEl.value || "Example Lab").trim();
    var lines = ["Donor Engagement Calendar — " + lab, ""];
    CALENDAR_PLAN.forEach(function (item) {
      lines.push("Month " + item.month + ": " + item.title + " — " + item.detail);
    });
    return lines.join("\n");
  }

  function copyCalendar() {
    var text = calendarAsText();
    var done = function (ok) {
      copyFeedback.textContent = ok ? "Copied to clipboard." : "Couldn't copy — select and copy manually.";
      setTimeout(function () {
        copyFeedback.textContent = "";
      }, 3000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { fallbackCopy(text, done); }
      );
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    done(ok);
  }

  [gapEl, headcountEl, conversionEl].concat(tierInputs).forEach(function (el) {
    el.addEventListener("input", render);
  });

  copyBtn.addEventListener("click", copyCalendar);

  renderCalendar();
  render();
})();
