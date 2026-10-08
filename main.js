/* Small bits of life: clock, reveal on scroll, and the console. */

(function () {
  "use strict";

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Chennai clock (IST, UTC+5:30)
  var clockEl = document.getElementById("clock");
  function tick() {
    if (!clockEl) return;
    var now = new Date();
    var ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    clockEl.textContent = pad(ist.getHours()) + ":" + pad(ist.getMinutes()) + ":" + pad(ist.getSeconds());
  }
  tick();
  setInterval(tick, 1000);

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

  function scrollToId(id) {
    var target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  var commands = {
    help: function () {
      return [
        { text: "whoami    short intro", cls: "out" },
        { text: "projects  jump to selected work", cls: "out" },
        { text: "marks     jump to grades", cls: "out" },
        { text: "contact   how to reach me", cls: "out" },
        { text: "stack     what I build with", cls: "out" },
        { text: "sudo      try it", cls: "dim" }
      ];
    },
    whoami: function () {
      return [
        { text: "Sabareeshwaran V", cls: "ok" },
        { text: "2nd year B.E. CSE, Madras Institute of Technology, Chrompet", cls: "out" },
        { text: "Chennai, India. Backend and databases. Currently CGPA 8.9.", cls: "out" }
      ];
    },
    projects: function () {
      scrollToId("work");
      return [{ text: "opening work section...", cls: "dim" }];
    },
    marks: function () {
      scrollToId("marks");
      return [
        { text: "10th: 489/500  |  12th: 590/600", cls: "out" },
        { text: "Sem 1: 8.8    |  Sem 2: 9.0    |  CGPA: 8.9", cls: "out" }
      ];
    },
    contact: function () {
      scrollToId("contact");
      return [{ text: "mail: sabareeshwaran2568@gmail.com", cls: "out" }, { text: "opening contact section...", cls: "dim" }];
    },
    stack: function () {
      return [{ text: "Python, TypeScript, Java, C++", cls: "out" }, { text: "PostgreSQL, FastAPI, React, Redis, Docker", cls: "out" }];
    },
    clear: function () {
      body.innerHTML = "";
      return [];
    },
    sudo: function () {
      return [{ text: "no root for guests. nice try.", cls: "warn" }];
    }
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
    body.scrollTop = body.scrollHeight;
  });
})();
