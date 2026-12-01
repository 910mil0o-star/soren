/* =========================================================
   GAME ENGINE: shows the story from story.js.
   ========================================================= */
const $ = (id) => document.getElementById(id);

const TYPE_SPEED = 22; // milliseconds per letter (same as the first game)
const SAVE_KEY = "dreamingIsle.save";
const ENDINGS_KEY = "dreamingIsle.endings";
const ENDING_IDS = Object.keys(STORY).filter((id) => STORY[id].ending);
const TONES = { good: "A bright ending", bitter: "A bittersweet ending", bad: "A hard ending", secret: "The secret best ending" };

const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) => (calmMotion.matches ? 30 : ms);

let state = null;
let session = 0;          // goes up whenever we leave a scene early, to cancel old timers
let busy = false;         // true while a transition is playing
let typingTimer = null;
let isTyping = false;
let letters = [];
let choiceLock = 0;       // stops a double tap from picking a choice by accident
let chapterTimer = null;
let cinema = null;

/* ---------- Saving (the game still works if storage is blocked) ---------- */
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch (error) { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch (error) { /* playing without saving */ }
}
function validSave(save) {
  return Boolean(save && STORY[save.scene] && STORY[save.scene].lines &&
    Number.isInteger(save.line) && STORY[save.scene].lines[save.line] &&
    Array.isArray(save.flags) && Array.isArray(save.log));
}
let savedGame = load(SAVE_KEY);
if (!validSave(savedGame)) savedGame = null;
const storedEndings = load(ENDINGS_KEY);
let foundEndings = Array.isArray(storedEndings) ? storedEndings.filter((id) => ENDING_IDS.includes(id)) : [];

function autosave() {
  savedGame = JSON.parse(JSON.stringify(state));
  store(SAVE_KEY, savedGame);
}

/* ---------- Small helpers ---------- */
function replay(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function makeButton(label, onClick, className) {
  const button = el("button", className, label);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}
// Runs something later, unless the player has left in the meantime
function later(ms, action) {
  const mine = session;
  setTimeout(() => { if (mine === session) action(); }, ms);
}

/* ---------- Characters on stage ---------- */
const actors = {};  // who is on stage right now

// A little symbol beside the head, like in comics
const EMOTES = {
  happy: "✦", surprise: "!", angry: "╬", sad: " ", think: "?", shy: "///",
  sweat: "〃", determined: "✸", sleepy: "z z"
};
// Where each head is, as a fraction of the picture (for the symbols)
const HEADS = { kai: [.74, .12], pia: [.84, .12], gus: [.62, .12], vell: [.36, .10] };

function buildActor(who) {
  const person = CHARACTERS[who];
  const actor = el("div", "actor off");
  actor.dataset.who = who;
  actor.dataset.side = person.side;
  const body = el("div", "body");
  const art = el("div", "art");
  const base = el("img");
  base.src = person.image;
  base.alt = person.name;
  const mouth = el("img", "mouth");
  mouth.src = person.mouth;
  mouth.alt = "";
  art.append(base, mouth);
  const emote = el("div", "emote");
  body.append(art, emote);
  actor.appendChild(body);
  return actor;
}

// Puts the emote beside the head, using where the picture really is on screen
function placeEmote(actor) {
  const img = actor.querySelector("img");
  if (!img.naturalWidth) return;
  const box = img.parentElement;
  const scale = Math.min(box.clientWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  const [x, y] = HEADS[actor.dataset.who];
  const emote = actor.querySelector(".emote");
  emote.style.left = img.offsetLeft + (img.offsetWidth - w) / 2 + w * x + "px";
  emote.style.top = img.offsetTop + (img.offsetHeight - h) + h * y + "px";
}

function removeActor(who, instant) {
  const actor = actors[who];
  if (!actor) return;
  delete actors[who];
  if (instant) { actor.remove(); return; }
  actor.classList.add("off", "leaving"); // walks off the screen, then goes
  setTimeout(() => actor.remove(), wait(600));
}
function clearStage(instant = true) {
  Object.keys(actors).forEach((who) => removeActor(who, instant));
  if (instant) $("stage").innerHTML = "";
}

// Brings a character on, if needed. Only one can stand on each side.
function enterActor(who) {
  if (actors[who]) return actors[who];
  const side = CHARACTERS[who].side;
  Object.keys(actors).forEach((other) => {
    if (CHARACTERS[other].side === side) removeActor(other);
  });
  const actor = buildActor(who);
  actors[who] = actor;
  $("stage").appendChild(actor);
  void actor.offsetWidth;
  actor.classList.remove("off"); // slides in
  return actor;
}

function showSpeaker(who, mood) {
  if (who !== "narrator") enterActor(who);
  Object.entries(actors).forEach(([name, actor]) => {
    const speaking = name === who;
    actor.classList.toggle("speaking", speaking);
    actor.classList.toggle("listening", !speaking);
    actor.classList.remove("talking");
    const body = actor.querySelector(".body");
    const emote = actor.querySelector(".emote");
    body.className = "body";
    emote.className = "emote";
    emote.textContent = "";
    if (speaking && mood) {
      void body.offsetWidth;
      body.classList.add("mood-" + mood);
      emote.textContent = EMOTES[mood];
      emote.classList.add("show", "emote-" + mood);
      placeEmote(actor);
    }
  });
}

// Rebuilds who was on stage when a saved game is continued
function restoreStage() {
  clearStage();
  const scene = STORY[state.scene];
  scene.lines.slice(0, state.line).forEach(([who, , , extra]) => {
    if (who !== "narrator") enterActor(who);
    if (extra && extra.exit) removeActor(extra.exit, true);
  });
}

/* ---------- Effects ---------- */
function playEffect(name) {
  if (!name || calmMotion.matches) return;
  if (name === "shake" || name === "quake") {
    replay($("game"), "fx-" + name);
    if (name === "quake") Scenery.burst(.5, .62, 24, ["#d8c7a0", "#9d8f77", "#ffffff"]);
  }
  if (name === "flash") replay($("flash"), "on");
  if (name === "chime") Scenery.burst(.5, .4, 46);
}
function clearEffects() {
  $("game").classList.remove("fx-shake", "fx-quake");
  $("flash").classList.remove("on");
}

function showToast(message) {
  const toast = el("div", "toast", message);
  $("toasts").appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}
function gainFlags(list) {
  addUnique(state.flags, list).forEach((flag) => {
    if (FLAG_MESSAGES[flag]) showToast(FLAG_MESSAGES[flag]);
  });
}

function showChapter(title) {
  const box = $("chapter");
  box.firstElementChild.textContent = title;
  replay(box, "show");
  clearTimeout(chapterTimer);
  chapterTimer = setTimeout(() => box.classList.remove("show"), 2600);
}
function hideChapter() {
  clearTimeout(chapterTimer);
  $("chapter").classList.remove("show");
}

/* A wave washes up, we change the scene behind it, then it washes away */
function waveTransition(change) {
  busy = true;
  $("game").classList.add("busy");
  const wipe = $("wipe");
  replay(wipe, "run");
  later(wait(520), change);
  later(wait(1100), () => {
    wipe.classList.remove("run");
    busy = false;
    $("game").classList.remove("busy");
  });
}
function cancelTransition() {
  session++;
  busy = false;
  $("game").classList.remove("busy");
  $("wipe").classList.remove("run");
  hideChapter();
  clearEffects();
}

/* ---------- Screens ---------- */
function showScreen(name) {
  $("title-screen").hidden = name !== "title";
  $("story-screen").hidden = name !== "story";
  $("cinema").hidden = name !== "cinema";
  $("game").dataset.screen = name;
}

function goHome() {
  cancelTransition();
  stopTyping();
  closePanel();
  stopCinema();
  clearStage();
  $("toasts").innerHTML = "";
  Scenery.set("town", "fireflies");
  $("btn-continue").hidden = !savedGame;
  showScreen("title");
}

/* ---------- Cinematic opening ---------- */
function stopCinema() {
  cinema = null;
  $("cinema").className = "screen";
  $("cinema-buttons").innerHTML = "";
}

function playPrologue() {
  stopCinema();
  clearStage();
  showScreen("cinema");
  Scenery.set("ocean", "stars");
  $("cinema-skip").hidden = false;
  $("cinema-hint").hidden = false;
  cinema = { index: 0 };
  showPrologueLine();
}
function showPrologueLine() {
  $("cinema-kicker").textContent = cinema.index === 0 ? "Prologue" : "";
  $("cinema-sub").textContent = "";
  renderRich($("cinema-text"), PROLOGUE[cinema.index], false);
  replay($("cinema-text"), "reveal");
  if (cinema.index === 1) Scenery.set("town", "fog");
}
function nextPrologue() {
  if (!cinema || busy) return;
  cinema.index++;
  if (cinema.index < PROLOGUE.length) showPrologueLine();
  else beginStory();
}
function beginStory() {
  if (!cinema || busy) return;
  cinema = null;
  waveTransition(() => {
    stopCinema();
    showScreen("story");
    showScene(false);
  });
  // clear the old line while the wave covers it
  $("text").textContent = "";
  $("speaker").hidden = true;
}

/* ---------- Starting and continuing ---------- */
function newGame() {
  cancelTransition();
  stopTyping();
  closePanel();
  state = { scene: START_SCENE, line: 0, flags: [], log: [] };
  autosave();
  playPrologue();
}
function startPressed() {
  if (!savedGame) { newGame(); return; }
  openPanel("Start a new game?", textBody("Your saved journey will be replaced. Endings you have found stay in the gallery."),
    [["Start New Game", newGame], ["Cancel", closePanel]]);
}
function continueGame() {
  if (!savedGame) return;
  cancelTransition();
  state = JSON.parse(JSON.stringify(savedGame));
  showScreen("story");
  restoreStage();
  showScene(true);
}

/* ---------- Story ---------- */
// Moves to a new scene: save first, then play the transition
function goToScene(id) {
  id = resolveScene(STORY, id, state.flags);
  const oldBackground = STORY[state.scene].bg;
  const scene = STORY[id];
  state.scene = id;
  state.line = 0;
  autosave();
  $("choices").innerHTML = "";
  $("next-arrow").hidden = true;
  if (scene.bg !== oldBackground || scene.chapter) {
    waveTransition(() => { clearStage(); showScene(false); });
  } else {
    showScene(false);
  }
}

function showScene(restoring) {
  const scene = STORY[state.scene];
  Scenery.set(scene.bg, scene.weather);
  gainFlags(scene.gain);
  if (scene.chapter && state.line === 0 && !restoring) showChapter(scene.chapter);
  showLine();
}

function showLine() {
  const [who, words, mood, extra] = STORY[state.scene].lines[state.line];
  const person = CHARACTERS[who];
  $("choices").innerHTML = "";
  $("speaker").textContent = person.name;
  $("speaker").hidden = !person.name;
  $("speaker").style.background = person.color;
  if (person.name) replay($("speaker"), "speaker-pop");
  $("dialogue").classList.toggle("narration", who === "narrator");
  clearEffects();
  showSpeaker(who, mood);
  playEffect(extra && extra.fx);
  typeText(who, words);

  const entry = { who: person.name, text: words.replace(/\*/g, "") };
  const previous = state.log[state.log.length - 1];
  if (!previous || previous.text !== entry.text) state.log.push(entry);
  if (state.log.length > 400) state.log.shift();
  autosave();
  replay($("saved"), "show");
}

/* ---------- Talking beeps: same sound settings as the first game ---------- */
const VOICE_PITCH = { narrator: 330, kai: 440, pia: 620, gus: 220, vell: 165 };
const BLIP_EVERY = 3;
let audio = null;
let soundOn = true;

function getAudio() {
  const AudioMaker = window.AudioContext || window.webkitAudioContext;
  if (!AudioMaker) return null;
  if (!audio) audio = new AudioMaker();
  if (audio.state === "suspended") audio.resume();
  return audio;
}

function playBlip(who) {
  if (!soundOn) return;
  if (!getAudio()) return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  tone.type = "square";
  tone.frequency.value = (VOICE_PITCH[who] || 330) * (0.96 + Math.random() * 0.08);
  volume.gain.setValueAtTime(who === "narrator" ? 0.05 : 0.1, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.06);
}

/* ---------- Background music: same file and settings as the first game ---------- */
const music = new Audio("music.mp3");
music.loop = true;
music.volume = 0.8;    // iPhones ignore this and use the device volume
music.preload = "auto";
let musicOn = true;

function startMusic() {
  if (!musicOn || !music.paused) return;
  music.play().catch(() => {}); // if blocked, the next tap tries again
}
function stopMusic() {
  music.pause();
}

function updateSoundButtons() {
  document.querySelectorAll("[data-toggle]").forEach((button) => {
    const isMusic = button.dataset.toggle === "music";
    const on = isMusic ? musicOn : soundOn;
    button.textContent = (isMusic ? "Music: " : "Beeps: ") + (on ? "On" : "Off");
    button.setAttribute("aria-pressed", String(on));
  });
}
function toggleSound(kind) {
  if (kind === "music") {
    musicOn = !musicOn;
    if (musicOn) startMusic(); else stopMusic();
  } else {
    soundOn = !soundOn;
  }
  updateSoundButtons();
}

/* ---------- Dialogue text ---------- */
// Splits text into words and letters. *Stars* mark glowing words.
function renderRich(target, words, hidden) {
  target.textContent = "";
  const list = [];
  words.split("*").forEach((part, partIndex) => {
    const glowing = partIndex % 2 === 1;
    part.split(/(\s+)/).forEach((piece) => {
      if (!piece) return;
      const isSpace = /^\s+$/.test(piece);
      const word = el("span", "word" + (glowing ? " glow" : ""));
      Array.from(piece).forEach((character) => {
        const letter = el("span", hidden ? "ch" : "ch on", character);
        word.appendChild(letter);
        list.push(letter);
      });
      // spaces stay as plain text so lines can wrap there
      if (isSpace) target.append(...word.childNodes);
      else target.appendChild(word);
    });
  });
  return list;
}

function typeText(who, words) {
  stopTyping();
  letters = renderRich($("text"), words, true);
  $("text").scrollTop = 0;
  $("reader").textContent = words.replace(/\*/g, "");
  $("next-arrow").hidden = true;
  isTyping = true;
  if (actors[who]) actors[who].classList.add("talking");

  let count = 0;
  let pause = 0;
  typingTimer = setInterval(() => {
    if (pause > 0) { pause--; return; }
    const letter = letters[count++];
    letter.classList.add("on");
    const character = letter.textContent;
    if (count % BLIP_EVERY === 1 && /[a-z0-9]/i.test(character)) playBlip(who);
    if (/[.!?…]/.test(character)) pause = 6;       // a short breath
    else if (/[,;:]/.test(character)) pause = 3;
    if (count >= letters.length) finishTyping();
  }, TYPE_SPEED);
}

function stopTyping() {
  clearInterval(typingTimer);
  isTyping = false;
  Object.values(actors).forEach((actor) => actor.classList.remove("talking"));
}

function finishTyping() {
  stopTyping();
  letters.forEach((letter) => letter.classList.add("on"));
  const scene = STORY[state.scene];
  const isLast = state.line === scene.lines.length - 1;
  if (isLast && scene.gainAfter) { gainFlags(scene.gainAfter); autosave(); }
  if (isLast && scene.choices) showChoices(scene.choices);
  else $("next-arrow").hidden = false;
}

// Runs when the player taps the dialogue box
function advance() {
  if (busy || !$("panel").hidden || $("story-screen").hidden) return;
  if (isTyping) { finishTyping(); return; }
  const scene = STORY[state.scene];
  const extra = scene.lines[state.line][3];
  if (state.line < scene.lines.length - 1) {
    if (extra && extra.exit) removeActor(extra.exit);
    state.line++;
    showLine();
  } else if (scene.ending) {
    playEnding(state.scene);
  } else if (!scene.choices) {
    if (extra && extra.exit) removeActor(extra.exit);
    goToScene(followingScene(scene, state.flags));
  }
}

/* ---------- Choices ---------- */
function showChoices(choices) {
  const box = $("choices");
  box.innerHTML = "";
  box.scrollTop = 0;
  choiceLock = performance.now() + 350;
  choices.filter((choice) => meets(choice, state.flags)).forEach((choice, index) => {
    const button = makeButton("", () => pickChoice(choice, button), "choice");
    button.append(el("span", "number", String(index + 1)), el("span", "label", choice.text));
    if (choice.needs) button.classList.add(choice.secret ? "secret" : "special");
    button.style.animationDelay = index * 0.08 + "s";
    box.appendChild(button);
  });
  box.classList.toggle("many", box.children.length > 4);
}
function pickChoice(choice, button) {
  if (busy || performance.now() < choiceLock || !button.isConnected) return;
  gainFlags(choice.set);
  state.log.push({ who: "", text: "➤ " + choice.text, choice: true });
  Scenery.burst(.5, .72, 18);
  goToScene(choice.next);
}

/* ---------- Cinematic ending ---------- */
function playEnding(id) {
  const ending = STORY[id].ending;
  if (!foundEndings.includes(id)) {
    foundEndings.push(id);
    store(ENDINGS_KEY, foundEndings);
  }
  savedGame = null; // this journey is finished
  store(SAVE_KEY, null);
  cancelTransition();
  stopTyping();
  clearStage(false);
  $("toasts").innerHTML = "";
  showScreen("cinema");
  $("cinema").className = "screen ending tone-" + ending.tone;
  $("cinema-skip").hidden = true;
  $("cinema-hint").hidden = true;
  $("cinema-kicker").textContent = TONES[ending.tone];
  const title = $("cinema-text");
  // the title's letters rise one by one
  renderRich(title, ending.title, false).forEach((letter, i) => (letter.style.animationDelay = .5 + i * .06 + "s"));
  replay(title, "rise");
  $("cinema-sub").textContent = `${ending.summary} Endings found: ${foundEndings.length} of ${ENDING_IDS.length}.`;

  const buttons = $("cinema-buttons");
  buttons.innerHTML = "";
  buttons.append(
    makeButton("Play Again", newGame),
    makeButton("Endings Gallery", showGallery),
    makeButton("Title Screen", goHome));
  if (ending.tone === "secret" || ending.tone === "good") {
    const mine = session;
    const volleys = ending.tone === "secret" ? 8 : 3;
    for (let i = 0; i < volleys; i++) {
      setTimeout(() => {
        if (mine === session && !$("cinema").hidden) Scenery.burst(.15 + Math.random() * .7, .15 + Math.random() * .3, 42,
          ["#ffd166", "#ef476f", "#72efdd", "#ffffff", "#4cc9f0"]);
      }, 600 + i * 650);
    }
  }
}

/* ---------- Pop-up panel ---------- */
let returnFocus = null;
function textBody(...paragraphs) {
  return paragraphs.map((words) => el("p", "", words));
}
function openPanel(title, content, buttons, kind = "") {
  if ($("panel").hidden) returnFocus = document.activeElement;
  $("panel-title").textContent = title;
  $("panel").dataset.kind = kind;
  $("panel-body").replaceChildren(...content);
  $("panel-body").scrollTop = 0;
  $("panel-buttons").replaceChildren(...buttons.map(([label, action]) => makeButton(label, action)));
  ["title-screen", "story-screen", "cinema"].forEach((id) => ($(id).inert = true));
  $("panel").hidden = false;
  if (isTyping) finishTyping(); // don't let the story talk behind the panel
  $("panel-buttons").querySelector("button").focus();
}
function closePanel() {
  if ($("panel").hidden) return;
  $("panel").hidden = true;
  ["title-screen", "story-screen", "cinema"].forEach((id) => ($(id).inert = false));
  if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
}

function showMenu() {
  openPanel("Paused", textBody("Your progress saves automatically."), [
    ["Resume", closePanel],
    ["Restart Story", confirmRestart],
    ["Title Screen", goHome]
  ]);
}
function confirmRestart() {
  openPanel("Restart the story?", textBody("You will begin again from the prologue. Endings you have found are kept."),
    [["Yes, Restart", newGame], ["Cancel", showMenu]]);
}

function showLog() {
  const entries = state.log.map((entry) => {
    const p = el("p", entry.choice ? "log-choice" : "");
    if (entry.who) p.append(el("b", "", entry.who + ": "));
    p.append(entry.text);
    return p;
  });
  openPanel("Story Log", entries, [["Close", closePanel]], "log");
  $("panel-body").scrollTop = $("panel-body").scrollHeight;
}

function showGallery() {
  const cards = ENDING_IDS.map((id, index) => {
    const ending = STORY[id].ending;
    const found = foundEndings.includes(id);
    const secret = ending.tone === "secret";
    const card = el("article", "card" + (found ? " found tone-" + ending.tone : "") + (secret ? " is-secret" : ""));
    const name = found ? ending.title : secret ? "Secret Ending" : "???";
    const detail = found ? ending.summary
      : secret ? "Locked. Earn trust, learn the song and reunite a family."
      : "Not found yet.";
    card.append(el("h3", "", (found ? "★ " : "☆ ") + (index + 1) + ". " + name), el("p", "", detail));
    return card;
  });
  openPanel(`Endings: ${foundEndings.length} of ${ENDING_IDS.length}`, cards, [["Close", closePanel]], "gallery");
}

/* ---------- Buttons, touch and keyboard ---------- */
$("btn-start").addEventListener("click", startPressed);
$("btn-continue").addEventListener("click", continueGame);
$("btn-gallery").addEventListener("click", showGallery);
$("btn-menu").addEventListener("click", showMenu);
$("btn-log").addEventListener("click", showLog);
$("dialogue").addEventListener("click", advance);
$("cinema-tap").addEventListener("click", () => { if (cinema) nextPrologue(); });
$("cinema-skip").addEventListener("click", beginStory);
document.querySelectorAll("[data-toggle]").forEach((button) =>
  button.addEventListener("click", () => toggleSound(button.dataset.toggle)));

// A ripple where a button is pressed
document.addEventListener("pointerdown", (event) => {
  const button = event.target.closest("button");
  if (!button || button.id === "cinema-tap" || calmMotion.matches) return;
  const box = button.getBoundingClientRect();
  const ripple = el("i", "ripple");
  ripple.style.left = event.clientX - box.left + "px";
  ripple.style.top = event.clientY - box.top + "px";
  button.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!$("panel").hidden) closePanel();
    else if (!$("story-screen").hidden) showMenu();
    return;
  }
  if (!$("panel").hidden || $("story-screen").hidden) return;
  const number = Number(event.key);
  const choices = $("choices").querySelectorAll("button");
  if (number >= 1 && number <= choices.length) { choices[number - 1].click(); return; }
  const onButton = event.target.closest && event.target.closest("button");
  if (!onButton && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    if (!event.repeat) advance();
  }
});

// Browsers only allow sound after a tap or key press
document.addEventListener("click", startMusic);
document.addEventListener("keydown", startMusic);
// Pause while the game is in the background
let wasPlaying = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    wasPlaying = !music.paused;
    stopMusic();
    if (audio) audio.suspend();
  } else {
    if (audio) audio.resume();
    if (wasPlaying) startMusic();
  }
});

/* ---------- Loading the pictures, then the title screen ---------- */
function start() {
  Scenery.init($("sky"), $("weather"));
  updateSoundButtons();
  const files = Object.values(CHARACTERS).flatMap((c) => (c.image ? [c.image, c.mouth] : []));
  let done = 0;
  const bar = document.querySelector(".meter i");
  const loads = files.map((file) => new Promise((resolve) => {
    const image = new Image();
    image.onload = image.onerror = () => {
      bar.style.width = (++done / files.length) * 100 + "%";
      resolve();
    };
    image.src = file;
  }));
  // Never leave the player stuck on a slow connection
  Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 15000))]).then(() => {
    $("loading").hidden = true;
    goHome();
  });
}
start();
