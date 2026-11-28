(function () {
        "use strict";
        var DAY = 86400000;
        function daysUntil(dateStr) {
          var now = new Date();
          var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          var target = new Date(dateStr + "T00:00:00");
          return Math.round((target - today) / DAY);
        }
        function fmt(n) { return "$" + n.toLocaleString("en-US"); }
        function range(a, b) { return a === b ? fmt(a) : fmt(a) + " – " + fmt(b); }

        /* Countdowns */
        var cd = document.getElementById("countdown");
        var d = daysUntil("2028-03-16");
        if (cd && d > 0) {
          cd.innerHTML = "The sailing date is <strong>" + d.toLocaleString("en-US") + " days</strong> from today.";
        }
        var sc = document.getElementById("salecount");
        var sd = daysUntil("2026-12-02");
        if (sc && sd >= 0) {
          sc.textContent = sd === 0
            ? "The sale ends today — the written quote request needs to go in now."
            : "That is " + sd + (sd === 1 ? " day" : " days") + " from today. Prices may rise after it ends; the next step is to request HX's written quote for four people in one cabin.";
        }

        /* Text size toggle */
        var root = document.documentElement;
        var bN = document.getElementById("ts-normal");
        var bL = document.getElementById("ts-large");
        function setSize(large) {
          root.classList.toggle("larger", large);
          bN.setAttribute("aria-pressed", String(!large));
          bL.setAttribute("aria-pressed", String(large));
        }
        bN.addEventListener("click", function () { setSize(false); });
        bL.addEventListener("click", function () { setSize(true); });

        /* What-if scenarios */
        var scenarios = {
          "vikand": {
            title: "Vikand declines a medical form",
            verdict: "Full refund of everything booked through HX — or the same value as credit toward a future HX voyage.",
            detail: "This is the situation the HX medical screening promise covers. It applies to the passenger concerned and everyone sharing their cabin; anyone in a different cabin is covered only if HX chooses to extend it, which is a reason for all four to share one cabin. It does not cover flights booked outside HX (the separate tickets to Buenos Aires); those are covered by travel insurance. The refund must be requested within 60 days of the decline, and the form itself must be submitted by Thu 3 Feb 2028. HX states that 99.9% of forms are accepted."
          },
          "cancel-early": {
            title: "Someone cancels, 3+ months before departure",
            verdict: "They lose the 15% deposit — about $1,587 on a $10,578 fare — and nothing more.",
            detail: "With 90 or more days' written notice, HX's charge is 15%, which is the deposit already paid. Because the deposit is 15%, the total amount at risk for the whole party during the first year after booking is the deposits only. Note: if the person shares a cabin, the remaining guests are repriced at the rate for the smaller cabin, in addition to the cancellation charge."
          },
          "cancel-late": {
            title: "Someone cancels in the last two months",
            verdict: "60–89 days out: 50% charge. 30–59 days: 75%. Under 30 days: 100%.",
            detail: "The ladder gets steep once the balance is paid on 17 Dec 2027 — which is precisely why the insurance is bought within 14 days of the deposit. If the reason is a covered medical one, standard travel insurance can pay out where HX's ladder doesn't; if it's any other reason, only Cancel For Any Reason helps, returning 50–75% when cancelled at least 48–72 hours before departure."
          },
          "health-after": {
            title: "Health changes after Vikand approval",
            verdict: "The Vikand promise does not cover this. This situation is covered by travel insurance instead.",
            detail: "The promise only pays out on a decline of the first submitted form. A health change after approval is a standard travel-insurance claim (covered reasons pay 100% of non-refundable costs) or, if the reason isn't a listed one, a Cancel For Any Reason claim at 50–75%. This is also why the policies include $1M evacuation cover: if something happens during the trip itself, the evacuation cover is the number that matters."
          },
          "change-mind": {
            title: "The trip is cancelled for a non-medical reason",
            verdict: "Without CFAR: HX's standard cancellation charges apply in full. With CFAR: 50–75% is returned.",
            detail: "If there is no medical reason and no other covered event, Cancel For Any Reason is the only cover that pays out. It applies only if it was bought within 14–21 days of the deposit and the cancellation is made at least 48–72 hours before departure. It never returns the full amount."
          },
          "hx-cancels": {
            title: "HX cancels the sailing",
            verdict: "HX's general terms do not guarantee a full refund in this situation.",
            detail: "If HX cancels for reasons beyond its control (weather, mechanical breakdown, war, acts of God — 'force majeure'), its terms say it may cancel without liability or compensation. For other cancellations or major deviations, HX refunds in proportion to the part of the trip that didn't take place — not a promised 100%. If HX can't run the trip for lack of numbers, it must say so at least 20 days before departure. Travel insurance with trip-cancellation cover is the backstop here too."
          }
        };
        var seg = document.getElementById("scenario-seg");
        var scTitle = document.getElementById("sc-title");
        var scVerdict = document.getElementById("sc-verdict");
        var scDetail = document.getElementById("sc-detail");
        function showScenario(key) {
          var s = scenarios[key];
          if (!s) return;
          scTitle.textContent = s.title;
          scVerdict.textContent = s.verdict;
          scDetail.textContent = s.detail;
          var btns = seg.querySelectorAll("button");
          for (var i = 0; i < btns.length; i++) {
            btns[i].setAttribute("aria-pressed", String(btns[i].getAttribute("data-scenario") === key));
          }
        }
        seg.addEventListener("click", function (e) {
          var b = e.target.closest("button");
          if (b) showScenario(b.getAttribute("data-scenario"));
        });
        showScenario("vikand");

        /* Cost calculator */
        var state = { party: 4, option: "hxrr", cfar: false };
        var OPTIONS = {
          hxrr: {
            name: "HX Highlights — Polar Outside, MS Fridtjof Nansen, 16 Mar 2028",
            pp: 10578,
            cruise: { 3: 31734, 4: 42312 },
            cruiseNote: "3 × $10,578 / 4 × $10,578 — indicative: HX publishes no triple or quad fare, so this is the two-sharing rate multiplied out until HX quotes it in writing.",
            depositPct: 0.15
          },
          hxbalcony: {
            name: "HX Highlights — Arctic Superior balcony (XT), 16 Mar 2028",
            pp: 12781,
            cruise: { 3: 38343, 4: 51124 },
            cruiseNote: "At $12,781 per person — same indicative caveat: multiplied from the two-sharing rate, not an HX quote.",
            depositPct: 0.15
          },
          g: {
            name: "G Adventures Antarctica Classic — Main Deck Triple, 23 Mar 2028",
            cruise: { 3: 29697, 4: [40996, 45196] },
            cruiseNote: "Three travel in the published Main Deck Triple at $9,899 pp. For four, the range runs from triple + a fourth berth in the cheapest twin (a floor — the solo supplement is unconfirmed) to two twin cabins at $11,299 pp.",
            flights: { 3: 600, 4: 800 },
            depositPct: null
          }
        };
        var INSURANCE = { 3: [1400, 1800], 4: [1700, 2200] };

        function segWire(id, attr, apply) {
          var el = document.getElementById(id);
          el.addEventListener("click", function (e) {
            var b = e.target.closest("button");
            if (!b) return;
            var btns = el.querySelectorAll("button");
            for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", "false");
            b.setAttribute("aria-pressed", "true");
            apply(b.getAttribute(attr));
            render();
          });
        }
        segWire("party-seg", "data-party", function (v) { state.party = parseInt(v, 10); });
        segWire("option-seg", "data-option", function (v) { state.option = v; });
        segWire("cfar-seg", "data-cfar", function (v) { state.cfar = v === "yes"; });

        function render() {
          var opt = OPTIONS[state.option];
          var p = state.party;
          var cruise = opt.cruise[p];
          var cruiseLo = Array.isArray(cruise) ? cruise[0] : cruise;
          var cruiseHi = Array.isArray(cruise) ? cruise[1] : cruise;
          var ins = INSURANCE[p].slice();
          if (state.cfar) { ins = [Math.round(ins[0] * 1.4), Math.round(ins[1] * 1.6)]; }
          var flights = opt.flights ? opt.flights[p] : 0;
          var lo = cruiseLo + ins[0] + flights;
          var hi = cruiseHi + ins[1] + flights;

          var lines = "";
          lines += '<div class="calc-line"><span>' + opt.name + "</span><span class=\"amt\">" + range(cruiseLo, cruiseHi) + "</span></div>";
          if (flights) {
            lines += '<div class="calc-line"><span>Buenos Aires–Ushuaia flights (not included by G; HX includes its charter)</span><span class="amt">≈ ' + fmt(flights) + "</span></div>";
          }
          lines += '<div class="calc-line"><span>Travel insurance for ' + p + (state.cfar ? ", with Cancel For Any Reason added" : "") + '</span><span class="amt">≈ ' + range(ins[0], ins[1]) + "</span></div>";
          document.getElementById("calc-lines").innerHTML = lines;
          document.getElementById("calc-total").textContent = "≈ " + range(lo, hi);

          var note = opt.cruiseNote + " Insurance figures are planning brackets from published sample prices (Dad ≈ $1,100–$1,400 with $1M evacuation cover; Andy & Beth ≈ $290–$400 together; Hudson ≈ $280–$370)" + (state.cfar ? ", with the CFAR uplift of +40–60% on premiums applied." : ".") + " International flights to Buenos Aires are extra — budget $1,320–$1,630 per confirmed seat (Dad, and Hudson until his ZED eligibility is confirmed).";
          if (state.option === "g") note += " G's tips (about $10–15 per person per day) are also extra.";
          document.getElementById("calc-note").textContent = note;

          var dep = document.getElementById("calc-deposit");
          if (opt.depositPct) {
            dep.textContent = "Due at booking: just the 15% deposit — ≈ " + fmt(Math.round(cruiseLo * opt.depositPct)) + (cruiseHi !== cruiseLo ? " – " + fmt(Math.round(cruiseHi * opt.depositPct)) : "") + ". The balance isn't due until Fri 17 Dec 2027.";
          } else {
            dep.textContent = "G's deposit and final-payment terms weren't re-verified in this research — confirm them with G before relying on them.";
          }
        }
        render();
      })();
