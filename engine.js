export const names = [
  "Make 10",
  "Make 100",
  "Make 1,000",
  "Double 2 digits",
  "Double 3 digits",
  "Half 2 digits",
  "Half 3 digits",
  "Half odd numbers",
  "Mixed practice",
];
export const targets = [1, 1.5, 2.5, 1.5, 2.5, 1.5, 2.5, 2];
export const random = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[random(a.length)];
export const day = (t) => new Date(t).toLocaleDateString("sv-SE");
export function valid(i, n) {
  if (!Number.isInteger(i) || i < 0 || i > 7 || !Number.isInteger(n))
    return false;
  const low = [1, 10, 100, 10, 100, 10, 100, 11][i];
  return (
    n >= low &&
    n < low * 10 &&
    (i < 5 || n % 2 === Number(i === 7)) &&
    (i !== 7 || n < 100)
  );
}
export function fact(i, n) {
  const base = 10 ** (i + 1);
  return {
    i,
    n,
    q:
      i < 3
        ? n + " + ? = " + base.toLocaleString("en-US")
        : n + (i < 5 ? " × 2" : " ÷ 2"),
    answer: i < 3 ? base - n : i < 5 ? n * 2 : n / 2,
  };
}
export const correct = (r) => r.value === fact(r.i, r.n).answer;
export const fast = (r) => correct(r) && r.ms <= targets[r.i] * 1000;
export function question(i, history, last) {
  const roll = Math.random();
  const pool = history
    .filter((r) => r.i === i)
    .slice(-50)
    .filter(
      (r) =>
        r.n !== last && (roll < 0.2 ? !correct(r) : correct(r) && !fast(r)),
    );
  if (roll < 0.5 && pool.length)
    return { ...fact(i, pick(pool).n), review: true };
  const low = [1, 10, 100, 10, 100, 10, 100, 10][i];
  let n;
  do {
    n = low + random(low * 9);
  } while (!valid(i, n) || n === last);
  return { ...fact(i, n), review: false };
}
export function stats(rows) {
  const times = rows
    .filter(correct)
    .map((r) => r.ms)
    .sort((a, b) => a - b);
  const n = times.length;
  return {
    count: rows.length,
    hits: n,
    accuracy: rows.length ? Math.round((n * 100) / rows.length) + "%" : "—",
    median: n
      ? (times[Math.floor(n / 2)] + times[Math.floor((n - 1) / 2)]) / 2000
      : 0,
  };
}
export function mastery(rows, i) {
  const sample = rows.filter((r) => r.i === i && !r.review).slice(-50);
  const scores = new Map();
  for (const r of sample) {
    const k = day(r.t);
    const list = scores.get(k) || [];
    list.push(r);
    scores.set(k, list);
  }
  const passes = (a) =>
    a.filter(correct).length >= a.length * 0.95 &&
    a.filter(fast).length >= a.length * 0.9;
  const days = [...scores.values()].filter(
    (a) => a.length >= 5 && passes(a),
  ).length;
  const count = sample.length;
  return {
    count,
    days,
    percent: count ? Math.round((sample.filter(fast).length * 100) / count) : 0,
    done: count === 50 && passes(sample) && days >= 3,
  };
}
