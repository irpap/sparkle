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
  fragment.textContent = inserted ? saved : '';
  recoverLabel.textContent = inserted ? reset.textContent : recoverTitle;
});

if (!reduced.matches && 'IntersectionObserver' in window) {
  const hint = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      recovery.classList.add('invite');
      hint.disconnect();
    }
  }, { threshold: .8 });
  hint.observe(recoverKey);
}
