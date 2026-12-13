{
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // Flatten programmes
  const ALL = UNIVERSITIES.flatMap(u => u.p.map(([s, cr, fee, kind, src]) => ({ u, s, cr, fee, kind, src: src || u.feeSrc, sub: SUBJECTS[s] })));
  const PROGS = ALL.filter(p => p.fee != null); // only fees published by universities are shown
  const FEE_UNIS = [...new Set(PROGS.map(p => p.u))];
  const cities = [...new Set(FEE_UNIS.map(u => u.city))];
  const TOP = Math.max(...PROGS.map(p => p.fee));
  const ANY = 1600000; // slider top = no upper limit
  const cheapest = {};
  for (const p of PROGS) if (!cheapest[p.s] || p.fee < cheapest[p.s]) cheapest[p.s] = p.fee;
  const byId = Object.fromEntries(UNIVERSITIES.map(u => [u.id, u]));


  // Typical entry requirements (indicative); waivers come from waivers.js per university
  const SCIENCE_ONLY = ["CSE", "EEE", "CE", "ARCH", "PHR"];

  const DEFAULT = { q: "", subject: "", city: "", area: "", min: 0, max: ANY, sort: "fee", view: "list",
    ssc: "", hsc: "", group: "", golden: false, no4th: false, eligibleOnly: true, hasWaiver: false, cmp: ["nsu", "ewu", "diu"] };
  let st = { ...DEFAULT, lang: "en" };
  try { Object.assign(st, JSON.parse(localStorage.getItem("edusearch") || "{}")); } catch (e) {}
  if (!I18N[st.lang]) st.lang = "en";
  st.cmp = (st.cmp || []).filter(id => byId[id]).slice(0, 3);
  let limit = 25, showHidden = false;
  const save = () => { try { localStorage.setItem("edusearch", JSON.stringify(st)); } catch (e) {} };

  // Language helpers
  const T = k => I18N[st.lang][k];
  const bn = () => st.lang === "bn";
  const num = (n, d = 0) => new Intl.NumberFormat(bn() ? "bn-BD" : "en-IN", { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(n);
  const year = n => num(n).replace(/[,]/g, "");
  const lakh = n => `৳${num(n / 1e5, 2)} ${T("lakh")}`;
  const taka = n => "৳" + num(Math.round(n));
  const subName = k => bn() ? SUBJECTS[k].bn : SUBJECTS[k].name;
  const subShort = k => bn() ? SUBJECTS[k].bnShort : SUBJECTS[k].short;
  const cityName = c => bn() ? (CITY_BN[c] || c) : c;

  // Results
  const gpa = v => { const n = parseFloat(v); return n >= 1 && n <= 5 ? n : null; };
  const results = () => { const s = gpa(st.ssc), h = gpa(st.hsc); return s && h ? { s, h, t: s + h } : null; };

  // Per-university waivers (waivers.js)
  const policy = u => WAIVERS[u.id] || { rules: [] };
  const hasRules = u => policy(u).rules.length > 0;
  const WAIVER_UNIS = UNIVERSITIES.filter(hasRules);
  function ruleMatches(r, res, code) {
    if (r.progs && !r.progs.includes(code)) return false;
    if (r.notProgs && r.notProgs.includes(code)) return false;
    if (r.golden && !(st.golden && res.s === 5 && res.h === 5)) return false;
    if (r.no4th && !((st.no4th || st.golden) && res.s === 5 && res.h === 5)) return false;
    if (r.both && (res.s < r.both || res.h < r.both)) return false;
    if (r.ssc && res.s < r.ssc) return false;
    if (r.hsc && res.h < r.hsc) return false;
    if (r.total && res.t < r.total - 1e-9) return false;
    return true;
  }
  function share(dur, u, years) {
    const terms = policy(u).terms || 3, n = years * terms;
    return dur === "all" ? 1 : dur === "y1" ? 1 / years : dur === "unk" ? 1 / n : Math.min(1, +dur.slice(1) / n);
  }
  const wcache = new Map();
  function waiverFor(p) {
    const res = results();
    if (!res || !hasRules(p.u)) return null;
    const key = p.u.id + p.s + [st.ssc, st.hsc, st.golden, st.no4th].join("|");
    if (wcache.has(key)) return wcache.get(key);
    const pol = policy(p.u), hits = pol.rules.filter(r => ruleMatches(r, res, p.s));
    const used = pol.stack ? hits : hits.slice(0, 1);
    const save = Math.min(p.fee, used.reduce((a, r) => a + r.pct / 100 * p.fee * share(r.dur, p.u, p.sub.years), 0));
    const w = { used, save };
    wcache.set(key, w);
    return w;
  }
  function eligible(p) {
    const r = results();
    if (!r) return true;
    if (r.s < 2.5 || r.h < 2.5 || r.t < 6) return false;
    if (SCIENCE_ONLY.includes(p.s) && st.group && st.group !== "sci") return false;
    if (p.s === "PHR" && (r.s < 3.5 || r.h < 3.5 || r.t < 8)) return false;
    return true;
  }

  const eff = p => p.fee - (waiverFor(p)?.save || 0);

  function fillSelects() {
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    const subj = opt("", T("allSubjects")) + Object.keys(SUBJECTS).map(k => opt(k, subName(k))).join("");
    $$(".subjSel").forEach(el => el.innerHTML = subj);
    $$(".groupSel").forEach(el => el.innerHTML = opt("", T("anyGroup")) + opt("sci", T("gSci")) + opt("bus", T("gBus")) + opt("hum", T("gHum")));
    $$(".citySel").forEach(el => el.innerHTML = opt("", T("allCities")) + cities.map(c => opt(c, cityName(c))).join(""));
    fillAreas();
  }
  function fillAreas() {
    const us = FEE_UNIS.filter(u => !st.city || u.city === st.city);
    const areas = [...new Map(us.map(u => [u.area + "|" + u.city, u])).values()].sort((a, b) => a.area.localeCompare(b.area));
    if (st.area && !areas.some(u => u.area === st.area)) st.area = "";
    $$(".areaSel").forEach(el => el.innerHTML = `<option value="">${esc(T("allAreas"))}</option>` +
      areas.map(u => `<option value="${esc(u.area)}">${esc(u.area)}${st.city ? "" : " · " + esc(cityName(u.city))}</option>`).join(""));
  }

  function applyLang() {
    document.documentElement.lang = st.lang;
    $$("[data-t]").forEach(el => { el.textContent = T(el.dataset.t); });
    $$("[data-tp]").forEach(el => { el.placeholder = T(el.dataset.tp); });
    $$("[data-ta]").forEach(el => { el.alt = T(el.dataset.ta); });
    $$("[data-ta-label]").forEach(el => { el.setAttribute("aria-label", T(el.dataset.taLabel)); });
    $("#lang").lang = bn() ? "en" : "bn";
    fillSelects(); renderStats(); renderSubjects(); renderGuide(); renderWaivers();
  }

  function syncControls() {
    $$("[data-f]").forEach(el => {
      const v = st[el.dataset.f];
      if (el.type === "checkbox") el.checked = !!v;
      else if (document.activeElement !== el || el.type !== "number") el.value = v;
    });
    $$(".rangeOut").forEach(el => el.textContent = T("rangeOut")(lakh(st.min), st.max >= ANY ? T("any") : lakh(st.max)));
    $$(".seg button").forEach(b => b.classList.toggle("on", b.dataset.view === st.view));
    const r = results(), bad = (st.ssc && !gpa(st.ssc)) || (st.hsc && !gpa(st.hsc));
    $$(".wnote").forEach(el => {
      const n = r ? WAIVER_UNIS.filter(u => PROGS.some(p => p.u === u && waiverFor(p)?.used.length)).length : 0;
      el.textContent = bad ? T("waiverBad") : r ? T("waiverCount")(num(n), num(WAIVER_UNIS.length)) : T("waiverNone");
      el.classList.toggle("bad", !!bad);
    });
  }

  function matches(p) {
    if (st.subject && p.s !== st.subject) return false;
    if (st.city && p.u.city !== st.city) return false;
    if (st.area && p.u.area !== st.area) return false;
    if (st.hasWaiver && !hasRules(p.u)) return false;
    const e = eff(p);
    if (e < st.min || (st.max < ANY && e > st.max)) return false;
    const toks = st.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return true;
    const hay = [p.u.name, p.u.short, p.u.city, CITY_BN[p.u.city], p.u.area, p.sub.name, p.sub.short, p.sub.bn, p.sub.bnShort, p.s, p.sub.group].join(" ").toLowerCase();
    return toks.every(t => hay.includes(t));
  }

  const sorters = {
    fee: (a, b) => eff(a) - eff(b),
    "-fee": (a, b) => eff(b) - eff(a),
    credit: (a, b) => eff(a) / a.cr - eff(b) / b.cr,
    name: (a, b) => a.u.name.localeCompare(b.u.name) || eff(a) - eff(b)
  };

  const durText = d => T("dur")[d] || "";
  function waiverHTML(p) {
    if (!hasRules(p.u)) return `<div class="wv none">${esc(T("noPolicy"))}</div>`;
    const w = waiverFor(p);
    if (!w) return "";
    if (!w.used.length) return `<div class="wv none">${esc(T("noMatch"))}</div>`;
    return w.used.map(r => `<div class="wv yes">${esc(T("applied")(num(r.pct), durText(r.dur), taka(r.pct / 100 * p.fee * share(r.dur, p.u, p.sub.years))))}</div>`).join("");
  }

  const kindHTML = p => {
    const label = esc(T("kind")[p.kind]);
    return p.kind !== "e" && p.src ? `<a class="kind k${p.kind}" href="${esc(p.src)}" target="_blank" rel="noopener">${label}</a>` : `<span class="kind k${p.kind}">${label}</span>`;
  };

  const cmpBox = id => `<label class="chk"><input type="checkbox" data-cmp="${id}" ${st.cmp.includes(id) ? "checked" : ""}> ${esc(T("compare"))}</label>`;

  function renderResults() {
    const found = PROGS.filter(matches).sort(sorters[st.sort]);
    const filterElig = st.eligibleOnly && results() && !showHidden;
    const list = filterElig ? found.filter(eligible) : found;
    const hidden = found.length - list.length;
    $("#resTitle").textContent = st.subject ? T("subjProgs")(subName(st.subject)) : T("allProgs");
    const out = $("#results");
    const hiddenNote = hidden ? `<p class="hidden">${esc(T("hiddenN")(num(hidden)))} <button type="button" class="link" id="showHidden">${esc(T("showAll"))}</button></p>` : "";
    if (!list.length) { out.innerHTML = `<p class="empty">${esc(T("none"))}</p>` + hiddenNote; return; }
    const unis = new Set(list.map(p => p.u.id));
    const where = st.area ? st.area : st.city ? cityName(st.city) : "";
    let html = `<p class="count">${esc(T("count")(num(list.length), num(unis.size), where, st.subject ? subShort(st.subject) : T("all"), lakh(Math.min(...list.map(eff)))))}</p>` + hiddenNote;

    if (st.view === "list") {
      html += list.slice(0, limit).map(p => {
        const low = p.fee === cheapest[p.s], e = eff(p);
        return `<div class="row${low ? " cheap" : ""}">
          <div><h3>${esc(subShort(p.s))} · ${esc(p.u.short)}${low ? `<span class="tag">${esc(T("lowest")(subShort(p.s)))}</span>` : ""}</h3>
            <div class="meta">${esc(p.u.name)} · ${esc(p.u.area)}, ${esc(cityName(p.u.city))} · ${num(p.cr)} ${esc(T("credits"))} · ${num(p.sub.years)} ${esc(T("years"))}</div></div>
          <div class="track" title="${esc(lakh(e))}"><div class="fill" style="width:${(e / TOP * 100).toFixed(1)}%"></div></div>
          <div><div class="fee">${esc(lakh(e))}</div>
            <div class="sub">${e < p.fee ? `<span class="was">${esc(lakh(p.fee))}</span>` : ""}${taka(e / p.cr)} ${esc(T("perCredit"))} · ${taka(e / p.sub.years)} ${esc(T("perYear"))}</div>
            ${kindHTML(p)}${waiverHTML(p)}${cmpBox(p.u.id)}</div>
        </div>`;
      }).join("");
      if (list.length > limit) html += `<button type="button" class="ghost more" id="more">${esc(T("more")(num(Math.min(25, list.length - limit)), num(list.length - limit)))}</button>`;
    } else {
      const groups = {};
      for (const p of list) (groups[p.u.id] ||= []).push(p);
      const minFee = g => Math.min(...g.map(eff));
      const order = Object.values(groups).sort((a, b) => st.sort === "name" ? a[0].u.name.localeCompare(b[0].u.name) : st.sort === "-fee" ? minFee(b) - minFee(a) : minFee(a) - minFee(b));
      html += `<div class="unigrid">${order.map(g => {
        const u = g[0].u;
        return `<article class="card"><h3>${esc(u.name)}</h3>
          <div class="sub">${esc(u.area)}, ${esc(cityName(u.city))} · ${esc(T("founded"))} ${year(u.founded)}</div>
          ${hasRules(u) ? (results() ? "" : `<div class="wv yes">${esc(T("navWaivers"))}: ${esc(policy(u).rules.map(r => num(r.pct) + "%").filter((v, i, a) => a.indexOf(v) === i).join(", "))}</div>`) : `<div class="wv none">${esc(T("noPolicy"))}</div>`}
          <ul>${g.sort((a, b) => eff(a) - eff(b)).map(p => `<li><span>${esc(subShort(p.s))} <span class="sub">${num(p.cr)} ${esc(T("cr"))}</span> ${kindHTML(p)}</span><b>${esc(lakh(eff(p)))}</b></li>`).join("")}</ul>
          ${(() => { const nf = ALL.filter(p => p.u === u && p.fee == null).map(p => subShort(p.s)); return nf.length ? `<p class="small fnote">${esc(T("noFeeList")(nf.join(", ")))}</p>` : ""; })()}
          ${u.feeNote ? `<p class="small fnote">${esc(u.feeNote[st.lang])}</p>` : ""}
          <div class="links2"><a href="${esc(u.feeSrc || u.web)}" target="_blank" rel="noopener">${esc(T(u.feeSrc ? "feePage" : "web"))}</a>${cmpBox(u.id)}</div>
        </article>`;
      }).join("")}</div>`;
    }
    out.innerHTML = html;
  }

  function renderSubjects() {
    $("#subjectGrid").innerHTML = Object.keys(SUBJECTS).map(k => {
      const fees = PROGS.filter(p => p.s === k).map(p => p.fee);
      const lo = Math.min(...fees), hi = Math.max(...fees), md = median(fees);
      const cheapU = PROGS.find(p => p.s === k && p.fee === lo).u.short;
      return `<button type="button" class="subj" data-subj="${k}">
        <h3>${esc(subName(k))}</h3>
        <div class="sub">${esc(T("subjMeta")(num(fees.length), num(SUBJECTS[k].years), cheapU))}</div>
        <div class="range" aria-hidden="true"><i style="left:${lo / TOP * 100}%;right:${100 - hi / TOP * 100}%"></i><u style="left:calc(${md / TOP * 100}% - 2px)"></u></div>
        <div class="rl"><span>${esc(T("from"))} <b>${esc(lakh(lo))}</b></span><span>${esc(T("typical"))} <b>${esc(lakh(md))}</b></span><span>${esc(T("upTo"))} <b>${esc(lakh(hi))}</b></span></div>
      </button>`;
    }).join("");
  }

  function renderStats() {
    const cse = PROGS.filter(p => p.s === "CSE").map(p => p.fee);
    const bba = PROGS.filter(p => p.s === "BBA").map(p => p.fee);
    $("#stats").innerHTML = [
      [num(new Set(PROGS.map(p => p.u)).size), T("st1")(num(new Set(PROGS.map(p => p.u.city)).size))],
      [num(PROGS.length), T("st2")],
      [lakh(Math.min(...cse)), T("st3")],
      [lakh(Math.min(...bba)), T("st4")]
    ].map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("");
    $("#heroStat").textContent = T("hero")(num(Math.max(...cse) / Math.min(...cse), 1));
  }

  function renderGuide() {
    $("#guideTables").innerHTML = `<div><h3>${esc(T("erH"))}</h3>
        ${T("er").map(([a, b]) => `<div class="er"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}
        <p class="small">${esc(T("erNote"))}</p></div>`;
  }

  function condLabel(r) {
    const names = l => l.map(subShort).join(", ");
    const parts = [];
    if (r.golden) parts.push(T("cGolden"));
    else if (r.no4th) parts.push(T("cNo4th"));
    else {
      if (r.both) parts.push(T("cBoth")(num(r.both, 2)));
      if (r.ssc) parts.push(T("cSsc")(num(r.ssc, 2)));
      if (r.hsc) parts.push(T("cHsc")(num(r.hsc, 2)));
      if (r.total) parts.push(T("cTotal")(num(r.total, 2)));
    }
    if (r.progs) parts.push(T("cOnly")(names(r.progs)));
    if (r.notProgs) parts.push(T("cExcept")(names(r.notProgs)));
    return parts.join(" · ");
  }

  const compactMQ = window.matchMedia("(max-width: 600px)");
  let compact = compactMQ.matches;
  const wvOpen = new Set();
  compactMQ.addEventListener("change", e => { compact = e.matches; renderWaivers(); });
  function renderWaivers() {
    const res = results();
    const order = [...WAIVER_UNIS.sort((a, b) => a.name.localeCompare(b.name)),
      ...UNIVERSITIES.filter(u => !hasRules(u)).sort((a, b) => a.name.localeCompare(b.name))];
    $("#waiverList").innerHTML = order.map(u => {
      const pol = policy(u), note = pol.note ? pol.note[st.lang] : "";
      const applied = new Set();
      if (res) for (const [c] of u.p) { const m = pol.rules.filter(r => ruleMatches(r, res, c)); (pol.stack ? m : m.slice(0, 1)).forEach(r => applied.add(r)); }
      const body = pol.rules.length
        ? `<ul>${pol.rules.map(r => {
            const hit = applied.has(r);
            return `<li class="${hit ? "hit" : ""}"><span>${esc(condLabel(r))}<span class="sub"> ${esc(durText(r.dur))}</span></span><b>${num(r.pct)}%</b></li>`;
          }).join("")}</ul>`
        : `<p class="nopol">${esc(T("noPolicyLong"))}</p>`;
      const top = pol.rules.length ? Math.max(...pol.rules.map(r => r.pct)) : 0;
      const mine = applied.size ? Math.max(...[...applied].map(r => r.pct)) : 0;
      const badge = mine ? `<span class="wbadge you">${esc(T("wvYou")(num(mine)))}</span>`
        : top ? `<span class="wbadge">${esc(T("wvUpTo")(num(top)))}</span>` : `<span class="wbadge no">${esc(T("wvNoneShort"))}</span>`;
      const open = !compact || wvOpen.has(u.id);
      return `<details class="card wcard${pol.rules.length ? "" : " off"}" data-wv="${u.id}"${open ? " open" : ""}><summary><span class="wsum"><h3>${esc(u.name)}</h3>
        <span class="sub">${esc(u.short)} · ${esc(cityName(u.city))}</span></span>${badge}</summary>${body}
        ${note ? `<p class="small">${esc(note)}</p>` : ""}
        <div class="links2"><a href="${esc(pol.src || u.web)}" target="_blank" rel="noopener">${esc(T(pol.src ? "official" : "web"))}</a></div></details>`;
    }).join("");
  }

  function renderCompare() {
    const opts = id => `<option value="">${esc(T("choose"))}</option>` + [...UNIVERSITIES].sort((a, b) => a.name.localeCompare(b.name))
      .map(u => `<option value="${u.id}" ${u.id === id ? "selected" : ""}>${esc(u.short)} · ${esc(u.name)}</option>`).join("");
    $("#pickers").innerHTML = [0, 1, 2].map(i => `<label>${esc(T("uniN")(num(i + 1)))}<select data-pick="${i}">${opts(st.cmp[i])}</select></label>`).join("");
    const us = st.cmp.map(id => byId[id]).filter(Boolean);
    if (!us.length) { $("#compareOut").innerHTML = `<p class="empty">${esc(T("pickOne"))}</p>`; return; }
    const keys = Object.keys(SUBJECTS).filter(k => us.some(u => u.p.some(p => p[0] === k)));
    const cell = (u, k) => { const p = ALL.find(p => p.u === u && p.s === k); return !p ? null : p.fee == null ? "nf" : eff(p); };
    const rows = keys.map(k => {
      const vals = us.map(u => cell(u, k)), have = vals.filter(v => typeof v === "number"), best = have.length > 1 ? Math.min(...have) : -1;
      return `<tr><td>${esc(subName(k))}</td>${vals.map((v, i) => v == null ? `<td class="na">${esc(T("notOffered"))}</td>` : v === "nf" ? `<td class="na">${esc(T("noFee"))}</td>` : `<td class="${v === best ? "best" : ""}">${esc(lakh(v))}<br><span class="kind k${PROGS.find(p => p.u === us[i] && p.s === k).kind}">${esc(T("kind")[PROGS.find(p => p.u === us[i] && p.s === k).kind])}</span></td>`).join("")}</tr>`;
    }).join("");
    $("#compareOut").innerHTML = `<div class="scroll"><table>
      <thead><tr><th>${esc(T("thSubject"))}</th>${us.map(u => `<th>${esc(u.short)}</th>`).join("")}</tr></thead>
      <tbody><tr><td>${esc(T("location"))}</td>${us.map(u => `<td>${esc(u.area)}, ${esc(cityName(u.city))}</td>`).join("")}</tr>
      <tr><td>${esc(T("navWaivers"))}</td>${us.map(u => `<td>${hasRules(u) ? esc(policy(u).rules.map(r => num(r.pct) + "%").filter((v, i, a) => a.indexOf(v) === i).join(", ")) : `<span class="sub">${esc(T("noPolicy"))}</span>`}</td>`).join("")}</tr>
      <tr><td>${esc(T("foundedCap"))}</td>${us.map(u => `<td>${year(u.founded)}</td>`).join("")}</tr>
      ${rows}
      <tr><td>${esc(T("listed"))}</td>${us.map(u => `<td>${num(u.p.length)}</td>`).join("")}</tr></tbody></table></div>
      <p class="note" style="margin-top:12px">${esc(T("redNote"))}</p>`;
  }

  const render = () => { syncControls(); renderResults(); renderCompare(); renderWaivers(); save(); };

  // One handler for every filter control (data-f="stateKey")
  function onFilter(e) {
    const el = e.target.closest("[data-f]");
    if (!el) return;
    const k = el.dataset.f;
    if (e.type === "input" && (el.tagName === "SELECT" || el.type === "checkbox")) return; // handled on change
    st[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value;
    if (k === "min" && st.min > st.max) st.max = st.min;
    if (k === "max" && st.max < st.min) st.min = st.max;
    if (k === "city") fillAreas();
    limit = 25; showHidden = false;
    render();
  }
  document.addEventListener("input", onFilter);
  document.addEventListener("change", onFilter);

  $("#finder").addEventListener("submit", e => { e.preventDefault(); $("#search").scrollIntoView(); });
  $("#reset").addEventListener("click", () => { st = { ...DEFAULT, cmp: st.cmp, view: st.view, lang: st.lang }; limit = 25; fillAreas(); render(); });
  $("#lang").addEventListener("click", () => { st.lang = bn() ? "en" : "bn"; applyLang(); render(); });
  document.querySelector(".seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st.view = b.dataset.view; render(); } });

  $("#results").addEventListener("click", e => {
    if (e.target.id === "more") { limit += 25; renderResults(); }
    if (e.target.id === "showHidden") { showHidden = true; renderResults(); }
  });
  document.addEventListener("change", e => {
    const c = e.target.closest("[data-cmp]");
    if (c) {
      const id = c.dataset.cmp;
      st.cmp = c.checked ? [...st.cmp.filter(x => x !== id), id].slice(-3) : st.cmp.filter(x => x !== id);
      render();
    }
    const pk = e.target.closest("[data-pick]");
    if (pk) {
      const arr = [...st.cmp]; arr[+pk.dataset.pick] = pk.value;
      st.cmp = [...new Set(arr.filter(Boolean))].slice(0, 3);
      render();
    }
  });
  $("#subjectGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-subj]");
    if (b) { st.subject = b.dataset.subj; st.q = ""; st.sort = "fee"; limit = 25; render(); $("#search").scrollIntoView(); }
  });

  $("#waiverList").addEventListener("toggle", e => {
    const d = e.target.closest?.("[data-wv]");
    if (d && compact) d.open ? wvOpen.add(d.dataset.wv) : wvOpen.delete(d.dataset.wv);
  }, true);

  // Bottom tab bar: highlight the section in view
  const tabs = [...$$("[data-tab]")];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) tabs.forEach(t => t.classList.toggle("on", t.dataset.tab === e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  tabs.forEach(t => { const sec = document.getElementById(t.dataset.tab); if (sec) io.observe(sec); });

  if (window.matchMedia("(max-width: 860px)").matches) $("#filters").open = false;
  applyLang(); render();
}
