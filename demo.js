const stage = document.querySelector('.mat');
const messages = stage.querySelector('.messages');
const pass = stage.querySelector('.pass');
const dock = stage.querySelector('.dock');
const key = document.querySelector('#key');
const check = document.querySelector('#check');
const back = document.querySelector('#back');
const reset = stage.querySelector('.reset');
const steps = document.querySelector('.intro nav');
const demoStatus = stage.querySelector('[role=status]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const start = 'Hey Maya, I’m taking the early train on Saturday so we have the whole afternoon.';
const detail = 'Train 408 gets in at 10:42 on track 6.';
const end = 'Meet me by the north doors if you can, and I’ll bring coffee.';
const whole = [start, detail, end].join(' ');
const order = ['ready', 'talk', 'ticket', 'return', 'done'];
const phrase = document.querySelector('#phrase');
const cue = document.querySelector('#cue');
const letters = document.querySelector('#letters');
const invitation = cue.textContent;
const reassurance = phrase.textContent;
let pauseTimer, insertTimer;

function previewSpeech(line) {
  phrase.replaceChildren();
  const split = line.indexOf(' ', Math.floor(line.length / 2));
  phrase.append(line.slice(0, split));
  const tail = document.createElement('span');
  tail.textContent = line.slice(split);
  phrase.append(tail);
}

function stopDemo(focus) {
  const partial = stage.dataset.scene !== 'return';
  const insert = () => show('done', { focus, partial });
  if (reduced.matches) return insert();
  clearTimeout(pauseTimer);
  stage.dataset.finishing = '';
  check.disabled = true;
  key.setAttribute('aria-disabled', 'true');
  insertTimer = setTimeout(insert, 350);
}

// Fixed coordinates keep the constellation still when motion is reduced.
const colors = ['#ff6b8b', '#ffd166', '#b388ff', '#5bffb0'];
const lights = document.querySelector('#lights');
[[42, 44], [59, 18], [79, 56], [88, 30], [109, 12], [199, 34], [225, 15],
 [164, 64], [238, 48], [177, 14], [21, 21], [98, 50], [261, 29], [211, 57]]
  .forEach(([x, y], i) => {
    const light = document.createElementNS(lights.namespaceURI, 'circle');
    light.setAttribute('class', 'light');
    light.setAttribute('cx', x);
    light.setAttribute('cy', y);
    light.setAttribute('r', 1.9 + (i % 3) * .85);
    light.style.color = colors[i % 4];
    light.setAttribute('fill', 'currentColor');
    light.style.setProperty('--delay', (-i * .23) + 's');
    lights.append(light);
  });

function switchApps(away) {
  const panel = away ? pass : messages;
  dock.getAnimations().forEach(animation => animation.cancel());
  dock.inert = away;
  dock.classList.toggle('leaving', away);
  if (reduced.matches) {
    dock.hidden = away;
    return;
  }
  const timing = { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' };
  const slide = { transform: 'translateX(' + (away ? 16 : -16) + 'px)' };
  panel.animate([{ opacity: 0, ...slide }, { opacity: 1 }], timing);
  dock.hidden = false;
  const motion = { transform: 'translateY(100%)' };
  const transition = dock.animate([{ opacity: 1 }, { opacity: 0, ...motion }],
    { ...timing, direction: away ? 'normal' : 'reverse', fill: 'forwards' });
  transition.onfinish = () => {
    if (stage.dataset.scene === 'ticket') dock.hidden = true;
    transition.cancel();
  };
}

function show(scene, { focus = false, partial = false } = {}) {
  clearTimeout(pauseTimer);
  clearTimeout(insertTimer);
  delete stage.dataset.finishing;
  key.removeAttribute('aria-disabled');
  const previous = stage.dataset.scene;
  const away = scene === 'ticket';
  const done = scene === 'done';
  const ready = scene === 'ready';
  const active = !ready && !done;
  const paused = scene === 'pause';
  const returned = scene === 'return';
  const text = partial ? start : whole;
  stage.dataset.scene = scene;

  messages.hidden = away;
  pass.hidden = !away;
  if (away !== (previous === 'ticket')) switchApps(away);
  reset.hidden = ready;
  check.disabled = ready;
  check.hidden = done || returned;
  key.setAttribute('aria-pressed', String(active));
  if (ready) key.setAttribute('aria-describedby', 'cue phrase');
  else key.removeAttribute('aria-describedby');
  key.setAttribute('aria-label', active ? 'Stop and insert message' : 'Start demo dictation');
  document.querySelector('#message').textContent = done ? text : '';
  cue.textContent = ready ? invitation :
    paused ? 'Pause to think' : returned ? 'Sample speech · Tap Stop to insert' :
    done ? 'Inserted in Messages' : 'Sample speech';
  if (scene === 'talk' || away || returned) {
    previewSpeech(away ? detail : returned ? end : start);
  } else {
    phrase.textContent = ready ? reassurance :
      done ? 'Tap the mic to run it again.' : start;
  }

  const current = paused || returned ? 'talk' : scene;
  for (const step of steps.children) {
    if (step.dataset.step === current) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  }

  demoStatus.textContent = ready ? 'Demo reset. Ready to dictate.' :
    done ? 'Inserted in Messages. ' + text :
    away ? 'Still recording in the ticket app. ' + detail :
    returned ? 'Back in Messages. ' + end + ' Tap stop to insert the message.' :
    paused ? 'Paused to think. Recording continues.' :
    'Sample dictation. ' + start + ' Check the ticket while Sparkle records.';

  if (focus) {
    const target = away ? back : scene === 'talk' ? check : key;
    target.focus({ preventScroll: true });
    // The key slides up from outside the screen. Scrolling to its starting
    // position would move the entire page when coming back from the ticket.
    const phone = stage.querySelector('.phone');
    if (target === check || target === back) {
      target.scrollIntoView({ block: 'nearest' });
    } else if (phone.getBoundingClientRect().bottom > innerHeight + 1) {
      phone.scrollIntoView({ block: 'end' });
    } else if (target.getBoundingClientRect().top < 0) {
      target.scrollIntoView({ block: 'nearest' });
    }
  }

  if (scene === 'talk' && !reduced.matches) {
    pauseTimer = setTimeout(() => show('pause'), 4400);
  }
}

key.disabled = false;
steps.hidden = false;
key.addEventListener('click', event => {
  if (stage.hasAttribute('data-finishing')) return;
  if (key.getAttribute('aria-pressed') === 'true') stopDemo(event.detail === 0);
  else show('talk', { focus: event.detail === 0 });
});
letters.addEventListener('click', () => {
  clearTimeout(pauseTimer);
  cue.textContent = 'abc';
  phrase.textContent = 'In Sparkle, abc opens a simple English keyboard.';
  demoStatus.textContent = phrase.textContent;
});
check.addEventListener('click', () => show('ticket', { focus: true }));
back.addEventListener('click', () => show('return', { focus: true }));
reset.addEventListener('click', () => show('ready', { focus: true }));
for (const step of steps.children) {
  step.addEventListener('click', () => show(step.dataset.step));
}
reduced.addEventListener('change', () => clearTimeout(pauseTimer));

document.querySelector('.story').addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'Escape') {
    show('ready', { focus: true });
    return;
  }
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !event.target.matches('button')) return;
  event.preventDefault();
  const scene = stage.dataset.scene;
  const index = order.indexOf(scene === 'pause' ? 'talk' : scene);
  const next = order[index + (event.key === 'ArrowRight' ? 1 : -1)];
  if (next) show(next, { focus: true });
});

// A separate illustrative interruption. Only the saved portion is available.
const recovery = document.querySelector('.recovery');
const recoverKey = document.querySelector('#recover');
const fragment = document.querySelector('#saved-message');
const saved = 'I’ve got the bread and the lemons. Can you pick up some coffee on your way home? And if you see the';
const recoverLabel = recoverKey.querySelector('span');
const recoverTitle = recoverLabel.textContent;
recovery.hidden = false;
recoverKey.addEventListener('click', () => {
  const inserted = recovery.classList.toggle('restored');
  observer?.unobserve(callMoment);
  if (inserted) finishMoment(callMoment);
  else playMoment(callMoment);
  fragment.textContent = inserted ? saved : '';
  recoverLabel.textContent = inserted ? reset.textContent : recoverTitle;
});

// The remaining samples run once on entry. Only the visitor can insert a draft.
const lockMoment = document.querySelector('#locked .moment');
const longMoment = document.querySelector('#long .moment');
const callMoment = document.querySelector('#call .moment');
const caller = recovery.querySelector('.caller');
const speed = longMoment.querySelector('.speed');
const speedLabel = speed.lastChild.textContent;
const stopKey = document.querySelector('#stop');
const pages = longMoment.querySelector('.pages');
const draft = document.querySelector('#long-draft');
const draftStatus = longMoment.querySelector('[role=status]');
const running = new Map();

for (const meter of document.querySelectorAll('.meter')) {
  for (let i = 0; i < 53; i++) {
    const bar = document.createElement('i');
    bar.style.height = (15 + 82 * Math.abs(Math.sin(i * 3.9) * Math.sin(i * .21))) + '%';
    bar.style.animationDelay = -(i % 9) * .075 + 's';
    meter.append(bar);
  }
}

function updateMoment(moment, ms) {
  if (moment === callMoment) {
    const ringing = ms < 1600;
    moment.classList.toggle('ringing', ringing);
    caller.textContent = ringing ? 'Incoming call' : 'Missed call';
    return;
  }
  let seconds;
  if (moment === longMoment) {
    seconds = Math.min(900, Math.floor(ms / 4));
  } else {
    seconds = 80 + Math.floor(ms / 1000);
    moment.classList.toggle('unlocked', ms < 950);
  }
  const clock = moment.querySelector('.elapsed');
  setElapsed(clock, seconds);
}

function setElapsed(clock, seconds) {
  const value = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
  if (clock.textContent !== value) clock.textContent = value;
}

function finishMoment(moment) {
  clearInterval(running.get(moment));
  running.delete(moment);
  moment.classList.remove('playing');
  updateMoment(moment, 4000);
}

function playMoment(moment) {
  if (reduced.matches) return finishMoment(moment);
  clearInterval(running.get(moment));
  const duration = moment === longMoment ? 3600 : moment === callMoment ? 1750 : 4000;
  const startTime = performance.now();
  moment.classList.add('playing');
  updateMoment(moment, 0);
  running.set(moment, setInterval(() => {
    const ms = performance.now() - startTime;
    if (ms >= duration) finishMoment(moment);
    else updateMoment(moment, ms);
  }, moment === longMoment ? 60 : 100));
}

stopKey.disabled = false;
stopKey.addEventListener('click', () => {
  const inserted = pages.hidden;
  longMoment.classList.toggle('inserted', inserted);
  observer?.unobserve(longMoment);
  stopKey.querySelector('.stop-action span').textContent = inserted ? 'Replay' : 'Stop';
  pages.hidden = !inserted;
  speed.lastChild.textContent = inserted ? draft.getAttribute('aria-label') : speedLabel;
  if (inserted) {
    finishMoment(longMoment);
    draft.scrollTop = 0;
    pages.classList.remove('at-end');
    draftStatus.textContent = 'Sample draft inserted in Notes.';
    if (document.activeElement === stopKey) draft.focus({ preventScroll: true });
  } else {
    playMoment(longMoment);
    draftStatus.textContent = 'Demo reset.';
  }
});
draft.addEventListener('scroll', () => {
  pages.classList.toggle('at-end', draft.scrollTop + draft.clientHeight >= draft.scrollHeight - 2);
});

const moments = [lockMoment, longMoment, callMoment];
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const { target, intersectionRatio } of entries) {
    if (intersectionRatio >= .45) {
      observer.unobserve(target);
      if (!target.classList.contains('inserted') && !target.querySelector('.restored')) playMoment(target);
    }
  }
}, { threshold: .45 }) : null;

function prepareMoments() {
  observer?.disconnect();
  for (const moment of moments) {
    finishMoment(moment);
    if (!reduced.matches && !moment.classList.contains('inserted') && !moment.querySelector('.restored')) {
      observer?.observe(moment);
    }
    const replay = moment.querySelector('.replay');
    if (replay) replay.hidden = reduced.matches;
  }
}
for (const button of document.querySelectorAll('.moment .replay')) {
  button.addEventListener('click', () => {
    const moment = button.closest('.moment');
    observer?.unobserve(moment);
    playMoment(moment);
  });
}
prepareMoments();
reduced.addEventListener('change', prepareMoments);

// Match RecordingMotion.OrbitFrame and RecordingStopButton on a 282 × 70 key.
// Only the level and pitch are simulated. The demo never opens the mic.
function makeOrbit(surface) {
  const halo = surface.querySelector('.halo');
  const rim = surface.querySelector('.rim');
  const jewels = Array.from({ length: 7 }, () => {
    const jewel = document.createElement('i');
    surface.append(jewel);
    return jewel.style;
  });
  let energy = .1, swell = .1, pitch = 0, travel = 0;
  const clamp = n => Math.max(0, Math.min(1, n));

  return (time, dt, still) => {
    const syllable = Math.sin(time * 10 + Math.sin(time * 4.7));
    const voice = clamp(.68 + .46 * Math.sin(time * 2.4) + .28 * Math.sin(time * 5.3));
    const level = .1 + voice * (.18 + .52 * syllable * syllable);
    const targetPitch = .34 * Math.sin(time * 2.7) + .1 * Math.sin(time * 5);
    energy += (level - energy) * (1 - Math.exp(-dt / (level > energy ? .048 : .18)));
    swell += (energy - swell) * (1 - Math.exp(-dt / .28));
    pitch += (targetPitch - pitch) * (1 - Math.exp(-dt / .22));
    travel += dt * (.46 + 2.45 * swell);

    const diameter = still ? 52 : 49 + Math.min(12, 14 * energy);
    halo.style.width = (diameter + 10) / 282 * 100 + '%';
    halo.style.transform = 'translate(-50%, -50%) rotate(' + (still ? 0 : travel * .7 + pitch) + 'rad)';
    halo.style.opacity = still ? .58 : .27 + .62 * energy;
    rim.style.width = (diameter + 44) / 2 / 282 * 100 + '%';

    jewels.forEach((style, k) => {
      const phase = k * 2.4 + travel * (.78 + k * .085);
      const depth = .5 + .5 * Math.sin(phase + k * .3);
      const breadth = Math.min(282 * .45, 37 + 88 * swell + 11 * Math.sin(phase * 2.3 + k));
      const x = Math.cos(phase) * breadth;
      const y = Math.sin(phase) * (25 + energy * 31 + 9 * Math.sin(k + travel));
      const edge = clamp((39 - Math.abs(y)) / 12);
      const opacity = clamp((Math.hypot(x, y) - 21) / 7) * edge;
      style.opacity = still ? 0 : opacity * (.45 + .55 * depth);
      if (still || !opacity) return;
      style.left = (50 + x / 282 * 100) + '%';
      style.top = (50 + y / 70 * 100) + '%';
      style.width = (12 + depth * 10 + 12 * energy) / 282 * 100 + '%';
      const hue = k / 7 + .47 + time * .047 + pitch * .11;
      style.color = 'hsl(' + hue + 'turn 100% 58.5%)';
    });
  };
}

function setupOfflineDemo(moment) {
  const draw = makeOrbit(moment.querySelector('.signal-key'));
  const clock = moment.querySelector('.elapsed');
  const network = moment.querySelector('.network');
  const bars = moment.querySelectorAll('.bars rect');
  const control = moment.querySelector('.motion-control');
  let visible = false, paused = false;
  let frame, previous, elapsed = 0, count = -1;

  function render(dt) {
    const next = Math.max(0, 3 - Math.floor(elapsed / .6));
    if (count !== next) {
      count = next;
      network.textContent = count ? '5G' : 'No Service';
      bars.forEach((bar, i) => bar.classList.toggle('lit', i < count));
    }
    setElapsed(clock, 20 + Math.floor(elapsed));
    draw(elapsed, dt, paused && reduced.matches);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - previous;
    if (delta < 32) return;
    previous = now;
    elapsed += delta / 1000;
    render(Math.min(delta / 1000, .08));
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !paused && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
    control.classList.toggle('paused', paused);
    control.setAttribute('aria-label', paused ? 'Play offline demo' : 'Pause offline demo');
  }

  function applyPreference() {
    paused = reduced.matches;
    elapsed = paused ? 4 : 0;
    render(0);
    sync();
  }

  control.hidden = false;
  control.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', applyPreference);
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      const { intersectionRatio } = entries[entries.length - 1];
      if (intersectionRatio >= .45) visible = true;
      else if (intersectionRatio === 0) visible = false;
      sync();
    }, { threshold: [0, .45] });
    visibility.observe(moment);
  } else {
    visible = true;
  }
  applyPreference();
}

setupOfflineDemo(document.querySelector('#offline .moment'));
