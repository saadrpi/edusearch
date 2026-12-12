{
  const $ = s => document.querySelector(s);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // Flatten programmes
  const PROGS = UNIVERSITIES.flatMap(u => u.p.map(([s, cr, fee]) => ({ u, s, cr, fee, sub: SUBJECTS[s] })));
  const TOP = Math.max(...PROGS.map(p => p.fee));
  const cheapest = {};
  for (const p of PROGS) if (!cheapest[p.s] || p.fee < cheapest[p.s]) cheapest[p.s] = p.fee;
  const byId = Object.fromEntries(UNIVERSITIES.map(u => [u.id, u]));
  const cities = [...new Set(UNIVERSITIES.map(u => u.city))];

  const DEFAULT = { q: "", subject: "", city: "", max: 1600000, sort: "fee", view: "list", waiver: 0, cmp: ["nsu", "ewu", "diu"] };
  let st = { ...DEFAULT, lang: "en" };
  try { Object.assign(st, JSON.parse(localStorage.getItem("edusearch") || "{}")); } catch (e) {}
  if (!I18N[st.lang]) st.lang = "en";
  st.cmp = (st.cmp || []).filter(id => byId[id]).slice(0, 3);
  let limit = 25;
  const save = () => { try { localStorage.setItem("edusearch", JSON.stringify(st)); } catch (e) {} };

  // Language helpers
  const T = k => I18N[st.lang][k];
  const bn = () => st.lang === "bn";
  const num = (n, d = 0) => new Intl.NumberFormat(bn() ? "bn-BD" : "en-IN", { maximumFractionDigits: d }).format(n);
  const lakh = n => `৳${num(n / 1e5, 2)} ${T("lakh")}`;
  const taka = n => "৳" + num(Math.round(n));
  const subName = k => bn() ? SUBJECTS[k].bn : SUBJECTS[k].name;
  const subShort = k => bn() ? SUBJECTS[k].bnShort : SUBJECTS[k].short;
  const cityName = c => bn() ? (CITY_BN[c] || c) : c;

  function applyLang() {
    document.documentElement.lang = st.lang;
    document.querySelectorAll("[data-t]").forEach(el => { el.textContent = T(el.dataset.t); });
    document.querySelectorAll("[data-tp]").forEach(el => { el.placeholder = T(el.dataset.tp); });
    $("#lang").lang = bn() ? "en" : "bn";
    $("#subject").innerHTML = `<option value="">${esc(T("allSubjects"))}</option>` +
      Object.keys(SUBJECTS).map(k => `<option value="${k}">${esc(subName(k))}</option>`).join("");
    $("#city").innerHTML = `<option value="">${esc(T("allCities"))}</option>` +
      cities.map(c => `<option value="${esc(c)}">${esc(cityName(c))}</option>`).join("");
    renderStats(); renderSubjects();
  }

  const eff = p => p.fee * (1 - st.waiver / 100);

  function syncControls() {
    $("#q").value = st.q; $("#subject").value = st.subject; $("#city").value = st.city;
    $("#max").value = st.max; $("#maxOut").textContent = st.max >= 1600000 ? T("any") : lakh(st.max);
    $("#sort").value = st.sort; $("#waiver").value = st.waiver; $("#waiverOut").textContent = num(st.waiver) + "%";
    document.querySelectorAll(".seg button").forEach(b => b.classList.toggle("on", b.dataset.view === st.view));
  }

  function matches(p) {
    if (st.subject && p.s !== st.subject) return false;
    if (st.city && p.u.city !== st.city) return false;
    if (st.max < 1600000 && eff(p) > st.max) return false;
    const toks = st.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return true;
    const hay = [p.u.name, p.u.short, p.u.city, CITY_BN[p.u.city], p.u.area, p.sub.name, p.sub.short, p.sub.bn, p.sub.bnShort, p.s, p.sub.group].join(" ").toLowerCase();
    return toks.every(t => hay.includes(t));
  }

  const sorters = {
    fee: (a, b) => a.fee - b.fee,
    "-fee": (a, b) => b.fee - a.fee,
    credit: (a, b) => a.fee / a.cr - b.fee / b.cr,
    name: (a, b) => a.u.name.localeCompare(b.u.name) || a.fee - b.fee
  };

  const cmpBox = id => `<label class="chk"><input type="checkbox" data-cmp="${id}" ${st.cmp.includes(id) ? "checked" : ""}> ${esc(T("compare"))}</label>`;

  function renderResults() {
    const list = PROGS.filter(matches).sort(sorters[st.sort]);
    $("#resTitle").textContent = st.subject ? T("subjProgs")(subName(st.subject)) : T("allProgs");
    const out = $("#results");
    if (!list.length) { out.innerHTML = `<p class="empty">${esc(T("none"))}</p>`; return; }
    const unis = new Set(list.map(p => p.u.id));
    let html = `<p class="count">${esc(T("count")(num(list.length), num(unis.size), st.city ? cityName(st.city) : "", st.subject ? subShort(st.subject) : T("all"), lakh(Math.min(...list.map(eff)))))}</p>`;

    if (st.view === "list") {
      html += list.slice(0, limit).map(p => {
        const low = p.fee === cheapest[p.s], e = eff(p);
        return `<div class="row${low ? " cheap" : ""}">
          <div><h3>${esc(subShort(p.s))} · ${esc(p.u.short)}${low ? `<span class="tag">${esc(T("lowest")(subShort(p.s)))}</span>` : ""}</h3>
            <div class="meta">${esc(p.u.name)} · ${esc(p.u.area)}, ${esc(cityName(p.u.city))} · ${num(p.cr)} ${esc(T("credits"))} · ${num(p.sub.years)} ${esc(T("years"))}</div></div>
          <div class="track" title="${esc(lakh(e))}"><div class="fill" style="width:${(e / TOP * 100).toFixed(1)}%"></div></div>
          <div><div class="fee">${esc(lakh(e))}</div>
            <div class="sub">${st.waiver ? `<span class="was">${esc(lakh(p.fee))}</span>` : ""}${taka(e / p.cr)} ${esc(T("perCredit"))} · ${taka(e / p.sub.years)} ${esc(T("perYear"))}</div>
            ${cmpBox(p.u.id)}</div>
        </div>`;
      }).join("");
      if (list.length > limit) html += `<button type="button" class="ghost more" id="more">${esc(T("more")(num(Math.min(25, list.length - limit)), num(list.length - limit)))}</button>`;
    } else {
      const groups = {};
      for (const p of list) (groups[p.u.id] ||= []).push(p);
      const minFee = g => Math.min(...g.map(p => p.fee));
      const order = Object.values(groups).sort((a, b) => st.sort === "name" ? a[0].u.name.localeCompare(b[0].u.name) : st.sort === "-fee" ? minFee(b) - minFee(a) : minFee(a) - minFee(b));
      html += `<div class="unigrid">${order.map(g => {
        const u = g[0].u;
        return `<article class="card"><h3>${esc(u.name)}</h3>
          <div class="sub">${esc(u.area)}, ${esc(cityName(u.city))} · ${esc(T("founded"))} ${num(u.founded).replace(/[,،]/g, "")}</div>
          <ul>${g.sort((a, b) => a.fee - b.fee).map(p => `<li><span>${esc(subShort(p.s))} <span class="sub">${num(p.cr)} ${esc(T("cr"))}</span></span><b>${esc(lakh(eff(p)))}</b></li>`).join("")}</ul>
          <div class="links2"><a href="${esc(u.web)}" target="_blank" rel="noopener">${esc(T("web"))}</a>${cmpBox(u.id)}</div>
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
      [num(UNIVERSITIES.length), T("st1")(num(cities.length))],
      [num(PROGS.length), T("st2")],
      [lakh(Math.min(...cse)), T("st3")],
      [lakh(Math.min(...bba)), T("st4")]
    ].map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("");
    $("#heroStat").textContent = T("hero")(num(Math.max(...cse) / Math.min(...cse), 1));
  }

  function renderCompare() {
    const opts = id => `<option value="">${esc(T("choose"))}</option>` + [...UNIVERSITIES].sort((a, b) => a.name.localeCompare(b.name))
      .map(u => `<option value="${u.id}" ${u.id === id ? "selected" : ""}>${esc(u.short)} · ${esc(u.name)}</option>`).join("");
    $("#pickers").innerHTML = [0, 1, 2].map(i => `<label>${esc(T("uniN")(num(i + 1)))}<select data-pick="${i}">${opts(st.cmp[i])}</select></label>`).join("");
    const us = st.cmp.map(id => byId[id]).filter(Boolean);
    if (!us.length) { $("#compareOut").innerHTML = `<p class="empty">${esc(T("pickOne"))}</p>`; return; }
    const keys = Object.keys(SUBJECTS).filter(k => us.some(u => u.p.some(p => p[0] === k)));
    const cell = (u, k) => { const p = u.p.find(p => p[0] === k); return p ? p[2] * (1 - st.waiver / 100) : null; };
    const rows = keys.map(k => {
      const vals = us.map(u => cell(u, k)), have = vals.filter(v => v != null), best = have.length > 1 ? Math.min(...have) : -1;
      return `<tr><td>${esc(subName(k))}</td>${vals.map(v => v == null ? `<td class="na">${esc(T("notOffered"))}</td>` : `<td class="${v === best ? "best" : ""}">${esc(lakh(v))}</td>`).join("")}</tr>`;
    }).join("");
    $("#compareOut").innerHTML = `<div class="scroll"><table>
      <thead><tr><th>${esc(T("thSubject"))}${st.waiver ? ` <span class="sub">${esc(T("withWaiver")(num(st.waiver)))}</span>` : ""}</th>${us.map(u => `<th>${esc(u.short)}</th>`).join("")}</tr></thead>
      <tbody><tr><td>${esc(T("location"))}</td>${us.map(u => `<td>${esc(u.area)}, ${esc(cityName(u.city))}</td>`).join("")}</tr>
      <tr><td>${esc(T("foundedCap"))}</td>${us.map(u => `<td>${num(u.founded).replace(/[,،]/g, "")}</td>`).join("")}</tr>
      ${rows}
      <tr><td>${esc(T("listed"))}</td>${us.map(u => `<td>${num(u.p.length)}</td>`).join("")}</tr></tbody></table></div>
      <p class="note" style="margin-top:12px">${esc(T("redNote"))}</p>`;
  }

  const render = () => { syncControls(); renderResults(); renderCompare(); save(); };

  // Events
  const set = (k, v) => { st[k] = v; limit = 25; render(); };
  $("#q").addEventListener("input", e => set("q", e.target.value));
  $("#subject").addEventListener("change", e => set("subject", e.target.value));
  $("#city").addEventListener("change", e => set("city", e.target.value));
  $("#max").addEventListener("input", e => set("max", +e.target.value));
  $("#sort").addEventListener("change", e => set("sort", e.target.value));
  $("#waiver").addEventListener("input", e => set("waiver", +e.target.value));
  $("#finder").addEventListener("submit", e => { e.preventDefault(); $("#search").scrollIntoView(); });
  $("#reset").addEventListener("click", () => { st = { ...DEFAULT, cmp: st.cmp, view: st.view, lang: st.lang }; limit = 25; render(); });
  $("#lang").addEventListener("click", () => { st.lang = bn() ? "en" : "bn"; applyLang(); render(); });
  document.querySelector(".seg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) set("view", b.dataset.view); });

  $("#results").addEventListener("click", e => { if (e.target.id === "more") { limit += 25; renderResults(); } });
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

  applyLang(); render();
}
