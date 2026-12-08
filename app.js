import { createStage } from "./model.js";

const $ = (id) => document.getElementById(id);
const CATS = ["전체", ...new Set(PARTS.map((p) => p.cat))];
const RANK_COUNT = { word: 20, sentence: 10 };

const stage = createStage($("stage"));

// ---------- 한글 자모 분해 (타수 계산 · 조합 중 글자 판정용) ----------
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅗㅏ","ㅗㅐ","ㅗㅣ","ㅛ","ㅜ","ㅜㅓ","ㅜㅔ","ㅜㅣ","ㅠ","ㅡ","ㅡㅣ","ㅣ"];
const JONG = ["","ㄱ","ㄲ","ㄱㅅ","ㄴ","ㄴㅈ","ㄴㅎ","ㄷ","ㄹ","ㄹㄱ","ㄹㅁ","ㄹㅂ","ㄹㅅ","ㄹㅌ","ㄹㅍ","ㄹㅎ","ㅁ","ㅂ","ㅂㅅ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const COMPOUND = { "ㅘ":"ㅗㅏ","ㅙ":"ㅗㅐ","ㅚ":"ㅗㅣ","ㅝ":"ㅜㅓ","ㅞ":"ㅜㅔ","ㅟ":"ㅜㅣ","ㅢ":"ㅡㅣ","ㄳ":"ㄱㅅ","ㄵ":"ㄴㅈ","ㄶ":"ㄴㅎ","ㄺ":"ㄹㄱ","ㄻ":"ㄹㅁ","ㄼ":"ㄹㅂ","ㄽ":"ㄹㅅ","ㄾ":"ㄹㅌ","ㄿ":"ㄹㅍ","ㅀ":"ㄹㅎ" };

function strokes(str) {
  let out = "";
  for (const ch of str) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c >= 0 && c < 11172) out += CHO[Math.floor(c / 588)] + JUNG[Math.floor((c % 588) / 28)] + JONG[c % 28];
    else out += COMPOUND[ch] || ch;
  }
  return out;
}
const isHangul = (ch) => /[\u3131-\u318e\uac00-\ud7a3]/.test(ch);
// 입력 중인 마지막 한글 글자가 정답으로 가는 중인지 (예: "가" → "간" → "가나")
const isComposing = (typedCh, rest) => isHangul(typedCh) && strokes(rest.slice(0, 2)).startsWith(strokes(typedCh));
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- 효과음 ----------
let audio = null;
let sfxOn = localStorage.getItem("car-typing-sfx") !== "off";
function beep(freq, dur = 0.07, type = "sine", vol = 0.08) {
  if (!sfxOn) return;
  audio ||= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + dur);
}
const sfx = {
  key: () => beep(1400, 0.025, "square", 0.015),
  ok: () => { beep(880, 0.08); setTimeout(() => beep(1320, 0.12), 70); },
  bad: () => beep(150, 0.12, "sawtooth", 0.05),
};

// ---------- 설정 ----------
const settings = { play: "rank", cat: "전체", lang: "ko", unit: "word", blind: false };
$("catSeg").innerHTML = CATS.map((c, i) => `<button data-value="${c}" class="${i ? "" : "on"}">${c}</button>`).join("");
$("nick").value = localStorage.getItem("car-typing-nick") || "";
document.querySelectorAll(".seg").forEach((seg) => {
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    seg.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    settings[seg.dataset.name] = b.dataset.value;
    syncBlind();
    renderRanking();
  });
});
$("blindChk").addEventListener("change", (e) => { settings.blind = e.target.checked; renderRanking(); });
// 문장 연습에서는 블라인드 모드를 쓸 수 없음
const isBlind = () => settings.blind && settings.unit === "word";
function syncBlind() {
  $("blindToggle").classList.toggle("off", settings.unit !== "word");
  $("blindSub").textContent = settings.unit === "word" ? "정답 글씨 숨기기 · 빛나는 부품만 보여 줌" : "문장 연습에서는 쓸 수 없어요";
}
const syncSfx = () => { $("sfxBtn").textContent = sfxOn ? "SFX ON" : "SFX OFF"; $("sfxBtn").classList.toggle("on", sfxOn); };
$("sfxBtn").addEventListener("click", () => { sfxOn = !sfxOn; localStorage.setItem("car-typing-sfx", sfxOn ? "on" : "off"); syncSfx(); });
syncSfx();

// ---------- 랭킹 (Supabase 전체 랭킹, 연결 실패 시 이 브라우저에 저장) ----------
// publishable(anon) 키는 공개용 키라서 코드에 넣어도 됨. 쓰기는 DB 정책(읽기·추가만)으로 제한됨
const SB_URL = "https://pkbwyfnivsrnczmomxej.supabase.co/rest/v1/scores";
const SB_HEADERS = { apikey: "sb_publishable_hAEwjidbwEEsOBXVvRt_EA_S5mcLP0B", "Content-Type": "application/json" };
const RANK_SHOW = 10;
const rankKey = () => `${settings.cat}|${settings.lang}|${settings.unit}|${isBlind() ? "blind" : "normal"}`;
const loadRanks = () => JSON.parse(localStorage.getItem("car-typing-rank") || "{}");

// 같은 닉네임은 최고 기록 하나만
async function fetchOnline(key) {
  const q = `select=name,score,cpm,acc&board=eq.${encodeURIComponent(key)}&order=score.desc,created_at.asc&limit=200`;
  const res = await fetch(`${SB_URL}?${q}`, { headers: SB_HEADERS });
  if (!res.ok) throw new Error(`ranking ${res.status}`);
  const seen = new Set();
  return (await res.json()).filter((r) => !seen.has(r.name) && seen.add(r.name)).slice(0, RANK_SHOW);
}

let rankReq = 0;
async function renderRanking() {
  const key = rankKey();
  const req = ++rankReq;
  $("rankTitle").textContent = `RANKING · ${settings.cat} · ${settings.lang === "ko" ? "한글" : "EN"} · ${settings.unit === "word" ? "낱말" : "문장"}${isBlind() ? " · BLIND" : ""}`;
  $("rankList").innerHTML = `<li class="empty">불러오는 중…</li>`;
  let list, online = true;
  try {
    list = await fetchOnline(key);
  } catch {
    online = false;
    list = (loadRanks()[key] || []).slice(0, RANK_SHOW);
  }
  if (req !== rankReq) return;
  $("rankScope").textContent = online ? "전체" : "이 기기";
  $("rankList").innerHTML = list.length
    ? list.map((r, i) => `<li><span class="no">${String(i + 1).padStart(2, "0")}</span>
        <span class="who"><b>${escapeHtml(r.name)}</b><small>${r.cpm}타 · ${r.acc}%</small></span>
        <span class="sc">${r.score}</span></li>`).join("")
    : `<li class="empty">아직 기록이 없어요. 랭킹 도전을 해보세요!</li>`;
}

function saveLocal(key, rec) {
  const all = loadRanks();
  const list = [...(all[key] || []), rec].sort((a, b) => b.score - a.score).slice(0, 20);
  all[key] = list;
  localStorage.setItem("car-typing-rank", JSON.stringify(all));
  return { place: list.indexOf(rec) + 1, online: false };
}

async function saveRank(rec) {
  const key = rankKey();
  const clamp = (n, max) => Math.max(0, Math.min(max, Math.round(n)));
  const row = { board: key, name: rec.name.slice(0, 16), score: clamp(rec.score, 3000), cpm: clamp(rec.cpm, 3000), acc: clamp(rec.acc, 100) };
  try {
    const res = await fetch(SB_URL, { method: "POST", headers: { ...SB_HEADERS, Prefer: "return=minimal" }, body: JSON.stringify(row) });
    if (!res.ok) throw new Error(`save ${res.status}`);
    const list = await fetchOnline(key);
    const i = list.findIndex((r) => r.name === row.name && r.score === row.score);
    return { place: i + 1, online: true };
  } catch {
    return saveLocal(key, rec);
  }
}
renderRanking();

// ---------- 대기 화면: 부품 위에 마우스 올리면 이름 표시 ----------
const byId = Object.fromEntries(PARTS.map((p) => [p.id, p]));
stage.onHover((id, x, y) => {
  const tip = $("tooltip");
  if (!id || !byId[id]) { tip.classList.add("hidden"); return; }
  tip.innerHTML = `${escapeHtml(byId[id].ko)}<small>${escapeHtml(byId[id].en)}</small>`;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
  tip.classList.remove("hidden");
});

// ---------- 게임 ----------
let queue = [], idx = 0, startAt = 0, timer = null, playing = false;
let typos = 0, doneStrokes = 0, doneChars = 0, skips = 0;
let badSeen = new Set(), hinted = 0, missed = [], locked = false;
const input = $("typeInput");

// 낱말 연습: 부품 이름, 문장 연습: 부품 설명을 타이핑
const nameOf = (p) => (settings.unit === "sentence" ? (settings.lang === "ko" ? p.desc : p.descEn) : settings.lang === "ko" ? p.ko : p.en);
const altOf = (p) => (settings.unit === "sentence" ? `${p.ko} · ${p.en}` : settings.lang === "ko" ? p.en : p.ko);
const norm = (s) => (isBlind() ? s.toLowerCase() : s);

function setScreen(name) {
  $("hud").classList.toggle("hidden", name !== "play");
  $("play").classList.toggle("hidden", name !== "play");
  $("result").classList.toggle("hidden", name !== "result");
  $("tooltip").classList.add("hidden");
}

function start() {
  localStorage.setItem("car-typing-nick", $("nick").value.trim());
  let pool = PARTS.filter((p) => settings.cat === "전체" || p.cat === settings.cat);
  if (settings.play === "rank") pool = pool.slice().sort(() => Math.random() - 0.5).slice(0, RANK_COUNT[settings.unit]);
  queue = pool;
  idx = 0; typos = 0; doneStrokes = 0; doneChars = 0; skips = 0; missed = []; startAt = 0;
  playing = true;
  clearInterval(timer);
  timer = setInterval(updateStats, 100);
  $("hintText").innerHTML = `정답을 끝까지 치면 다음 부품으로 · <kbd>Esc</kbd> 건너뛰기${isBlind() ? " · <kbd>Tab</kbd> 한 글자 힌트" : ""}`;
  input.placeholder = isBlind() ? "빛나는 부품의 이름은?" : "";
  $("card").classList.toggle("sentence", settings.unit === "sentence");
  setScreen("play");
  loadQuestion();
  updateStats();
}

function loadQuestion() {
  const p = queue[idx];
  badSeen = new Set();
  hinted = 0;
  locked = false;
  $("cBadge").textContent = p.cat;
  $("cDesc").textContent = settings.unit === "sentence" ? "" : settings.lang === "ko" ? p.desc : p.descEn;
  $("cDesc").classList.toggle("hidden", settings.unit === "sentence");
  $("cAlt").textContent = isBlind() ? "" : altOf(p);
  $("card").classList.remove("shake");
  stage.focus(p.id);
  input.value = "";
  input.focus();
  render();
}

function render() {
  const target = nameOf(queue[idx]);
  const typed = input.value;
  let html = "";
  [...target].forEach((ch, i) => {
    let cls = "", shown = ch;
    if (i < typed.length) {
      if (norm(typed[i]) === norm(ch)) cls = "ok";
      else if (i === typed.length - 1 && isComposing(typed[i], target.slice(i))) cls = "cur";
      else {
        cls = "bad";
        if (!badSeen.has(i)) { badSeen.add(i); typos++; sfx.bad(); }
      }
      if (isBlind() && cls !== "ok") shown = typed[i];
    } else {
      if (i === typed.length) cls = "cur";
      if (isBlind() && i >= hinted && ch !== " ") shown = "_";
    }
    html += `<span class="${cls}">${escapeHtml(shown)}</span>`;
  });
  $("cTarget").innerHTML = html;
  $("cTarget").style.letterSpacing = isBlind() ? "0.12em" : "";
}

function currentProgress() {
  const target = queue[idx] ? nameOf(queue[idx]) : "";
  const typed = input.value;
  let n = 0;
  while (n < typed.length && n < target.length && norm(typed[n]) === norm(target[n])) n++;
  return { chars: n, strokes: strokes(target.slice(0, n)).length };
}

function updateStats() {
  const elapsed = startAt ? (Date.now() - startAt) / 1000 : 0;
  const cur = currentProgress();
  const totalChars = doneChars + cur.chars;
  const cpm = elapsed > 1 ? Math.round(((doneStrokes + cur.strokes) / elapsed) * 60) : 0;
  const acc = totalChars + typos ? Math.round((totalChars / (totalChars + typos)) * 100) : 100;
  $("sProg").textContent = `${Math.min(idx + 1, queue.length)}/${queue.length}`;
  $("sCpm").textContent = cpm;
  $("sAcc").textContent = `${acc}%`;
  $("sTime").textContent = elapsed.toFixed(1);
  $("progBar").style.width = `${(idx / queue.length) * 100}%`;
  return { elapsed, acc };
}

function shake() {
  const card = $("card");
  card.classList.remove("shake");
  void card.offsetWidth;
  card.classList.add("shake");
}

function next(skipped) {
  const p = queue[idx];
  const target = nameOf(p);
  if (skipped || badSeen.size || hinted) missed.push(p);
  if (!skipped) {
    doneStrokes += strokes(target).length;
    doneChars += [...target].length;
    sfx.ok();
  }
  locked = true;
  // 한글 IME 조합 중인 글자가 다음 문제 입력칸에 남지 않도록 blur 후 초기화
  input.blur();
  setTimeout(() => {
    if (!playing) return;
    idx++;
    if (idx >= queue.length) finish();
    else loadQuestion();
  }, skipped ? 700 : 250);
}

function finish() {
  playing = false;
  clearInterval(timer);
  const { elapsed, acc } = updateStats();
  const cpm = elapsed > 0 ? Math.round((doneStrokes / elapsed) * 60) : 0;
  // 정확도 반영 + 건너뛴 문제 감점
  const score = Math.round(cpm * (acc / 100) * ((queue.length - skips) / queue.length));
  $("rScore").textContent = score;
  $("rCpm").textContent = `${cpm}타`;
  $("rAcc").textContent = `${acc}%`;
  $("rTime").textContent = `${elapsed.toFixed(1)}s`;
  $("rTitle").textContent = "완주!";
  if (settings.play === "rank" && doneStrokes > 0) {
    const name = $("nick").value.trim() || "익명";
    saveRank({ name, score, cpm, acc, at: Date.now() }).then(({ place, online }) => {
      if (place && place <= RANK_SHOW) $("rTitle").textContent = `완주! ${online ? "전체" : "이 기기"} 랭킹 ${place}위 🏆`;
      renderRanking();
    });
  }
  $("missWrap").classList.toggle("hidden", missed.length === 0);
  $("missList").innerHTML = missed
    .map((p) => `<li><b>${escapeHtml(p.ko)}</b> (${escapeHtml(p.en)}) <small>— ${escapeHtml(settings.lang === "ko" ? p.desc : p.descEn)}</small></li>`)
    .join("");
  stage.reset();
  setScreen("result");
}

function quit() {
  playing = false;
  clearInterval(timer);
  input.blur();
  stage.reset();
  setScreen("idle");
}

input.addEventListener("input", () => {
  if (locked) { input.value = ""; return; }
  if (!startAt && input.value) startAt = Date.now();
  sfx.key();
  render();
  if (norm(input.value) === norm(nameOf(queue[idx]))) next(false);
});

input.addEventListener("keydown", (e) => {
  if (locked) return;
  if (e.key === "Escape") {
    e.preventDefault();
    if (!startAt) startAt = Date.now();
    const p = queue[idx];
    skips++;
    shake();
    sfx.bad();
    hinted = [...nameOf(p)].length;
    $("cAlt").textContent = altOf(p);
    input.value = "";
    render();
    next(true);
  } else if (e.key === "Tab") {
    e.preventDefault();
    if (isBlind()) {
      hinted = Math.min(hinted + 1, [...nameOf(queue[idx])].length);
      render();
    }
  } else if (e.key === "Enter" && !e.isComposing) {
    shake();
  }
});

$("card").addEventListener("animationend", () => $("card").classList.remove("shake"));
$("startBtn").addEventListener("click", start);
$("retryBtn").addEventListener("click", start);
$("homeBtn").addEventListener("click", quit);
$("quitBtn").addEventListener("click", quit);
$("nick").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); start(); } });
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && !$("result").classList.contains("hidden")) { e.preventDefault(); start(); }
});
// 게임 중 화면을 클릭해도 입력칸 포커스 유지
$("stage").addEventListener("pointerup", () => { if (playing && !locked) input.focus(); });
