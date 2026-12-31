import { FILMS } from './story.js'
import { icon } from './icons.js'
import { ready } from './type.js'
const $ = s => document.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild }
const wait = ms => new Promise(r => setTimeout(r, ms))
const home = $('#home'), play = $('#play'), stage = $('#stage'), cap = $('#cap'), ui = $('#ui'), bar = $('#bar'), map = $('#map'), spin = $('#wait')
const V = [$('#v0'), $('#v1')]
/* الحفظ على جهاز الزائر فقط */
const DB = 'muftaraq1', read = () => { try { return JSON.parse(localStorage.getItem(DB)) || {} } catch { return {} } }
let db = read(); const save = () => { try { localStorage.setItem(DB, JSON.stringify(db)) } catch { } }
const seen = f => db[f.id] ||= {}, ends = f => Object.keys(f.nodes).filter(k => f.nodes[k].end && k !== f.secret), found = f => ends(f).filter(k => seen(f)[k])
const parent = (f, k) => Object.keys(f.nodes).find(p => f.nodes[p].c?.some(c => c[1] === k)), src = (f, k) => `v/${f.id}_${k}.mp4`, pic = (f, k) => `p/${f.id}_${k}.jpg`
const tm = f => /^\d/.test(f.time) ? `<span class="num">${f.time}</span>` : `<span>${f.time}</span>`
let F, K, A = 0, run = 0, muted = !!db.mute

/* الصوت: موسيقى الفيلم ورنين المكالمة */
let ac, mg, music, voice = new Audio()
function audio() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = 0; mg.connect(ac.destination) }
  ac.resume()
}
async function score(f) {
  if (music?.id === f.id) return level(.55)
  music?.n.stop(); music = null
  try { const b = await ac.decodeAudioData(await (await fetch(`a/score_${f.id}.mp3`)).arrayBuffer()); if (F !== f) return; const n = ac.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = .05; n.loopEnd = b.duration - .05; n.connect(mg); n.start(); music = { id: f.id, n }; level(.55) } catch { }
}
const level = (v, t = 1.2) => mg && mg.gain.setTargetAtTime(muted ? 0 : v, ac.currentTime, t / 3)
function buzz() { // اهتزاز هاتف على سطح صلب
  if (!ac || muted) return; const t = ac.currentTime
  for (const d of [0, .55]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(), m = ac.createOscillator(), mg2 = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 148; m.frequency.value = 27; mg2.gain.value = .05; l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.1, t + d + .03); g.gain.setValueAtTime(.1, t + d + .36); g.gain.linearRampToValueAtTime(0, t + d + .42); m.connect(mg2).connect(g.gain); o.connect(l).connect(g).connect(ac.destination); o.start(t + d); m.start(t + d); o.stop(t + d + .45); m.stop(t + d + .45) }
}
function tick(f = 1500, v = .05) { if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .08) }
function mute(m) { muted = m; db.mute = m; save(); V.forEach(v => v.muted = m); voice.muted = m; level(.55); const b = $('#snd'); if (b) { b.innerHTML = icon(m ? 'off' : 'on'); b.ariaLabel = m ? 'تشغيل الصوت' : 'كتم الصوت' } }

/* تحميل مسبق: المشهدان التاليان يجهزان أثناء مشاهدة الحالي */
const blobs = new Map()
const load = u => { if (!blobs.has(u)) blobs.set(u, fetch(u).then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => URL.createObjectURL(b)).catch(() => { blobs.delete(u); return u })); return blobs.get(u) }
function trim(keep) { for (const [u, p] of blobs) if (!keep.includes(u)) { blobs.delete(u); p.then(x => x.startsWith('blob:') && setTimeout(() => URL.revokeObjectURL(x), 4000)) } }

function words(t) { return t.split(' ').map((w, i) => `<span style="animation-delay:${i * .07}s">${w}</span>`).join(' ') }
function caption(t) { cap.className = ''; cap.innerHTML = t ? words(t) : '' }

async function go(k) {
  const me = ++run, n = F.nodes[k]; K = k; ui.innerHTML = ''; caption(''); stage.classList.remove('hold'); voice.pause(); map.open && map.close()
  const nx = V[A ^= 1], old = V[A ^ 1], slow = setTimeout(() => me === run && (spin.hidden = false), 350)
  const url = await load(src(F, k)); if (me !== run) return
  nx.src = url; nx.muted = muted; nx.currentTime = 0; nx.poster = ''
  const ok = await nx.play().then(() => 1, () => 0); clearTimeout(slow); if (me !== run) return; spin.hidden = true
  if (!ok) { nx.muted = true; await nx.play().catch(() => { }) }
  nx.classList.add('on'); old.classList.remove('on'); setTimeout(() => { if (me === run) old.pause() }, 600)
  level(n.end ? .8 : .5); seen(F)[k] = 1; save()
  const next = (n.c || []).map(c => src(F, c[1])); trim([src(F, k), ...next]); next.forEach(load); if (n.call) load(`a/v_${n.call.v}.mp3`)
  let li = -1, off = 0
  nx.ontimeupdate = () => { if (me !== run) return; const t = nx.currentTime; n.lines?.forEach(([s, x], i) => { if (t >= s && i > li) { li = i; off = s + 3.9; caption(x) } }); if (off && t > off) { cap.className = 'out'; off = 0 } }
  nx.onended = () => { if (me !== run) return; cap.className = 'out'; stage.classList.add('hold'); n.end ? ending(k) : n.call ? call(k, me) : ask(k, me) }
  nx.onerror = () => me === run && toast('تعذّر تحميل المشهد. تحقق من الاتصال ثم أعد المحاولة.')
}
function call(k, me) {
  const n = F.nodes[k]; level(.25)
  const c = el(`<div class="call ring" role="dialog" aria-label="${F.ring || 'مكالمة واردة'}"><small>${F.ring || 'مكالمة واردة'} · ${tm(F)}</small><b>${F.caller || 'أنت'}</b><div class="row"><button class="rd go"><span>${icon('phone')}</span>رد</button><button class="rd no"><span>${icon('phone')}</span>تجاهل</button></div></div>`)
  ui.replaceChildren(c); const vib = () => { buzz(); navigator.vibrate?.([350, 200, 350]) }; vib(); const iv = setInterval(() => me === run && c.classList.contains('ring') ? vib() : clearInterval(iv), 1600)
  const done = () => { clearInterval(iv); navigator.vibrate?.(0); me === run && ask(k, me) }
  c.querySelector('.no').onclick = done
  c.querySelector('.go').onclick = async () => {
    clearInterval(iv); navigator.vibrate?.(0); c.classList.remove('ring')
    const w = n.call.text.split(' '); c.innerHTML = `<small>متصل · ${tm(F)}</small><div class="txt"><p>${w.map(x => `<span>${x}</span>`).join(' ')}</p></div><div class="wave">${'<i></i>'.repeat(17)}</div>`
    const sp = [...c.querySelectorAll('.txt span')], wv = [...c.querySelectorAll('.wave i')]; const tot = n.call.text.length; let acc = 0; const at = w.map(x => { const a = acc / tot; acc += x.length + 1; return a })
    voice.src = await load(`a/v_${n.call.v}.mp3`); voice.muted = muted; let t0 = performance.now(), D = 5.5
    const pl = await voice.play().then(() => 1, () => 0); if (pl && isFinite(voice.duration)) D = voice.duration
    const fr = now => { if (me !== run || !c.isConnected) return; const p = (pl ? voice.currentTime : (now - t0) / 1000) / D; sp.forEach((s, i) => s.classList.toggle('on', p * 1.06 >= at[i])); wv.forEach((x, i) => x.style.transform = `scaleY(${p < 1 ? .15 + .85 * Math.abs(Math.sin(now / 130 + i * 1.7) * Math.sin(now / 310 + i * .6)) * (1 - Math.abs(i - 8) / 11) : .12})`); if (p < .995 && !(pl && voice.ended)) requestAnimationFrame(fr); else { sp.forEach(s => s.classList.add('on')); setTimeout(done, 900) } }
    requestAnimationFrame(fr)
  }
}
function ask(k, me) {
  const n = F.nodes[k], D = 15; level(.75)
  const a = el(`<div class="ask" role="group" aria-label="${n.q}"><h2 class="disp">${n.q}</h2><div class="opts">${n.c.map(c => `<button class="opt">${icon(c[2])}<span>${c[0]}</span></button>`).join('')}</div><div class="tm" style="--d:${D}s"><i></i></div></div>`)
  ui.replaceChildren(a); const b = [...a.querySelectorAll('.opt')]; let left = D, over = false
  const pick = async (i, auto) => { if (over || me !== run) return; over = true; clearInterval(iv); tick(520, .09); navigator.vibrate?.(25); b[i].classList.add('pick'); b[1 - i].classList.add('drop'); if (auto) toast('تردّدتَ، فاختار المكان عنك.'); await wait(auto ? 1300 : 420); if (me === run) go(n.c[i][1]) }
  b.forEach((x, i) => x.onclick = () => pick(i))
  const bar_ = a.querySelector('.tm'), iv = setInterval(() => { if (me !== run) return clearInterval(iv); if (document.hidden || map.open) return; left--; bar_.classList.toggle('hot', left <= 5); if (left <= 5 && left > 0) tick(); if (left <= 0) pick(Math.random() * 2 | 0, true) }, 1000)
  const anim = bar_.firstChild.getAnimations?.()[0], pz = () => { if (me !== run || !a.isConnected) return document.removeEventListener('visibilitychange', pz); document.hidden || map.open ? anim?.pause() : anim?.play() }
  document.addEventListener('visibilitychange', pz); map.addEventListener('close', pz); a.pz = pz
}
function ending(k) {
  const n = F.nodes[k], E = ends(F), fd = found(F), z = k === F.secret, all = fd.length === E.length, p = parent(F, k)
  const e = el(`<div class="end"><small>${z ? 'النهاية السرية' : `النهاية ${E.indexOf(k) + 1} من ${E.length}`}</small><h2 class="disp">${/^\d/.test(n.end[0]) ? `<span class="num">${n.end[0]}</span>` : n.end[0]}</h2><p>${n.end[1]}</p>
  <div class="dots" aria-label="اكتشفت ${fd.length} من ${E.length}">${E.map(x => `<i class="${x === k ? 'n' : seen(F)[x] ? 'f' : ''}"></i>`).join('')}</div>
  <div class="acts">${all && !z && F.secret ? `<button class="btn" data-a="z">${icon('phone')}مكالمة أخيرة</button>` : z ? `<button class="btn" data-a="home">${icon('flag')}إنهاء</button>` : `<button class="btn" data-a="p">${icon('back')}غيّر قرارك الأخير</button>`}<button class="btn sec" data-a="map">${icon('map')}القرارات</button><button class="btn sec" data-a="sh">${icon('share')}شارك</button></div></div>`)
  ui.replaceChildren(e)
  e.onclick = async ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a === 'z') go(F.secret); if (a === 'home') leave(); if (a === 'map') showMap(); if (a === 'p') { const me = ++run; K = p; ui.innerHTML = ''; caption(''); const v = V[A ^= 1], o = V[A ^ 1]; v.onended = v.ontimeupdate = null; v.src = await load(src(F, p)); if (me !== run) return; v.muted = true; v.onloadeddata = () => { v.currentTime = Math.max(0, v.duration - .06) }; v.load(); v.classList.add('on'); o.classList.remove('on'); (F.nodes[p].c || []).forEach(c => load(src(F, c[1]))); stage.classList.add('hold'); ask(p, me) }
    if (a === 'sh') { const d = { title: 'مفترق', text: `وصلتُ إلى نهاية «${n.end[0]}» في فيلم «${F.title}». إلى أين يأخذك قرارك؟`, url: location.href.split('#')[0] }; try { navigator.share ? await navigator.share(d) : (await navigator.clipboard.writeText(d.text + ' ' + d.url), toast('نُسخ الرابط.')) } catch { } } }
}
let tt; function toast(t) { $('.toast')?.remove(); const x = el(`<div class="toast" role="status">${t}</div>`); (map.open ? map : play.hidden ? document.body : play).append(x); clearTimeout(tt); tt = setTimeout(() => x.remove(), 3200) }

/* خريطة القرارات */
function showMap() {
  const f = F, s = seen(f), lv = [[f.root]]; while (true) { const n = lv.at(-1).flatMap(k => (f.nodes[k].c || []).map(c => c[1])); if (!n.length) break; lv.push(n) }
  const all = found(f).length === ends(f).length
  map.innerHTML = `<header><span>${f.title}</span><button class="ib" aria-label="إغلاق">${icon('close')}</button></header><div class="tree"><svg class="ln"></svg>${lv.map((r, i) => `<div class="lv">${r.map(k => s[k] ? `<button class="nd seen l${i} ${k === K ? 'cur' : ''}" data-k="${k}" aria-label="${f.nodes[k].end?.[0] || f.nodes[k].q}"><img src="${pic(f, k)}" alt="" loading="lazy"></button>` : `<span class="nd l${i}" data-k="${k}">${icon('lock')}</span>`).join('')}</div>`).join('')}</div>
  <ul class="leg">${ends(f).map((k, i) => `<li class="${s[k] ? '' : 'un'}">${icon(s[k] ? 'flag' : 'lock')}${s[k] ? f.nodes[k].end[0] : `النهاية ${i + 1}`}</li>`).join('')}${f.secret ? `<li class="${all ? '' : 'un'}">${icon(all ? 'phone' : 'lock')}${s[f.secret] ? f.nodes[f.secret].end[0] : all ? 'مكالمة أخيرة تنتظرك' : 'نهاية سرية بعد اكتشاف الكل'}</li>` : ''}</ul>`
  map.showModal(); ui.querySelector('.ask')?.pz?.()
  const box = map.querySelector('.tree'), b0 = box.getBoundingClientRect(), c = k => { const r = box.querySelector(`[data-k="${k}"]`).getBoundingClientRect(); return [r.left - b0.left + r.width / 2, r.top - b0.top, r.bottom - b0.top] }
  let d = ''; Object.keys(f.nodes).forEach(k => (f.nodes[k].c || []).forEach(([, t]) => { const p = c(k), q = c(t), m = (p[2] + q[1]) / 2; d += `<path class="${s[t] ? 'f' : ''}" d="M${p[0]} ${p[2]}C${p[0]} ${m} ${q[0]} ${m} ${q[0]} ${q[1]}"/>` })); box.querySelector('svg.ln').innerHTML = d
  map.querySelector('header button').onclick = () => map.close(); map.onclick = e => { if (e.target === map) map.close(); const k = e.target.closest('.seen')?.dataset.k; if (k) { map.close(); if (play.hidden) enter(f, k); else go(k) } }
}

/* الدخول والخروج */
function enter(f, k) {
  F = f; audio(); V.forEach(v => { v.muted = true; v.play().catch(() => { }); v.pause() }) // فتح الصوت داخل اللمسة على آيفون
  voice.play().catch(() => { }); home.hidden = true; play.hidden = false; home.querySelectorAll('video').forEach(v => v.pause())
  bar.innerHTML = `<button class="ib" id="x" aria-label="خروج">${icon('close')}</button><span class="clock">${tm(f)}</span><button class="ib" id="sk" aria-label="تخطي المشهد">${icon('skip')}</button><button class="ib" id="mp" aria-label="خريطة القرارات">${icon('map')}</button><button class="ib" id="snd"></button>`
  $('#x').onclick = leave; $('#mp').onclick = () => { V[A].pause(); showMap(); map.addEventListener('close', () => { if (!play.hidden && !V[A].ended && !ui.firstChild) V[A].play().catch(() => { }) }, { once: true }) }
  $('#sk').onclick = () => { const v = V[A]; if (!ui.firstChild && v.duration) v.currentTime = Math.max(v.currentTime, v.duration - .25) }; $('#snd').onclick = () => mute(!muted); mute(muted)
  if (location.hash !== '#' + f.id) history.pushState({ f: f.id }, '', '#' + f.id); score(f); amb(); go(k || f.root)
}
function leave(e) { run++; V.forEach(v => { v.pause(); v.classList.remove('on') }); voice.pause(); level(0, .4); play.hidden = true; map.open && map.close(); home.hidden = false; draw(); if (e?.type !== 'popstate' && location.hash) history.replaceState(null, '', location.pathname) }
addEventListener('popstate', e => { if (!play.hidden && !location.hash) leave(e) })
addEventListener('keydown', e => { if (play.hidden || map.open) return; const b = ui.querySelectorAll('.opt'); if (e.key === 'ArrowRight') b[0]?.focus(); if (e.key === 'ArrowLeft') b[1]?.focus(); if (e.key === 'Escape') leave(); if (e.key === 'm') mute(!muted) })
document.addEventListener('visibilitychange', () => { if (play.hidden) return; if (document.hidden) { V[A].pause(); voice.pause(); ac?.suspend() } else { ac?.resume(); if (!ui.firstChild && !V[A].ended && !map.open) V[A].play().catch(() => { }) ; if (ui.querySelector('.wave') && !voice.ended) voice.play().catch(() => { }) } })
const cx = $('#amb').getContext('2d'); let ar; function amb() { cancelAnimationFrame(ar); let l = 0; const f = t => { if (play.hidden) return; if (t - l > 120) { l = t; try { cx.globalAlpha = .35; cx.drawImage(V[A], 0, 0, 36, 64) } catch { } } ar = requestAnimationFrame(f) }; ar = requestAnimationFrame(f) }

/* الرئيسية */
const prog = f => { const n = found(f).length, t = ends(f).length; return `<div class="prog">${icon('flag')}<span>${n ? `اكتشفتَ ${n} من ${t} نهايات` : `${t} نهايات`}</span></div>` }
function draw() {
  const f = FILMS[0], has = Object.keys(seen(f)).length
  home.innerHTML = `<section class="hero"><video class="bg" src="v/${f.id}_hero.mp4" poster="${pic(f, 'hero')}" autoplay muted loop playsinline></video>
  <div class="top"><span class="brand"><img src="icon.svg" alt="">مفترق</span></div>
  <div class="in"><h1 class="disp">${f.title}</h1><p>${f.blurb} وما يحدث بعدها قرارك.</p><div class="acts"><button class="btn" data-f="0">${icon('play')}${has ? 'ابدأ من جديد' : 'ابدأ الفيلم'}</button>${has ? `<button class="btn sec" data-m="0">${icon('map')}قراراتك</button>` : ''}</div>${has ? prog(f) : `<div class="tip">${icon('head')}الأفضل بسماعة، وفي مكان هادئ</div>`}</div></section>
  ${FILMS.length > 1 ? `<section class="films"><h2>أفلامٌ أخرى تنتظر قرارك</h2><div class="grid">${FILMS.slice(1).map((g, i) => `<button class="card" data-f="${i + 1}"><video src="v/${g.id}_card.mp4" poster="${pic(g, 'hero')}" muted loop playsinline preload="none"></video><div><h3 class="disp">${g.title}</h3><p>${g.blurb}</p>${prog(g)}</div></button>`).join('')}</div></section>` : ''}
  <footer>القصص والأماكن خيالية، والمشاهد مولَّدة بالذكاء الاصطناعي.</footer>`
  home.querySelectorAll('[data-f]').forEach(b => b.onclick = () => enter(FILMS[b.dataset.f])); home.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { F = FILMS[b.dataset.m]; K = null; showMap() })
  home.querySelector('.bg')?.play().catch(() => { })
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => { }) : e.target.pause()), { threshold: .25 }); home.querySelectorAll('.card video').forEach(v => io.observe(v))
}
Promise.race([ready, wait(1500)]).then(draw)
if (location.hash) history.replaceState(null, '', location.pathname)
