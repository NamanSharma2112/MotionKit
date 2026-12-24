// Runs in the page before anything else. Time only moves when __step() says so,
// so frame i is the same picture on every machine and in every partial render.
(() => {
  let now = 0, id = 1, seed = 7;
  const rafs = new Map(), timers = new Map(), started = new WeakMap();
  const channel = new MessageChannel(), waiting = [];
  channel.port1.onmessage = () => waiting.shift()?.();
  const settle = () => new Promise((r) => { waiting.push(r); channel.port2.postMessage(0); });
  performance.now = () => now;
  Date.now = () => 1.75e12 + now;
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  window.requestAnimationFrame = (f) => (rafs.set(++id, f), id);
  window.cancelAnimationFrame = (i) => rafs.delete(i);
  window.setTimeout = (f, d = 0, ...a) => (timers.set(++id, { at: now + d, f, a }), id);
  window.setInterval = (f, d = 0, ...a) => (timers.set(++id, { at: now + d, f, a, every: Math.max(d, 1) }), id);
  window.clearTimeout = window.clearInterval = (i) => timers.delete(i);
  window.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) { queueMicrotask(() => this.cb([{ target: el, isIntersecting: true, intersectionRatio: 1, boundingClientRect: el.getBoundingClientRect() }], this)); }
    unobserve() {} disconnect() {} takeRecords() { return []; }
  };
  // Without WAAPI, Motion animates in JS, on this clock.
  delete Element.prototype.animate;
  window.__step = async (t, draw) => {
    now = t;
    for (const [i, x] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      if (x.at > now || !timers.has(i)) continue;
      if (x.every) x.at += x.every; else timers.delete(i);
      x.f(...x.a);
    }
    draw(t / 1000);
    await settle();
    const due = [...rafs.values()]; rafs.clear();
    for (const f of due) f(now);
    await settle();
    for (const a of document.getAnimations()) {
      if (!started.has(a)) { started.set(a, now); a.pause(); }
      a.currentTime = now - started.get(a);
    }
  };
})();
