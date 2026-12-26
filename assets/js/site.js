/* Page behavior and the sample tracker. All data below is made up. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var MOON = '<svg class="moon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.6 9.9A6 6 0 0 1 6.1 2.4a6 6 0 1 0 7.5 7.5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  // The app's in-app mark, tinted by the accent. Its shape is defined once in index.html.
  var MARK = '<svg class="mark" viewBox="-1 -1 100 100" width="32" height="32" aria-hidden="true"><defs><linearGradient id="mark-ink" gradientUnits="userSpaceOnUse" x1="18" y1="4" x2="55" y2="94"><stop/><stop offset=".5"/><stop offset="1"/></linearGradient></defs><g fill="url(#mark-ink)"><use href="#daymark-mark"/></g></svg>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Preserve real anchors for no-script browsing and modified clicks.
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var id = link.getAttribute("href").slice(1), target = $(id);
      if (!target) return;
      event.preventDefault();
      target.focus({ preventScroll: true });
      if (id === "top") window.scrollTo({ top: 0 });
      else target.scrollIntoView({ block: "start" });
    });
  });

  // Keep the instructions inline if native modal dialogs are unavailable.
  var guide = $("install-guide"), help = $("show-guide");
  if (typeof guide.showModal === "function") {
    guide.removeAttribute("open");
    help.hidden = false;
    help.addEventListener("click", function () {
      guide.showModal();
      guide.scrollTop = 0;
      $("guide-title").focus({ preventScroll: true });
    });
    guide.addEventListener("close", function () {
      if (!guide.open && document.activeElement === document.body) help.focus({ preventScroll: true });
    });
  }

  /* Hero boxes: stop the opening animation once someone uses one. */
  document.querySelectorAll(".hero-boxes input").forEach(function (box) {
    box.addEventListener("change", function () { box.classList.add("used"); });
  });

  /* Sample trackers. Weekdays use 0 for Sunday. */
  var ALL = [0, 1, 2, 3, 4, 5, 6], WORK = [1, 2, 3, 4, 5];
  var trackers = [
    { name: "Health", habits: [{ name: "Walk", days: ALL }, { name: "Stretch", days: [1, 3, 5, 6] }, { name: "Read", days: ALL }, { name: "Sleep by 11", days: ALL, from: 14 }] },
    { name: "Work", habits: [{ name: "Plan the day", days: WORK }, { name: "Write", days: WORK }, { name: "Tidy inbox", days: [1, 4] }] },
    { name: "Home", habits: [{ name: "Cook dinner", days: ALL }, { name: "Water plants", days: [0, 4] }, { name: "Tidy up", days: ALL }] }
  ];
  // Hand-set days for the week in view, so the chart shows full, partial and zero days.
  var SET = { "0,13": [0, 2], "0,14": [0, 1, 2], "0,15": [3], "0,16": [0, 2], "2,15": [], "2,16": [0] };
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var TODAY = 17, FIRST = 2; // Thursday, December 17, 2026. The month starts on a Tuesday.
  var weekday = function (d) { return (FIRST + d - 1) % 7; };
  var current = 0, done = {};
  trackers.forEach(function (t, ti) {
    t.habits.forEach(function (h, hi) {
      for (var d = 1; d <= TODAY; d++) {
        var set = SET[[ti, d]];
        done[[ti, d, hi]] = set ? set.indexOf(hi) > -1 : d === TODAY ? hi % 2 === 0 : (d * 7 + hi * 5 + ti * 3) % 9 > 2;
      }
    });
  });
  var P = window.DaymarkProgress;
  var active = function (t, d, h) { return P.isActive(trackers[t].habits[h], d); };
  var due = function (t, d, h) { return P.isDue(trackers[t].habits[h], d, weekday(d)); };
  function progress(t, d) {
    return P.dayProgress(trackers[t].habits, d, weekday(d), function (h) { return done[[t, d, h]]; }, TODAY);
  }
  function tick(d, h) {
    return '<input class="tick" type="checkbox" data-d="' + d + '" data-h="' + h + '"' + (done[[current, d, h]] ? " checked" : "") +
      ' aria-label="' + esc(trackers[current].habits[h].name) + ", December " + d + '">';
  }

  var win = $("window"), panel = $("panel");
  if (win) {
    win.innerHTML = '<div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="bar">' + MARK + '<div class="title">' +
      '<button type="button" class="tracker-trigger" id="pick" aria-haspopup="menu" aria-controls="tracker-menu" aria-expanded="false"><span class="sr">Sample tracker: </span><span id="tracker-name">' + esc(trackers[current].name) + '</span></button>' +
      '<div class="tracker-menu" id="tracker-menu" role="menu" aria-label="Sample tracker" hidden>' +
      trackers.map(function (t, i) {
        return '<button type="button" role="menuitemradio" tabindex="-1" aria-checked="' + (i === current) + '">' + esc(t.name) + '</button>';
      }).join("") +
      '</div></div><div class="fake" aria-hidden="true"><span>+ Add habit</span></div></div>' +
      '<div class="month"><b>December 2026</b><span aria-hidden="true">Today</span></div>' +
      '<div class="body"><div class="scroller" tabindex="0" role="region" aria-label="Sample month grid"><table><thead id="thead"></thead><tbody id="tbody"></tbody></table></div>' +
      '<div class="weekly"><h3>Weekly progress</h3><p>Dec 13 – Dec 19</p><ul class="bars" id="bars"></ul><p>Completed out of scheduled</p></div></div>' +
      '<div class="key"><span><i class="dot"></i>Today</span><span>' + MOON + "Rest day</span><span>–&ensp;Inactive</span></div>";
    $("bars").innerHTML = DAYS.map(function (n) { return '<li><span class="sr"></span><span class="n" aria-hidden="true"></span><i aria-hidden="true"><b></b></i><span class="d" aria-hidden="true">' + n.slice(0, 3) + "</span></li>"; }).join("");
    setupTrackerMenu();
  }

  function setupTrackerMenu() {
    var trigger = $("pick"), menu = $("tracker-menu"), group = trigger.parentElement;
    var items = Array.from(menu.children);
    function open(index) {
      menu.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      items[index].focus();
    }
    function close(restoreFocus) {
      if (menu.hidden) return;
      trigger.setAttribute("aria-expanded", "false");
      menu.hidden = true;
      if (restoreFocus) trigger.focus({ preventScroll: true });
    }
    // Keep a second pointer click from moving focus and reopening the menu.
    trigger.addEventListener("mousedown", function (event) {
      if (!menu.hidden) event.preventDefault();
    });
    trigger.addEventListener("click", function () {
      if (menu.hidden) open(current);
      else close(true);
    });
    trigger.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        open(event.key === "ArrowDown" ? 0 : items.length - 1);
      }
    });
    items.forEach(function (item, index) {
      item.addEventListener("click", function () {
        current = index;
        items.forEach(function (button, i) { button.setAttribute("aria-checked", String(i === current)); });
        $("tracker-name").textContent = trackers[current].name;
        drawGrid();
        drawPanel();
        drawBars();
        close(true);
      });
    });
    menu.addEventListener("keydown", function (event) {
      var index = items.indexOf(event.target), n = items.length;
      switch (event.key) {
        case "Escape": event.preventDefault(); close(true); return;
        case "ArrowDown": index = (index + 1) % n; break;
        case "ArrowUp": index = (index + n - 1) % n; break;
        case "Home": index = 0; break;
        case "End": index = n - 1; break;
        default:
          // Native button activation handles Enter and Space. Tab exits normally.
          if (event.key.length !== 1 || !event.key.trim() || event.ctrlKey || event.altKey || event.metaKey) return;
          for (var step = 1; step <= n; step++) {
            var next = (index + step) % n;
            if (trackers[next].name.toLowerCase().startsWith(event.key.toLowerCase())) {
              index = next;
              break;
            }
          }
      }
      event.preventDefault();
      items[index].focus();
    });
    document.addEventListener("pointerdown", function (event) {
      if (!group.contains(event.target)) close(false);
    });
    document.addEventListener("focusin", function (event) {
      if (!menu.contains(event.target)) close(false);
    });
  }

  function drawGrid() {
    if (!win || !win.isConnected) return;
    var t = trackers[current], rows = "";
    $("thead").innerHTML = '<tr><th scope="col"><span>Day</span>Date</th>' + t.habits.map(function (h) { return '<th scope="col">' + esc(h.name) + "</th>"; }).join("") + "</tr>";
    for (var d = TODAY; d > 0; d--) {
      rows += "<tr" + (d === TODAY ? ' class="today"' : "") + '><th scope="row"><span>' + DAYS[weekday(d)] + (d === TODAY ? '<i class="dot"></i>' : "") + "</span><em>Dec " + d + ", 2026</em></th>" +
        t.habits.map(function (_, h) { return "<td>" + (due(current, d, h) ? tick(d, h) : active(current, d, h) ? MOON + '<span class="sr">Rest day</span>' : '<span class="off" aria-hidden="true">–</span><span class="sr">Inactive</span>') + "</td>"; }).join("") + "</tr>";
    }
    $("tbody").innerHTML = rows;
  }
  function drawBars() {
    if (!win || !win.isConnected) return;
    Array.prototype.forEach.call($("bars").children, function (li, i) {
      var d = i + 13, p = progress(current, d);
      li.className = p.state + (d === TODAY ? " now" : "");
      li.querySelector(".n").innerHTML = { scheduled: p.done + "/" + p.due, rest: MOON }[p.state] || "–";
      li.querySelector(".sr").textContent = DAYS[weekday(d)] + ", " +
        ({ scheduled: p.done + " of " + p.due + " completed", rest: "rest day" }[p.state] || "no progress");
      li.style.setProperty("--v", p.ratio || 0);
    });
  }
  function drawPanel() {
    if (!panel || !panel.isConnected) return;
    var t = trackers[current];
    panel.innerHTML = '<div class="name">' + esc(t.name) + '</div><div class="head"><b>Today</b><span id="sum"></span></div><div class="meter"><i></i></div>' +
      t.habits.map(function (h, i) { return due(current, TODAY, i) ? "<label>" + tick(TODAY, i).replace(/ aria-label="[^"]*"/, "") + esc(h.name) + "</label>" : ""; }).join("");
    drawSum();
  }
  function drawSum() {
    if (!panel || !panel.isConnected) return;
    var c = progress(current, TODAY);
    $("sum").textContent = c.done + " of " + c.due;
    panel.querySelector(".meter i").style.width = 100 * (c.ratio || 0) + "%";
  }
  document.addEventListener("change", function (e) {
    var b = e.target;
    if (!b.classList.contains("tick")) return;
    done[[current, b.dataset.d, b.dataset.h]] = b.checked;
    document.querySelectorAll('.tick[data-d="' + b.dataset.d + '"][data-h="' + b.dataset.h + '"]').forEach(function (o) { o.checked = b.checked; });
    drawBars(); drawSum();
  });
  drawGrid(); drawBars(); drawPanel();

  /* Tracker slabs: one week from each sample tracker. */
  $("trackers").innerHTML = trackers.map(function (t, ti) {
    return '<div class="slab"><h3>' + esc(t.name) + '</h3><div class="lines">' + t.habits.map(function (h, hi) {
      if (!active(ti, 7, hi)) return "";
      var cells = "";
      for (var d = 7; d <= 13; d++) cells += due(ti, d, hi) ? "<i" + (done[[ti, d, hi]] ? ' class="on"' : "") + "></i>" : '<i class="rest">' + MOON + "</i>";
      return '<div class="line"><span>' + esc(h.name) + '</span><span class="cells">' + cells + "</span></div>";
    }).join("") + "</div></div>";
  }).join("");

  /* Repeat days. As in the app, at least one day stays selected. */
  var ORDER = [1, 2, 3, 4, 5, 6, 0], repeat = [1, 3, 5, 6];
  $("week").insertAdjacentHTML("beforeend", ORDER.map(function (d) {
    return '<label><input type="checkbox" value="' + d + '" aria-label="' + DAYS[d] + '"' + (repeat.indexOf(d) > -1 ? " checked" : "") + "><span>" + DAYS[d].slice(0, 3) + "</span></label>";
  }).join(""));
  function drawRepeat() {
    $("fortnight").innerHTML = ORDER.concat(ORDER).map(function (d) { return repeat.indexOf(d) > -1 ? "<i></i>" : '<i class="rest">' + MOON + "</i>"; }).join("");
    var rest = 7 - repeat.length;
    $("repeat-status").textContent = rest ? repeat.length + (repeat.length === 1 ? " day" : " days") + " on, " + rest + " at rest each week." : "Every day.";
  }
  $("week").addEventListener("change", function (e) {
    var d = +e.target.value;
    if (e.target.checked) repeat.push(d);
    else if (repeat.length === 1) { e.target.checked = true; $("repeat-status").textContent = "Pick at least one day."; return; }
    else repeat = repeat.filter(function (x) { return x !== d; });
    drawRepeat();
  });
  drawRepeat();

  /* Accent colors: the app's seven, in the app's order. */
  var root = document.documentElement, theme = document.querySelector('meta[name="theme-color"]');
  $("stripes").innerHTML = ["Blue", "Teal", "Green", "Orange", "Pink", "Purple", "Graphite"].map(function (n) {
    var id = n.toLowerCase();
    return '<button type="button" data-accent="' + id + '" aria-pressed="' + (id === root.dataset.accent) + '">' + n + "</button>";
  }).join("");
  $("stripes").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    root.dataset.accent = b.dataset.accent;
    this.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    theme.content = getComputedStyle(root).getPropertyValue("--field").trim();
  });
})();
