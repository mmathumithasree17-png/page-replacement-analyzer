/* ══════════════════════════════════════
   PAGE REPLACEMENT ALGORITHM ANALYZER
   Standalone JS (no backend required)
   ══════════════════════════════════════ */

const BACKEND_URL = "http://localhost:5000";
let currentData = null;

/* ─── ALGORITHMS (client-side fallback) ─── */

function fifoAlgo(pages, nFrames) {
  const frames = [], queue = [], steps = [];
  let faults = 0, hits = 0;
  for (const page of pages) {
    const hit = frames.includes(page);
    if (!hit) {
      faults++;
      if (frames.length < nFrames) { frames.push(page); queue.push(page); }
      else {
        const old = queue.shift();
        frames[frames.indexOf(old)] = page;
        queue.push(page);
      }
    } else hits++;
    steps.push({ page, frames: [...frames], hit, fault: !hit });
  }
  const total = faults + hits;
  return { algorithm: "FIFO", steps, page_faults: faults, page_hits: hits,
    hit_ratio: total ? +(hits/total).toFixed(4) : 0,
    fault_ratio: total ? +(faults/total).toFixed(4) : 0 };
}

function lruAlgo(pages, nFrames) {
  const frames = [], recent = [], steps = [];
  let faults = 0, hits = 0;
  for (const page of pages) {
    const hit = frames.includes(page);
    if (!hit) {
      faults++;
      if (frames.length < nFrames) frames.push(page);
      else {
        const lruPage = recent[0];
        frames[frames.indexOf(lruPage)] = page;
        recent.splice(0, 1);
      }
    } else {
      hits++;
      recent.splice(recent.indexOf(page), 1);
    }
    recent.push(page);
    steps.push({ page, frames: [...frames], hit, fault: !hit });
  }
  const total = faults + hits;
  return { algorithm: "LRU", steps, page_faults: faults, page_hits: hits,
    hit_ratio: total ? +(hits/total).toFixed(4) : 0,
    fault_ratio: total ? +(faults/total).toFixed(4) : 0 };
}

function optimalAlgo(pages, nFrames) {
  const frames = [], steps = [];
  let faults = 0, hits = 0;
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const hit = frames.includes(page);
    if (!hit) {
      faults++;
      if (frames.length < nFrames) frames.push(page);
      else {
        const future = pages.slice(i + 1);
        let farthest = -1, replace = frames[0];
        for (const f of frames) {
          const idx = future.indexOf(f);
          if (idx === -1) { replace = f; break; }
          if (idx > farthest) { farthest = idx; replace = f; }
        }
        frames[frames.indexOf(replace)] = page;
      }
    } else hits++;
    steps.push({ page, frames: [...frames], hit, fault: !hit });
  }
  const total = faults + hits;
  return { algorithm: "Optimal", steps, page_faults: faults, page_hits: hits,
    hit_ratio: total ? +(hits/total).toFixed(4) : 0,
    fault_ratio: total ? +(faults/total).toFixed(4) : 0 };
}

function runLocal(pages, nFrames) {
  const fifo = fifoAlgo(pages, nFrames);
  const lru  = lruAlgo(pages, nFrames);
  const opt  = optimalAlgo(pages, nFrames);
  const minF = Math.min(fifo.page_faults, lru.page_faults, opt.page_faults);
  const best = [];
  if (fifo.page_faults === minF) best.push("fifo");
  if (lru.page_faults  === minF) best.push("lru");
  if (opt.page_faults  === minF) best.push("optimal");
  return { fifo, lru, optimal: opt, best };
}

/* ─── RANDOM GENERATOR ─── */
function generateRandom() {
  const len = parseInt(document.getElementById("refLength").value) || 12;
  const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 8));
  document.getElementById("refString").value = arr.join(" ");
}

/* ─── VALIDATION ─── */
function showError(msg) {
  const el = document.getElementById("errorMsg");
  el.textContent = msg;
  el.classList.remove("hidden");
}
function hideError() {
  document.getElementById("errorMsg").classList.add("hidden");
}

/* ─── RUN SIMULATION ─── */
async function runSimulation() {
  hideError();
  const nFrames = parseInt(document.getElementById("numFrames").value);
  const rawRef  = document.getElementById("refString").value.trim();
  const pages   = rawRef.split(/\s+/).map(Number).filter(n => !isNaN(n) && n >= 0);

  if (!nFrames || nFrames < 1) { showError("ERROR: Number of frames must be ≥ 1"); return; }
  if (pages.length < 1) { showError("ERROR: Reference string is empty or invalid"); return; }
  if (pages.length > 50) { showError("ERROR: Reference string too long (max 50)"); return; }

  const runBtn = document.querySelector(".btn-run");
  runBtn.textContent = "⟳ PROCESSING...";
  runBtn.classList.add("loading");

  // Try backend first, fall back to client-side
  let data;
  try {
    const resp = await fetch(`${BACKEND_URL}/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pages, num_frames: nFrames }),
      signal: AbortSignal.timeout(3000)
    });
    if (resp.ok) data = await resp.json();
    else throw new Error("Backend error");
  } catch {
    data = runLocal(pages, nFrames);
  }

  currentData = data;
  runBtn.textContent = "▶ RUN SIMULATION";
  runBtn.classList.remove("loading");

  renderResults(data, nFrames);
}

/* ─── RENDER ─── */
function renderResults(data, nFrames) {
  document.getElementById("results").classList.remove("hidden");
  renderSummary(data);
  renderChart(data);
  renderSteps("fifo", data, nFrames);
  // Reset tab to FIFO
  document.querySelectorAll(".tab-btn").forEach((b, i) => {
    b.classList.toggle("active", i === 0);
  });
}

/* Summary */
function renderSummary(data) {
  const algos = [
    { key: "fifo",    label: "FIFO" },
    { key: "lru",     label: "LRU" },
    { key: "optimal", label: "OPTIMAL" }
  ];

  // Rank by page_faults ascending
  const sorted = [...algos].sort((a, b) =>
    data[a.key].page_faults - data[b.key].page_faults
  );

  const tbody = document.getElementById("summaryBody");
  tbody.innerHTML = "";

  algos.forEach(a => {
    const d = data[a.key];
    const rank = sorted.findIndex(s => s.key === a.key) + 1;
    const isBest = data.best.includes(a.key);
    const tr = document.createElement("tr");
    if (isBest) tr.className = "best-row";
    tr.innerHTML = `
      <td><span class="algo-name">${a.label}</span>${isBest ? ' <span class="rank-badge rank-1">★ BEST</span>' : ''}</td>
      <td><span class="fault-num">${d.page_faults}</span></td>
      <td><span class="hit-num">${d.page_hits}</span></td>
      <td><span class="ratio-val">${(d.hit_ratio * 100).toFixed(1)}%</span></td>
      <td><span class="ratio-val">${(d.fault_ratio * 100).toFixed(1)}%</span></td>
      <td><span class="rank-badge rank-${rank}">#${rank}</span></td>
    `;
    tbody.appendChild(tr);
  });

  // Best badge
  const bestNames = data.best.map(k => k.toUpperCase()).join(" & ");
  document.getElementById("bestAlgo").innerHTML =
    `🏆 BEST ALGORITHM FOR THIS INPUT: <strong>${bestNames}</strong>`;
}

/* Chart */
function renderChart(data) {
  const algos = [
    { key: "fifo",    label: "FIFO" },
    { key: "lru",     label: "LRU" },
    { key: "optimal", label: "OPTIMAL" }
  ];
  const maxFaults = Math.max(...algos.map(a => data[a.key].page_faults));
  const maxHits   = Math.max(...algos.map(a => data[a.key].page_hits));
  const maxVal    = Math.max(maxFaults, maxHits, 1);
  const BAR_H     = 130;

  const container = document.getElementById("chartContainer");
  container.innerHTML = `
    <div style="width:100%">
      <div class="chart-legend">
        <div class="legend-item"><div class="legend-dot dot-fault"></div> Page Faults</div>
        <div class="legend-item"><div class="legend-dot dot-hit"></div> Page Hits</div>
      </div>
      <div class="chart-container" id="chartBars"></div>
    </div>
  `;

  const bars = document.getElementById("chartBars");
  algos.forEach((a, i) => {
    const d = data[a.key];
    const fH = Math.max(8, (d.page_faults / maxVal) * BAR_H);
    const hH = Math.max(8, (d.page_hits / maxVal) * BAR_H);
    const div = document.createElement("div");
    div.className = "chart-group";
    div.innerHTML = `
      <div class="chart-bars">
        <div>
          <div class="chart-bar bar-fault" style="height:${fH}px">
            <span>${d.page_faults}</span>
          </div>
          <div class="chart-bar-label">FAULTS</div>
        </div>
        <div>
          <div class="chart-bar bar-hit" style="height:${hH}px">
            <span>${d.page_hits}</span>
          </div>
          <div class="chart-bar-label">HITS</div>
        </div>
      </div>
      <div class="chart-group-label">${a.label}</div>
    `;
    bars.appendChild(div);
    if (i < algos.length - 1) {
      const div2 = document.createElement("div");
      div2.className = "chart-divider";
      bars.appendChild(div2);
    }
  });
}

/* Steps */
function renderSteps(algo, data, nFrames) {
  if (!nFrames) nFrames = parseInt(document.getElementById("numFrames").value);
  const d = data[algo];
  const content = document.getElementById("stepsContent");

  // Build header cells for frames
  let frameHeaders = "";
  for (let i = 0; i < nFrames; i++) {
    frameHeaders += `<th>FRAME ${i + 1}</th>`;
  }

  let rows = "";
  d.steps.forEach((step, idx) => {
    const rowClass = step.hit ? "row-hit" : "row-fault";
    // Build frame cells — pad with empty if not yet filled
    let frameCells = "";
    for (let i = 0; i < nFrames; i++) {
      if (i < step.frames.length) {
        const isNew = step.fault && step.frames[i] === step.page;
        frameCells += `<td><span class="frame-cell${isNew ? " new-page" : ""}">${step.frames[i]}</span></td>`;
      } else {
        frameCells += `<td><span class="frame-cell empty">—</span></td>`;
      }
    }
    const badge = step.hit
      ? `<span class="badge-hit">HIT</span>`
      : `<span class="badge-fault">FAULT</span>`;
    rows += `
      <tr class="${rowClass}">
        <td class="step-num">${idx + 1}</td>
        <td class="step-page">${step.page}</td>
        ${frameCells}
        <td>${badge}</td>
      </tr>`;
  });

  content.innerHTML = `
    <div class="steps-scroll">
      <table class="steps-table">
        <thead>
          <tr>
            <th>#</th>
            <th>PAGE</th>
            ${frameHeaders}
            <th>STATUS</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="steps-stats">
      <div class="stat-chip"><span>TOTAL FAULTS</span><b>${d.page_faults}</b></div>
      <div class="stat-chip"><span>TOTAL HITS</span><b>${d.page_hits}</b></div>
      <div class="stat-chip"><span>HIT RATIO</span><b>${(d.hit_ratio*100).toFixed(1)}%</b></div>
      <div class="stat-chip"><span>FAULT RATIO</span><b>${(d.fault_ratio*100).toFixed(1)}%</b></div>
    </div>
  `;
}

/* Tab switching */
function switchTab(algo, btn) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  if (currentData) renderSteps(algo, currentData);
}

/* Reset */
function resetAll() {
  document.getElementById("numFrames").value   = "3";
  document.getElementById("refLength").value   = "12";
  document.getElementById("refString").value   = "7 0 1 2 0 3 0 4 2 3 0 3";
  document.getElementById("results").classList.add("hidden");
  hideError();
  currentData = null;
}
