/* Small bits of life: reveal on scroll and the console. */

(function () {
  "use strict";

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Reveal on scroll
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Console
  var body = document.getElementById("termBody");
  var form = document.getElementById("termForm");
  var input = document.getElementById("termInput");
  if (!body || !form || !input) return;

  var commands = {
    help: function () {
      return [
        { text: "whoami    short intro", cls: "out" }
      ];
    },
    whoami: function () {
      return [
        { text: "Sabareeshwaran V", cls: "ok" },
        { text: "2nd year B.E. CSE, Madras Institute of Technology, Chrompet", cls: "out" },
        { text: "Chennai, India. Backend and databases. Currently CGPA 8.9.", cls: "out" }
      ];
    },
    clear: function () {
      body.innerHTML = "";
      return [];
    },
  };

  function addLine(text, cls, isCmd) {
    var p = document.createElement("p");
    p.className = isCmd ? "cmd" : (cls || "out");
    p.textContent = text;
    body.appendChild(p);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    addLine(raw, "", true);

    var name = raw.toLowerCase().split(/\s+/)[0];
    var fn = commands[name];
    if (!fn) {
      addLine('command not found: "' + name + '". type help for the list.', "warn");
    } else {
      fn().forEach(function (line) { addLine(line.text, line.cls, false); });
    }
  });
})();
