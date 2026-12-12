{
  const $ = s => document.querySelector(s);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const lakh = n => "৳" + Number((n / 1e5).toFixed(2)) + " lakh";
  const taka = n => "৳" + Math.round(n).toLocaleString("en-IN");
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // Flatten programmes
  const PROGS = UNIVERSITIES.flatMap(u => u.p.map(([s, cr, fee]) => ({ u, s, cr, fee, sub: SUBJECTS[s] })));
  const TOP = Math.max(...PROGS.map(p => p.fee));
  const cheapest = {};
  for (const p of PROGS) if (!cheapest[p.s] || p.fee < cheapest[p.s]) cheapest[p.s] = p.fee;
  const byId = Object.fromEntries(UNIVERSITIES.map(u => [u.id, u]));

  const DEFAULT = { q: "", subject: "", city: "", max: 1600000, sort: "fee", view: "list", waiver: 0, cmp: ["nsu", "ewu", "diu"] };
  let st = { ...DEFAULT };
  try { Object.assign(st, JSON.parse(localStorage.getItem("edusearch") || "{}")); } catch (e) {}
  st.cmp = (st.cmp || []).filter(id => byId[id]).slice(0, 3);
  let limit = 25;
  const save = () => { try { localStorage.setItem("edusearch", JSON.stringify(st)); } catch (e) {} };

  // Controls
  const subjSel = $("#subject"), citySel = $("#city");
  subjSel.innerHTML += Object.entries(SUBJECTS).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join("");
  const cities = [...new Set(UNIVERSITIES.map(u => u.city))];
  citySel.innerHTML += cities.map(c => `<option>${esc(c)}</option>`).join("");

  const eff = p => p.fee * (1 - st.waiver / 100);

  function syncControls() {
    $("#q").value = st.q; subjSel.value = st.subject; citySel.value = st.city;
    $("#max").value = st.max; $("#maxOut").textContent = st.max >= 1600000 ? "Any" : lakh(st.max);
    $("#sort").value = st.sort; $("#waiver").value = st.waiver; $("#waiverOut").textContent = st.waiver + "%";
    document.querySelectorAll(".seg button").forEach(b => b.classList.toggle("on", b.dataset.view === st.view));
  }

  function matches(p) {
    if (st.subject && p.s !== st.subject) return false;
    if (st.city && p.u.city !== st.city) return false;
    if (st.max < 1600000 && eff(p) > st.max) return false;
    const toks = st.q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return true;
    const hay = [p.u.name, p.u.short, p.u.city, p.u.area, p.sub.name, p.sub.short, p.s, p.sub.group].join(" ").toLowerCase();
    return toks.every(t => hay.includes(t));
  }

  const sorters = {
    fee: (a, b) => a.fee - b.fee,
    "-fee": (a, b) => b.fee - a.fee,
    credit: (a, b) => a.fee / a.cr - b.fee / b.cr,
    name: (a, b) => a.u.name.localeCompare(b.u.name) || a.fee - b.fee
  };

  function feeHTML(p) {
    const e = eff(p);
    return `<div class="fee">${lakh(e)}</div>
      <div class="sub">${st.waiver ? `<span class="was">${lakh(p.fee)}</span>` : ""}${taka(e / p.cr)} per credit · ${taka(e / p.sub.years)} a year</div>`;
  }

  function renderResults() {
    const list = PROGS.filter(matches).sort(sorters[st.sort]);
    const s = st.subject ? SUBJECTS[st.subject].short : "All";
    $("#resTitle").textContent = st.subject ? `${SUBJECTS[st.subject].name} programmes` : "All programmes";
    const out = $("#results");
    if (!list.length) { out.innerHTML = `<p class="empty">No programmes match. Try a higher budget, a bigger waiver or another city.</p>`; return; }
    const unis = new Set(list.map(p => p.u.id));
    let html = `<p class="count">${list.length} programme${list.length > 1 ? "s" : ""} at ${unis.size} universit${unis.size > 1 ? "ies" : "y"}${st.city ? " in " + esc(st.city) : ""} · ${esc(s)} · cheapest ${lakh(Math.min(...list.map(eff)))}</p>`;

    if (st.view === "list") {
      html += list.slice(0, limit).map(p => {
        const low = p.fee === cheapest[p.s];
        return `<div class="row${low ? " cheap" : ""}">
          <div><h3>${esc(p.sub.short)} · ${esc(p.u.short)}${low ? `<span class="tag">Lowest ${esc(p.sub.short)}</span>` : ""}</h3>
            <div class="meta">${esc(p.u.name)} · ${esc(p.u.area)}, ${esc(p.u.city)} · ${p.cr} credits · ${p.sub.years} years</div></div>
          <div class="track" title="${lakh(eff(p))}"><div class="fill" style="width:${(eff(p) / TOP * 100).toFixed(1)}%"></div></div>
          <div>${feeHTML(p)}
            <label class="chk"><input type="checkbox" data-cmp="${p.u.id}" ${st.cmp.includes(p.u.id) ? "checked" : ""}> Compare</label></div>
        </div>`;
      }).join("");
      if (list.length > limit) html += `<button type="button" class="ghost more" id="more">Show ${Math.min(25, list.length - limit)} more of ${list.length - limit}</button>`;
    } else {
      const groups = {};
      for (const p of list) (groups[p.u.id] ||= []).push(p);
      const order = Object.values(groups).sort((a, b) => st.sort === "name" ? a[0].u.name.localeCompare(b[0].u.name) : Math.min(...a.map(p => p.fee)) - Math.min(...b.map(p => p.fee)));
      html += `<div class="unigrid">${order.map(g => {
        const u = g[0].u;
        return `<article class="card"><h3>${esc(u.name)}</h3>
          <div class="sub">${esc(u.area)}, ${esc(u.city)} · founded ${u.founded}</div>
          <ul>${g.sort((a, b) => a.fee - b.fee).map(p => `<li><span>${esc(p.sub.short)} <span class="sub">${p.cr} cr</span></span><b>${lakh(eff(p))}</b></li>`).join("")}</ul>
          <div class="links2"><a href="${esc(u.web)}" target="_blank" rel="noopener">Official website</a>
            <label class="chk"><input type="checkbox" data-cmp="${u.id}" ${st.cmp.includes(u.id) ? "checked" : ""}> Compare</label></div>
        </article>`;
      }).join("")}</div>`;
    }
    out.innerHTML = html;
  }

  function renderSubjects() {
    $("#subjectGrid").innerHTML = Object.entries(SUBJECTS).map(([k, v]) => {
      const fees = PROGS.filter(p => p.s === k).map(p => p.fee);
      const lo = Math.min(...fees), hi = Math.max(...fees), md = median(fees);
      const cheapU = PROGS.find(p => p.s === k && p.fee === lo).u.short;
      return `<button type="button" class="subj" data-subj="${k}">
        <h3>${esc(v.name)}</h3>
        <div class="sub">${fees.length} universities · ${v.years} years · from ${esc(cheapU)}</div>
        <div class="range" aria-hidden="true"><i style="left:${lo / TOP * 100}%;right:${100 - hi / TOP * 100}%"></i><u style="left:calc(${md / TOP * 100}% - 2px)"></u></div>
        <div class="rl"><span>From <b>${lakh(lo)}</b></span><span>Typical <b>${lakh(md)}</b></span><span>Up to <b>${lakh(hi)}</b></span></div>
      </button>`;
    }).join("");
  }

  function renderStats() {
    const cse = PROGS.filter(p => p.s === "CSE").map(p => p.fee);
    const bba = PROGS.filter(p => p.s === "BBA").map(p => p.fee);
    $("#stats").innerHTML = [
      [UNIVERSITIES.length, `universities in ${cities.length} cities`],
      [PROGS.length, "programmes with fees"],
      [lakh(Math.min(...cse)), "cheapest CSE degree"],
      [lakh(Math.min(...bba)), "cheapest BBA degree"]
    ].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("");
    const span = Math.max(...cse) / Math.min(...cse);
    $("#heroStat").textContent = `A CSE degree can cost ${span.toFixed(1)}× more at one university than another.`;
  }

  function renderCompare() {
    const opts = id => `<option value="">Choose university</option>` + [...UNIVERSITIES].sort((a, b) => a.name.localeCompare(b.name))
      .map(u => `<option value="${u.id}" ${u.id === id ? "selected" : ""}>${esc(u.short)} · ${esc(u.name)}</option>`).join("");
    $("#pickers").innerHTML = [0, 1, 2].map(i => `<label>University ${i + 1}<select data-pick="${i}">${opts(st.cmp[i])}</select></label>`).join("");
    const us = st.cmp.map(id => byId[id]).filter(Boolean);
    if (!us.length) { $("#compareOut").innerHTML = `<p class="empty">Pick a university to start comparing.</p>`; return; }
    const keys = Object.keys(SUBJECTS).filter(k => us.some(u => u.p.some(p => p[0] === k)));
    const cell = (u, k) => { const p = u.p.find(p => p[0] === k); return p ? p[2] * (1 - st.waiver / 100) : null; };
    const rows = keys.map(k => {
      const vals = us.map(u => cell(u, k)), have = vals.filter(v => v != null), best = have.length > 1 ? Math.min(...have) : -1;
      return `<tr><td>${esc(SUBJECTS[k].name)}</td>${vals.map(v => v == null ? `<td class="na">Not offered</td>` : `<td class="${v === best ? "best" : ""}">${lakh(v)}</td>`).join("")}</tr>`;
    }).join("");
    $("#compareOut").innerHTML = `<div class="scroll"><table>
      <thead><tr><th>Subject${st.waiver ? ` <span class="sub">(${st.waiver}% waiver)</span>` : ""}</th>${us.map(u => `<th>${esc(u.short)}</th>`).join("")}</tr></thead>
      <tbody><tr><td>Location</td>${us.map(u => `<td>${esc(u.area)}, ${esc(u.city)}</td>`).join("")}</tr>
      <tr><td>Founded</td>${us.map(u => `<td>${u.founded}</td>`).join("")}</tr>
      ${rows}
      <tr><td>Programmes listed</td>${us.map(u => `<td>${u.p.length}</td>`).join("")}</tr></tbody></table></div>
      <p class="note" style="margin-top:12px">Lowest fee in each row is shown in red.</p>`;
  }

  const render = () => { syncControls(); renderResults(); renderCompare(); save(); };

  // Events
  const set = (k, v) => { st[k] = v; limit = 25; render(); };
  $("#q").addEventListener("input", e => set("q", e.target.value));
  subjSel.addEventListener("change", e => set("subject", e.target.value));
  citySel.addEventListener("change", e => set("city", e.target.value));
  $("#max").addEventListener("input", e => set("max", +e.target.value));
  $("#sort").addEventListener("change", e => set("sort", e.target.value));
  $("#waiver").addEventListener("input", e => set("waiver", +e.target.value));
  $("#finder").addEventListener("submit", e => { e.preventDefault(); $("#search").scrollIntoView(); });
  $("#reset").addEventListener("click", () => { st = { ...DEFAULT, cmp: st.cmp, view: st.view }; limit = 25; render(); });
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

  renderStats(); renderSubjects(); render();
}
