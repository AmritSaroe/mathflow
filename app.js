import {
  names,
  targets,
  valid,
  day,
  random,
  question,
  correct,
  stats,
  mastery,
} from "./engine.js";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  header = $("header");
const paths = {
  practice: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  progress: "M4 20v-6m8 6V4m8 16V9",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  shuffle:
    "M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  plus: "M4 12h16M12 4v16",
  times: "M6 6l12 12M18 6 6 18",
  divide: "M4 12h16M12 5v1m0 12v1",
  close: "M6 6l12 12M18 6 6 18",
  erase: "M9 5h12v14H9l-7-7zM12 9l6 6m0-6-6 6",
  check: "M4 12l5 5L20 6",
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const logo = '<img src="logo.svg" alt="" width="34" height="34">';
const btn = (key, label, cls = "", alt = "") =>
  '<button type="button" data-key="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (alt ? 'aria-label="' + alt + '"' : "") +
  ">" +
  label +
  "</button>";
const seconds = (n) => (n ? n.toFixed(2) + "s" : "—");
const bar = (n) =>
  '<progress aria-label="Correct within target" value="' +
  n +
  '" max="100"></progress>';
let sessionId,
  rows = [],
  db,
  view = "home",
  skill = 0,
  range = 7,
  current,
  session,
  queue,
  mode,
  start,
  paused,
  entry = "",
  locked = false;
function warn() {
  $("aside").textContent =
    "Progress storage unavailable. Export your data before leaving.";
}
function save(batch) {
  if (!db) return warn();
  const tx = db.transaction("attempts", "readwrite");
  tx.onabort = warn;
  for (const r of batch) tx.objectStore("attempts").put(r);
}
function shell(page) {
  view = page;
  document.body.dataset.view = page;
  window.scrollTo(0, 0);
  header.innerHTML =
    "<b>" +
    logo +
    "MathFlow</b>" +
    (page === "quiz" || page === "results"
      ? ""
      : "<nav>" +
        btn(
          "home",
          icon("practice") + "Practice",
          page === "home" ? "active" : "",
        ) +
        btn(
          "progress",
          icon("progress") + "Progress",
          page === "progress" ? "active" : "",
        ) +
        "</nav>") +
    btn(
      "theme",
      icon(document.body.classList.contains("dark") ? "sun" : "moon"),
      "round",
      "Switch theme",
    );
}
function home() {
  shell("home");
  const examples = [
    "7 + ? = 10",
    "63 + ? = 100",
    "647 + ? = 1000",
    "67 × 2",
    "348 × 2",
    "86 ÷ 2",
    "746 ÷ 2",
    "87 ÷ 2",
  ];
  main.innerHTML =
    "<h1>Number sense</h1>" +
    btn(
      8,
      icon("shuffle") + "Mixed practice",
      "fab",
      "Mixed practice, 20 questions across all skills",
    ) +
    [
      ["Complements", "plus", "tone", [0, 1, 2]],
      ["Doubling", "times", "mint", [3, 4]],
      ["Halving", "divide", "peach", [5, 6, 7]],
    ]
      .map(
        ([name, k, color, ids]) =>
          '<h2><i data-color="' +
          color +
          '">' +
          icon(k) +
          "</i>" +
          name +
          '</h2><div class="grid" style="--n:' +
          ids.length +
          '">' +
          ids
            .map((i) => {
              const m = mastery(rows, i);
              return btn(
                i,
                '<span class="row">' +
                  (i < 3
                    ? names[i]
                    : names[i]
                        .split(" ")
                        .slice(1)
                        .join(" ")
                        .replace("odd", "Odd")) +
                  (m.done ? icon("check") : "") +
                  "</span><small>" +
                  examples[i] +
                  "</small>" +
                  (m.count
                    ? bar(m.percent) +
                      "<small>" +
                      (m.done
                        ? "Mastered"
                        : m.count < 50
                          ? "Baseline " + m.count + "/50"
                          : m.percent + "% on target") +
                      "</small>"
                    : ""),
                "tile",
                names[i],
              );
            })
            .join("") +
          "</div>",
      )
      .join("");
}
function begin(i, retry) {
  sessionId = crypto.randomUUID();
  mode = i;
  session = [];
  queue =
    retry ||
    Array.from({ length: 20 }, (_, j) => ({
      i: i === 8 ? (j < 16 ? j % 8 : random(8)) : i,
    }));
  if (i === 8 && !retry)
    for (let j = 19; j > 0; j--) {
      const k = random(j + 1);
      [queue[j], queue[k]] = [queue[k], queue[j]];
    }
  shell("quiz");
  next();
}
function next() {
  if (!queue.length) return results();
  const item = queue.shift();
  current = item.q
    ? { ...item, review: true }
    : question(item.i, rows, session.at(-1)?.n);
  entry = "";
  const keys = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    current.i === 7 ? "." : "skip",
    "0",
    "erase",
  ];
  main.innerHTML =
    '<div class="focus"><div class="row">' +
    btn("exit", icon("close"), "round", "End practice") +
    names[mode] +
    "<span>" +
    (session.length + 1) +
    " / " +
    (queue.length + session.length + 1) +
    "</span></div>" +
    bar((session.length * 100) / (session.length + queue.length + 1)) +
    '<div class="problem"><div class="equation">' +
    current.q +
    '</div><output aria-label="Answer">_</output><div class="feedback" role="status">Auto-submit on</div></div><div class="grid keys">' +
    keys
      .map((k) =>
        btn(
          k,
          k === "erase" ? icon(k) : k === "skip" ? "Skip" : k,
          "",
          k === "erase" ? "Backspace" : "",
        ),
      )
      .join("") +
    '</div><div class="actions">' +
    btn("skip", "Skip", "skip") +
    btn("pad", "Keypad", "pad") +
    "</div></div>";
  $(".focus").classList.toggle("decimal", current.i === 7);
  start = performance.now();
  paused = null;
  locked = false;
}
function input(k) {
  if (locked) return;
  if (k === "pad") {
    document.body.classList.toggle("show-pad");
    return;
  }

  if (k === "exit") return session.length ? results() : home();
  if (k === "submit" || k === "skip") {
    if (k === "submit" && (!entry || entry.endsWith("."))) return;
    locked = true;
    const r = {
      ...current,
      sessionId,
      mode,
      id: crypto.randomUUID(),
      t: Date.now(),
      ms: Math.round(performance.now() - start),
      value: k === "skip" ? null : Number(entry),
    };
    rows.push(r);
    session.push(r);
    save([r]);
    const ok = correct(r);
    $(".problem").classList.add(ok ? "right" : "wrong");
    $(".feedback").textContent = ok ? "Correct" : "Answer  " + r.answer;
    setTimeout(next, ok ? 150 : 850);
    return;
  }
  if (k === "erase") entry = entry.slice(0, -1);
  else if (/^\d$/.test(k)) {
    if (current.i === 7 && !entry.includes(".") && entry.length >= 2) return;
    entry += k;
  } else if (k === "." && current.i === 7 && entry && !entry.includes("."))
    entry += ".";
  else return;
  $("output").textContent = entry || "_";
  const complete =
    current.i === 7
      ? /^\d+\.\d$/.test(entry)
      : entry.length === String(current.answer).length;
  if (complete) input("submit");
}
function metrics(a) {
  const s = stats(a);
  return (
    '<div class="grid stat">' +
    [
      [s.hits + "/" + s.count, "Correct"],
      [s.accuracy, "Accuracy"],
      [seconds(s.median), "Median time"],
    ]
      .map(([x, y]) => "<div><b>" + x + "</b><small>" + y + "</small></div>")
      .join("") +
    "</div>"
  );
}
function results() {
  shell("results");
  const previous = rows.filter(
    (r) => r.mode === mode && r.sessionId && r.sessionId !== sessionId,
  );
  const last = previous.filter(
    (r) => r.sessionId === previous.at(-1)?.sessionId,
  );
  const delta = stats(session).median - stats(last).median;
  const comparison =
    stats(last).hits && stats(session).hits
      ? "<p>Median time " +
        (delta > 0 ? "+" : "") +
        delta.toFixed(2) +
        "s vs last session</p>"
      : "";
  const misses = session.filter((r) => !correct(r));
  main.innerHTML =
    '<div class="focus"><h1>' +
    names[mode] +
    "</h1><section>" +
    metrics(session) +
    comparison +
    (misses.length
      ? "<details open><summary>Review mistakes (" +
        misses.length +
        ")</summary>" +
        misses
          .map(
            (r) =>
              '<div class="row record">' +
              (r.i < 3 ? r.q.replace("?", r.answer) : r.q + " = " + r.answer) +
              "<small>Your answer " +
              (r.value ?? "skipped") +
              "</small></div>",
          )
          .join("") +
        btn("retry", "Retry mistakes", "active") +
        "</details>"
      : "<p>All answers correct</p>") +
    "</section><footer>" +
    btn("home", "Done") +
    btn("again", "Practice again", "primary") +
    "</footer></div>";
}
function progress() {
  shell("progress");
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - range + 1);
  const data = rows.filter((r) => !range || r.t >= since.getTime());
  const scores = targets.map((_, i) => mastery(rows, i));
  const daily = new Map();
  for (const r of data.filter((r) => r.i === skill && correct(r))) {
    const key = day(r.t);
    if (!daily.has(key)) daily.set(key, []);
    daily.get(key).push(r);
  }
  const points = [...daily].map(([date, a]) => [date, stats(a).median]);
  const max = Math.max(1, ...points.map((p) => p[1]));
  main.innerHTML =
    '<div class="row"><h1>Progress</h1><select id="range" aria-label="Period">' +
    [7, 30, 0]
      .map(
        (n) =>
          '<option value="' +
          n +
          '" ' +
          (range === n ? "selected" : "") +
          ">" +
          (n ? n + " days" : "All time") +
          "</option>",
      )
      .join("") +
    "</select></div><section><h3>Number sense</h3>" +
    metrics(data) +
    "<small>Median time includes correct answers only. " +
    scores.filter((m) => m.done).length +
    ' of 8 skills mastered overall.</small></section><section><div class="row"><b>Daily median</b><select id="skill" aria-label="Skill">' +
    targets
      .map(
        (_, i) =>
          '<option value="' +
          i +
          '" ' +
          (skill === i ? "selected" : "") +
          ">" +
          names[i] +
          "</option>",
      )
      .join("") +
    "</select></div>" +
    (points.length
      ? '<div class="chart">' +
        points
          .map(
            ([date, v]) =>
              '<div title="' +
              date +
              " · " +
              seconds(v) +
              '" style="height:' +
              (v / max) * 100 +
              '%"></div>',
          )
          .join("") +
        '</div><small class="row">' +
        points[0][0] +
        " · " +
        seconds(points[0][1]) +
        (points.length > 1
          ? "<span>" +
            points.at(-1)[0] +
            " · " +
            seconds(points.at(-1)[1]) +
            "</span>"
          : "") +
        "</small>"
      : "<p>No correct answers for this skill in this period yet.</p>") +
    "</section><h2>Skills</h2><section>" +
    scores
      .map((m, i) => {
        const s = stats(data.filter((r) => r.i === i));
        return (
          "<details><summary>" +
          names[i] +
          " · " +
          (m.done
            ? "Mastered"
            : m.count
              ? " " + m.percent + "% on target"
              : "Not started") +
          "</summary><p>" +
          s.count +
          " attempts · " +
          s.accuracy +
          " accuracy · " +
          seconds(s.median) +
          " median</p>" +
          bar(m.percent) +
          "<p>Target " +
          targets[i] +
          "s · Baseline " +
          m.count +
          "/50 · Qualifying days " +
          m.days +
          "/3</p>" +
          btn(i, "Practice", "active") +
          "</details>"
        );
      })
      .join("") +
    "<small>Mastery uses your latest 50 random attempts per skill across all dates. Reach 95% accuracy and 90% correct within target overall and on three days with at least five attempts each. Targeted retries only affect session and period statistics.</small></section><footer>" +
    btn("export", "Export data", "active") +
    btn("import", "Import data") +
    '<input hidden type=file accept=".json" id="file"></footer><p style="text-align:center">Saved in this browser. Import merges backups.</p>';
  $("#range").onchange = (e) => {
    range = +e.target.value;
    progress();
  };
  $("#skill").onchange = (e) => {
    skill = +e.target.value;
    progress();
  };
  $("#file").onchange = async (e) => {
    try {
      const batch = JSON.parse(await e.target.files[0].text());
      const seen = new Set(rows.map((r) => r.id));
      const add = [];
      for (const r of batch) {
        if (
          !valid(r.i, r.n) ||
          !Number.isSafeInteger(r.t) ||
          r.t < 0 ||
          r.t > Date.now() + 86400000 ||
          !Number.isSafeInteger(r.ms) ||
          r.ms < 0 ||
          typeof r.id !== "string" ||
          typeof r.review !== "boolean" ||
          !(r.value === null || Number.isFinite(r.value))
        )
          throw Error();
        if (!seen.has(r.id)) {
          add.push({ ...r, mode: typeof r.mode === "number" ? r.mode : null });
          seen.add(r.id);
        }
      }
      save(add);
      rows = rows.concat(add).sort((a, b) => a.t - b.t);
      progress();
    } catch {
      alert("Cannot import this file. Choose a MathFlow backup.");
    }
  };
}
document.onclick = (e) => {
  const k = e.target.closest("button")?.dataset.key;
  if (!k) return;
  if (k === "theme") {
    const dark = document.body.classList.toggle("dark");
    header.lastElementChild.innerHTML = icon(dark ? "sun" : "moon");
    localStorage.theme = dark ? "dark" : "light";
  } else if (view === "quiz") input(k);
  else if (k === "home") home();
  else if (k === "progress") progress();
  else if (k === "again") begin(mode);
  else if (k === "retry")
    begin(
      mode,
      session.filter((r) => !correct(r)),
    );
  else if (k === "import") $("#file").click();
  else if (k === "export") {
    const a = document.createElement("a");
    a.download = "mathflow-" + day(Date.now()) + ".json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(rows)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } else begin(+k);
};
document.onkeydown = (e) => {
  if (view !== "quiz" || e.ctrlKey || e.metaKey || e.altKey) return;
  const k =
    { Enter: "submit", Escape: "exit", Backspace: "erase" }[e.key] || e.key;
  if (
    k === "submit" &&
    document.activeElement.tagName === "BUTTON" &&
    document.activeElement.matches(":focus-visible") &&
    !entry
  )
    return;
  if (["submit", "exit", "erase"].includes(k) || /^[0-9.]$/.test(k)) {
    e.preventDefault();
    if (!e.repeat) input(k);
  }
};
document.onvisibilitychange = () => {
  if (view !== "quiz") return;
  if (document.hidden) paused = performance.now();
  else if (paused !== null) {
    start += performance.now() - paused;
    paused = null;
  }
};
try {
  document.body.classList.toggle("dark", localStorage.theme === "dark");
  const open = indexedDB.open("mathflow-number-sense", 1);
  open.onupgradeneeded = () =>
    open.result.createObjectStore("attempts", { keyPath: "id" });
  db = await new Promise((ok, fail) => {
    open.onsuccess = () => ok(open.result);
    open.onerror = fail;
  });
  const request = db.transaction("attempts").objectStore("attempts").getAll();
  rows = await new Promise((ok, fail) => {
    request.onsuccess = () => ok(request.result);
    request.onerror = fail;
  });
  rows.sort((a, b) => a.t - b.t);
} catch {
  warn();
}
home();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
