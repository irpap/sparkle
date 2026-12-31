const stage = document.querySelector('.mat');
const msgCard = stage.querySelector('.msg-card');
const calCard = stage.querySelector('.cal-card');
const mapCard = stage.querySelector('.map-card');
const islandTimer = document.querySelector('#island-timer');
const message = document.querySelector('#message');
const key = document.querySelector('#key');
const steps = document.querySelector('.intro nav');
const demoStatus = stage.querySelector('[role=status]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phrase = document.querySelector('#phrase');
const cue = document.querySelector('#cue');
const letters = document.querySelector('#letters');
const finalHtml = message.innerHTML;
const finalPlain = message.textContent.trim();

const scenes = {
  messages: {
    card: msgCard,
    recording: true,
    cue: 'Dictating in Messages',
    line: '“Hey! Let me check Thursday…”',
    startSec: 1,
    step: 'messages',
    duration: 2600,
    next: 'calendar'
  },
  calendar: {
    card: calCard,
    recording: true,
    cue: 'Still recording in Calendar',
    line: '“…actually I’ve got the dentist at six. How about Friday at seven?”',
    startSec: 8,
    step: 'calendar',
    duration: 2700,
    next: 'maps'
  },
  maps: {
    card: mapCard,
    recording: true,
    cue: 'Still recording in Maps',
    line: '“And the place is Kilo Kitchen, I’ll book us a table.”',
    startSec: 17,
    step: 'maps',
    duration: 2700,
    next: 'stopping'
  },
  stopping: {
    card: msgCard,
    recording: true,
    cue: 'Back in Messages · Stopping…',
    line: 'Putting your reply into Messages.',
    startSec: 23,
    step: 'messages',
    duration: 650,
    next: 'done'
  },
  done: {
    card: msgCard,
    recording: false,
    cue: 'Inserted in Messages',
    line: 'Tap the mic to replay. Your microphone stays off.',
    startSec: 0,
    step: 'done'
  }
};

const order = ['messages', 'calendar', 'maps', 'done'];
let stepTimer, clockTimer, elapsedSec = 0;

function formatClock(sec) {
  return '0:' + String(sec).padStart(2, '0');
}

function clearTimers() {
  clearTimeout(stepTimer);
  clearInterval(clockTimer);
}

const drawHero = makeOrbit(key.querySelector('.orbit'));
const runHero = orbitClock(key, dt => drawHero(dt, false, false));

function syncHeroOrbit(active) {
  if (active) drawHero(0, reduced.matches, false);
  runHero(active && !reduced.matches);
}

function show(name, { auto = false, announce = false } = {}) {
  clearTimers();
  const s = scenes[name] || scenes.done;
  const done = name === 'done';
  const stopping = name === 'stopping';
  stage.dataset.scene = name;
  if (s.recording) stage.dataset.recording = '';
  else delete stage.dataset.recording;
  if (stopping) stage.dataset.finishing = '';
  else delete stage.dataset.finishing;

  const prevCard = !msgCard.hidden ? msgCard : !calCard.hidden ? calCard : mapCard;
  msgCard.hidden = s.card !== msgCard;
  calCard.hidden = s.card !== calCard;
  mapCard.hidden = s.card !== mapCard;
  if (prevCard !== s.card && !reduced.matches && s.card.animate) {
    s.card.animate(
      [{ opacity: .55, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }
    );
  }

  if (done) message.innerHTML = finalHtml;
  else message.textContent = '';

  key.setAttribute('aria-pressed', String(s.recording));
  key.setAttribute('aria-label', s.recording ? 'Stop and insert message' : 'Replay dictation demo');
  syncHeroOrbit(s.recording);

  cue.textContent = s.cue;
  phrase.textContent = s.line;

  for (const step of steps.children) {
    if (step.dataset.step === s.step) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  }

  if (s.recording) {
    elapsedSec = s.startSec;
    islandTimer.textContent = formatClock(elapsedSec);
    clockTimer = setInterval(() => {
      elapsedSec += 1;
      islandTimer.textContent = formatClock(elapsedSec);
    }, 1000);
  }

  if (announce) {
    demoStatus.textContent = done ? 'Inserted in Messages. ' + finalPlain : s.cue + '. ' + s.line;
  }

  if (auto && s.next && !reduced.matches) {
    stepTimer = setTimeout(() => show(s.next, { auto: true, announce: s.next === 'done' }), s.duration);
  }
}

key.disabled = false;
steps.hidden = false;

key.addEventListener('click', () => {
  const current = stage.dataset.scene;
  if (current === 'done') {
    show('messages', { auto: true, announce: true });
  } else if (current !== 'stopping') {
    show('stopping', { auto: true, announce: false });
  }
});

letters.addEventListener('click', () => {
  clearTimers();
  syncHeroOrbit(false);
  delete stage.dataset.recording;
  key.setAttribute('aria-pressed', 'false');
  cue.textContent = 'abc';
  phrase.textContent = 'In Sparkle, abc opens a simple English keyboard.';
  demoStatus.textContent = phrase.textContent;
});

for (const step of steps.children) {
  step.addEventListener('click', () => {
    show(step.dataset.step, { auto: false, announce: true });
  });
}

reduced.addEventListener('change', () => {
  if (reduced.matches) show('done');
  else show('messages', { auto: true });
});

document.querySelector('.story').addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'Escape') {
    show('done', { announce: true });
    return;
  }
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !event.target.matches('button')) return;
  event.preventDefault();
  const cur = stage.dataset.scene === 'stopping' ? 'messages' : stage.dataset.scene;
  const index = order.indexOf(cur);
  const next = order[index + (event.key === 'ArrowRight' ? 1 : -1)];
  if (next) show(next, { auto: false, announce: true });
});

if (reduced.matches) {
  show('done');
} else {
  show('messages', { auto: true });
}

// A separate illustrative interruption. Only the saved portion is available.
const recovery = document.querySelector('.recovery');
const recoverKey = document.querySelector('#recover');
const fragment = document.querySelector('#saved-message');
const saved = 'Anna wants a freddo espresso medium with brown sugar, Tom wants a decaf iced oat flat white, Zoe wants an almond cappuccino with no foam, and Nick wants his freddo';
const recoverLabel = recoverKey.querySelector('span');
const recoverTitle = recoverLabel.textContent;
recovery.hidden = false;
recoverKey.addEventListener('click', () => {
  const inserted = recovery.classList.toggle('restored');
  observer?.unobserve(callMoment);
  if (inserted) finishMoment(callMoment);
  else playMoment(callMoment);
  fragment.textContent = inserted ? saved : '';
  recoverLabel.textContent = inserted ? 'Reset' : recoverTitle;
  recoverKey.setAttribute('aria-label', inserted ? 'Reset recovery demo' : 'Recover interrupted message');
  recovery.querySelector('[role=status]').textContent = inserted ? 'Recovered. ' + saved : 'Recovery demo reset.';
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
const longSeconds = 15 * 60 + 47;
const msPerSecond = 1000 / 250; // Demo speed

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
    seconds = Math.min(longSeconds, Math.floor(ms / msPerSecond));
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
  updateMoment(moment, moment === longMoment ? longSeconds * msPerSecond : 4000);
}

function playMoment(moment) {
  if (reduced.matches) return finishMoment(moment);
  clearInterval(running.get(moment));
  const duration = moment === longMoment ? longSeconds * msPerSecond : moment === callMoment ? 1750 : 4000;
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
  stopKey.setAttribute('aria-label', inserted ? 'Replay long dictation demo' : 'Stop long dictation demo');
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
for (const moment of moments) {
  const button = moment.querySelector('.replay');
  if (!button) continue;
  button.addEventListener('click', () => {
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
  let time = 0, speech = 0, quiet = 0, rest = 0;
  const clamp = n => Math.max(0, Math.min(1, n));

  return (dt, still, thinking = false) => {
    // Two phrases with short breaths. The first signal drop is mid-phrase.
    speech = thinking ? 0 : (speech + dt) % 10.2;
    const silent = thinking || (speech >= 4.4 && speech < 5.5) || speech >= 8.9;
    quiet = silent ? quiet + dt : 0;
    const syllable = Math.sin(speech * 10 + Math.sin(speech * 4.7));
    const voice = silent ? 0 : clamp(.68 + .46 * Math.sin(speech * 2.4) + .28 * Math.sin(speech * 5.3));
    const level = .1 + voice * (.06 + .18 * syllable * syllable);
    energy += (level - energy) * (1 - Math.exp(-dt / (level > energy ? .048 : .18)));
    swell += (energy - swell) * (1 - Math.exp(-dt / .28));
    if (!silent) {
      const targetPitch = .34 * Math.sin(speech * 2.7) + .1 * Math.sin(speech * 5);
      pitch += (targetPitch - pitch) * (1 - Math.exp(-dt / .22));
    }

    // RecordingMotion eases into a quiet drift after two seconds of silence.
    const x = clamp((quiet - 2) / 3);
    const target = x * x * x * (10 + x * (-15 + x * 6));
    const prior = rest;
    rest = target >= rest ? target : target + (rest - target) * Math.exp(-dt / .14);
    const motionTime = dt * (1 - .74 * (prior + rest) / 2);
    time += motionTime;
    travel += motionTime * (.46 + 2.45 * swell);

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
      style.opacity = still ? 0 : opacity * (.45 + .55 * depth) * (1 - .18 * rest);
      if (still || !opacity) return;
      style.left = (50 + x / 282 * 100) + '%';
      style.top = (50 + y / 70 * 100) + '%';
      style.width = (12 + depth * 10 + 12 * energy) / 282 * 100 + '%';
      const hue = k / 7 + .47 + time * .047 + pitch * .11;
      style.color = 'hsl(' + hue + 'turn 100% 58.5%)';
    });
  };
}

// Stop scheduling frames for a hidden tab, an offscreen demo or the ticket detour.
function orbitClock(element, update) {
  let visible = !('IntersectionObserver' in window);
  let enabled = false, previous, frame;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - previous;
    if (delta < 32) return;
    previous = now;
    update(Math.min(delta / 1000, .08), delta / 1000);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && enabled && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  document.addEventListener('visibilitychange', sync);
  if (!visible) {
    const visibility = new IntersectionObserver(entries => {
      const { intersectionRatio } = entries[entries.length - 1];
      if (intersectionRatio >= .45) visible = true;
      else if (intersectionRatio === 0) visible = false;
      sync();
    }, { threshold: [0, .45] });
    visibility.observe(element);
  }
  return value => {
    enabled = value;
    sync();
  };
}

function setupOfflineDemo(moment) {
  const signal = moment.querySelector('.signal');
  const network = signal.querySelector('.network');
  const bars = signal.querySelectorAll('.bars rect');
  const pill = signal.querySelector('.signal-pill');
  const live = signal.querySelector('.signal-live');
  const result = signal.querySelector('.signal-result');
  const caption = signal.querySelector('.signal-caption');
  const clock = signal.querySelector('.elapsed');
  const wave = signal.querySelector('.signal-wave');
  const replay = moment.querySelector('.replay');
  let timers = [], tickTimer;

  for (let i = 0; i < 34; i++) {
    const bar = document.createElement('i');
    bar.style.height = (22 + 74 * Math.abs(Math.sin(i * 2.9) * Math.cos(i * .41))) + '%';
    bar.style.animationDelay = -(i % 8) * .085 + 's';
    wave.append(bar);
  }

  function setBars(count) {
    bars.forEach((b, i) => b.classList.toggle('lit', i < count));
    network.textContent = count ? '5G' : 'No Service';
    if (count === 0) signal.dataset.offline = '';
    else delete signal.dataset.offline;
  }

  function stopAll() {
    timers.forEach(clearTimeout);
    timers = [];
    clearInterval(tickTimer);
  }

  function showDone() {
    stopAll();
    setBars(0);
    signal.dataset.phase = 'done';
    pill.textContent = 'Transcribed offline';
    live.hidden = true;
    result.hidden = false;
  }

  function play() {
    stopAll();
    if (reduced.matches) return showDone();
    signal.dataset.phase = 'recording';
    pill.textContent = 'Recording on iPhone';
    live.hidden = false;
    result.hidden = true;
    let sec = 12;
    setElapsed(clock, sec);
    setBars(3);
    caption.textContent = 'Speaking on the train…';
    tickTimer = setInterval(() => {
      sec += 3;
      setElapsed(clock, sec);
    }, 350);

    timers.push(setTimeout(() => {
      setBars(2);
      caption.textContent = 'Entering tunnel · 2 bars…';
    }, 1100));
    timers.push(setTimeout(() => {
      setBars(1);
      caption.textContent = '1 bar…';
    }, 2200));
    timers.push(setTimeout(() => {
      setBars(0);
      caption.textContent = 'No Service. Still listening…';
    }, 3300));
    timers.push(setTimeout(() => {
      caption.textContent = 'Tap Stop · Saving offline…';
    }, 4800));
    timers.push(setTimeout(showDone, 5400));
  }

  replay.hidden = reduced.matches;
  replay.addEventListener('click', play);

  if (reduced.matches) {
    showDone();
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.intersectionRatio >= .45)) {
        io.disconnect();
        play();
      }
    }, { threshold: .45 });
    io.observe(moment);
  } else {
    play();
  }

  reduced.addEventListener('change', () => {
    replay.hidden = reduced.matches;
    if (reduced.matches) showDone();
  });
}

setupOfflineDemo(document.querySelector('#offline .moment'));
