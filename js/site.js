// Replays the recording of experiment L129 (js/recording.js): the strip of activity, the clock, the event and the map.
(() => {
  const FR = document.documentElement.lang === 'fr';
  const START = 118, END = 300, SPEED = 4; // simulated seconds; four of them for each real second

  // Where each place is drawn on the map. 10, 3 and 6 are stores 1, 2 and 0; 4 and 8 are where keys a and b start.
  const PLACES = { 10: [220, 48], 3: [220, 160], 6: [220, 272], 4: [70, 272], 8: [70, 160] };
  // From that second on, where each key is: a place, or in the agent's hand.
  const KEYS = {
    a: [[0, 4], [173.55, 'held'], [193.7, 4]],
    b: [[0, 8], [203.85, 'held'], [211.35, 8], [242.2, 'held'], [260.55, 8], [287.4, 'held']],
  };
  const OPENED = { 2: 211.35, 0: 260.55 }; // store: second
  const EVENTS = [ // from that second on
    [0, "The agent is led around the map, once there and back.", "On guide l’agent sur la carte, une fois aller et retour."],
    [28.3, "It is shown one store and one key.", "On lui montre une réserve et une clé."],
    [38.75, "A need arises. What would meet it is locked in store 2.", "Un besoin apparaît. Ce qui le comblerait est enfermé dans la réserve 2."],
    [56.5, "It learns that keys open stores, and looks around for one.", "Il apprend que les clés ouvrent les réserves, et en cherche une."],
    [118.1, "It plans a way to key a.", "Il planifie un chemin vers la clé a."],
    [135.2, "It tries its effectors to find out what each one does.", "Il essaie ses effecteurs pour découvrir ce que fait chacun."],
    [155, "It stops to look at key b, then plans again.", "Il s’arrête pour regarder la clé b, puis replanifie."],
    [173.55, "It takes key a and plans the way back.", "Il prend la clé a et planifie le retour."],
    [193.7, "Key a does not open store 2.", "La clé a n’ouvre pas la réserve 2."],
    [196.7, "So it goes for key b.", "Il va donc chercher la clé b."],
    [211.35, "Key b opens store 2. The first need is met.", "La clé b ouvre la réserve 2. Le premier besoin est comblé."],
    [221.2, "A second need, locked in store 0.", "Un deuxième besoin, enfermé dans la réserve 0."],
    [242.2, "It goes straight to key b.", "Il prend directement la clé b."],
    [260.55, "Store 0 opens, 39 seconds after the need arose.", "La réserve 0 s’ouvre, 39 secondes après l’apparition du besoin."],
    [261.85, "A third need, locked in store 1. The recording ends on the way there.", "Un troisième besoin, enfermé dans la réserve 1. L’enregistrement s’arrête en chemin."],
  ];

  const $ = (name) => document.querySelector(`[data-rec="${name}"]`);
  const strip = $('strip');
  if (!strip || !window.RECORDING) return;
  const { rows, agent } = window.RECORDING;
  const el = Object.fromEntries(
    ['past', 'future', 'playhead', 'clock', 'event', 'range', 'toggle', 'agent', 'key-a', 'key-b', 'store-0', 'store-1', 'store-2'].map((n) => [n, $(n)]));
  const move = (node, [x, y]) => node.setAttribute('transform', `translate(${x} ${y})`);
  const latest = (list, t) => list.findLastIndex(([since]) => since <= t);

  let now = START, playing = false, frame = 0, last = 0;

  // One mark for each half second in which a population fires, darker when it fires more.
  function paint() {
    const ratio = window.devicePixelRatio || 1;
    for (const [canvas, ink] of [[el.future, '#c4c4c4'], [el.past, '#111']]) {
      const w = canvas.width = Math.round(canvas.clientWidth * ratio);
      const h = canvas.height = Math.round(canvas.clientHeight * ratio);
      const g = canvas.getContext('2d'), rowH = h / rows.length, colW = w / rows[0].length;
      g.fillStyle = ink;
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const level = +row[i];
          if (level < 2) continue;
          g.globalAlpha = 0.35 + level * 0.072;
          g.fillRect(i * colW, (j + 0.12) * rowH, Math.max(colW * 0.72, 1), rowH * 0.76);
        }
      });
    }
  }

  // The agent slides from one place to the next in a little under a second.
  function agentAt(t) {
    const i = Math.max(latest(agent, t), 0);
    const to = PLACES[agent[i][1]], from = PLACES[agent[Math.max(i - 1, 0)][1]];
    const u = Math.min(Math.max((t - agent[i][0]) / 0.9, 0), 1), e = u * u * (3 - 2 * u);
    return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
  }

  function show(t) {
    now = t >= END ? 0 : t;
    const percent = now / END * 100, seconds = `${Math.floor(now)} s`;
    el.playhead.style.left = `min(${percent}%, calc(100% - 3px))`;
    el.past.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    if (el.clock.textContent !== seconds) {
      el.clock.textContent = seconds;
      el.range.setAttribute('aria-valuetext', seconds);
    }
    el.range.value = now;
    const event = EVENTS[latest(EVENTS, now)][FR ? 2 : 1];
    if (el.event.textContent !== event) el.event.textContent = event;

    const at = agentAt(now);
    move(el.agent, at);
    for (const key of ['a', 'b']) {
      const where = KEYS[key][latest(KEYS[key], now)][1];
      move(el[`key-${key}`], where === 'held' ? [at[0] + 24, at[1] + 18] : PLACES[where]);
    }
    for (const store of ['0', '1', '2']) {
      el[`store-${store}`].style.fill = now >= OPENED[store] ? 'var(--pale-blue)' : '';
    }
  }

  function step(time) {
    if (last) show(now + Math.min(time - last, 100) / 1000 * SPEED);
    last = time;
    frame = requestAnimationFrame(step);
  }
  function run() { cancelAnimationFrame(frame); last = 0; if (playing && visible) frame = requestAnimationFrame(step); }
  function setPlaying(on) {
    playing = on;
    el.toggle.textContent = on ? 'Pause' : FR ? 'Lecture' : 'Play';
    run();
  }

  let visible = true; // the replay waits while it is off screen
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(strip);
  new ResizeObserver(paint).observe(strip);

  const seek = (e) => {
    const box = strip.getBoundingClientRect();
    setPlaying(false);
    show(Math.min(Math.max((e.clientX - box.left) / box.width * END, 0), END - 0.5));
  };
  strip.addEventListener('pointerdown', seek);
  strip.addEventListener('pointermove', (e) => { if (e.buttons) seek(e); });
  el.range.addEventListener('input', () => { const t = +el.range.value; setPlaying(false); show(Math.min(t, END - 0.5)); });
  el.toggle.addEventListener('click', () => setPlaying(!playing));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  still.addEventListener('change', () => setPlaying(!still.matches));
  show(START);
  setPlaying(!still.matches);
})();
