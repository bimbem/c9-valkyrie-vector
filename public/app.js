const state = {
  bootstrap: null,
  teamId: 'nova-gc',
  mapId: 'ascent',
  side: 'ALL',
  category: 'ALL',
  opponentCredits: 5200,
  analysis: null,
  showKde: true,
  showRays: true,
  showSniper: true,
  showDenial: true,
  selectedClusterId: null,
};

const el = (id) => document.getElementById(id);

async function apiJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP_${res.status}`);
  return data;
}

function svgNode(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

async function analyzeAndRender() {
  state.analysis = await apiJson('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      teamId: state.teamId,
      mapId: state.mapId,
      side: state.side,
      category: state.category,
      opponentCredits: state.opponentCredits,
    }),
  });
  renderAll();
}

function renderMap() {
  const a = state.analysis;
  el('map-title').textContent = `${a.map.name} — ${a.teamName} (${a.teamTag})`;
  el('map-sub').textContent = a.map.subtitle;
  el('latency-pill').textContent = `${a.evalLatencyMs} ms`;

  // KDE layer
  const kdeLayer = el('layer-kde');
  kdeLayer.innerHTML = '';
  if (state.showKde) {
    const n = a.kdeGrid.length;
    const cell = 100 / n;
    for (let gy = 0; gy < n; gy += 1) {
      for (let gx = 0; gx < n; gx += 1) {
        const v = a.kdeGrid[gy][gx];
        if (v < 0.14) continue;
        kdeLayer.appendChild(
          svgNode('rect', {
            x: (gx * cell).toFixed(2),
            y: (gy * cell).toFixed(2),
            width: (cell + 0.2).toFixed(2),
            height: (cell + 0.2).toFixed(2),
            fill: v > 0.62 ? '#00f5d4' : '#38bdf8',
            'fill-opacity': (v * 0.42).toFixed(3),
          }),
        );
      }
    }
  }

  // Map geometry layer
  const geoLayer = el('layer-geo');
  geoLayer.innerHTML = '';
  for (const w of a.map.walls) {
    geoLayer.appendChild(
      svgNode('rect', {
        x: w.x, y: w.y, width: w.w, height: w.h, rx: 1,
        fill: '#1b2436', stroke: '#334155', 'stroke-width': 0.5,
      }),
    );
  }
  for (const s of a.map.sites) {
    geoLayer.appendChild(
      svgNode('rect', {
        x: s.x, y: s.y, width: s.w, height: s.h, rx: 1.5,
        fill: 'rgba(56, 189, 248, 0.08)', stroke: '#38bdf8', 'stroke-width': 0.6, 'stroke-dasharray': '2 1.2',
      }),
    );
    const txt = svgNode('text', {
      x: s.x + s.w / 2, y: s.y + s.h / 2 + 1,
      'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 3.4, 'font-weight': 800,
    });
    txt.textContent = s.label;
    geoLayer.appendChild(txt);
  }
  for (const c of a.map.callouts) {
    const txt = svgNode('text', {
      x: c.x, y: c.y, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 2.5, 'font-weight': 600,
    });
    txt.textContent = c.name;
    geoLayer.appendChild(txt);
  }

  // Utility aim rays & cluster rings
  const rayLayer = el('layer-rays');
  rayLayer.innerHTML = '';
  if (state.showRays) {
    for (const ev of a.utilityEvents) {
      rayLayer.appendChild(
        svgNode('line', {
          x1: ev.originX, y1: ev.originY, x2: ev.targetX, y2: ev.targetY,
          stroke: '#00f5d4', 'stroke-width': 0.45, 'stroke-opacity': 0.48,
          'marker-end': 'url(#arrow-mint)',
        }),
      );
      const dot = svgNode('circle', {
        cx: ev.targetX, cy: ev.targetY, r: 1.3,
        fill: '#00f5d4', 'fill-opacity': 0.85, style: 'cursor:pointer',
      });
      dot.addEventListener('click', () => {
        el('inspector-callout').innerHTML =
          `<strong>${ev.abilityName}</strong> (${ev.agent} · ${ev.side} · ${ev.tempo} @${ev.timeSec}s) — Launch (${ev.originX}, ${ev.originY}, z=${ev.originZ}m) → Target (${ev.targetX}, ${ev.targetY}, z=${ev.targetZ}m)`;
      });
      rayLayer.appendChild(dot);
    }

    for (const cl of a.clusters) {
      const active = state.selectedClusterId === cl.clusterId;
      const ring = svgNode('circle', {
        cx: cl.centroidX, cy: cl.centroidY, r: active ? 6.5 : 4.8,
        fill: 'none', stroke: active ? '#f59e0b' : '#00f5d4',
        'stroke-width': active ? 1.1 : 0.7, 'stroke-dasharray': '1.6 1.1',
        style: 'cursor:pointer',
      });
      ring.addEventListener('click', () => {
        state.selectedClusterId = cl.clusterId;
        el('inspector-callout').innerHTML =
          `<strong>${cl.clusterId} · ${cl.callsignZone} (${cl.category.toUpperCase()}):</strong> ${cl.sampleCount}x casts, ${cl.roundWinRatePct}% WR, avg height z=${cl.avgZ}m — ${cl.coachNote}`;
        renderMap();
      });
      rayLayer.appendChild(ring);
    }
  }

  // Sniper sightline rays
  const sniperLayer = el('layer-sniper');
  sniperLayer.innerHTML = '';
  if (state.showSniper) {
    for (const anc of a.sniperProfile.topAnchors) {
      const line = svgNode('line', {
        x1: anc.shooterX, y1: anc.shooterY, x2: anc.targetX, y2: anc.targetY,
        stroke: '#ff4655', 'stroke-width': 1.0, 'stroke-opacity': 0.9,
        'marker-end': 'url(#arrow-crimson)', style: 'cursor:pointer',
      });
      line.addEventListener('click', () => {
        el('inspector-callout').innerHTML =
          `<strong style="color:#ff4655">${anc.primaryWeapon} · ${anc.holdZone}:</strong> ${anc.count}x holds (${anc.sharePct}% share), ${anc.duelWinRatePct}% duel WR`;
      });
      sniperLayer.appendChild(line);
      sniperLayer.appendChild(
        svgNode('circle', { cx: anc.shooterX, cy: anc.shooterY, r: 2.1, fill: '#ff4655', stroke: '#ffffff', 'stroke-width': 0.5 }),
      );
    }
  }

  // Anti-Op Denial Overlay
  const denialLayer = el('layer-denial');
  denialLayer.innerHTML = '';
  if (state.showDenial) {
    const dp = a.sniperProfile.denialPlan;
    denialLayer.appendChild(
      svgNode('circle', {
        cx: dp.smokeX, cy: dp.smokeY, r: 4.4,
        fill: 'rgba(148, 163, 184, 0.25)', stroke: '#f8fafc', 'stroke-width': 0.6, 'stroke-dasharray': '1.2 1',
      }),
    );
    denialLayer.appendChild(
      svgNode('circle', {
        cx: dp.flashX, cy: dp.flashY, r: 2.6,
        fill: 'rgba(245, 158, 11, 0.3)', stroke: '#f59e0b', 'stroke-width': 0.7,
      }),
    );
  }
}

function renderTempo() {
  const th = state.analysis.tempoHistogram;
  el('tempo-diag').textContent = th.coachDiagnosis;
  el('tempo-bars').innerHTML = th.buckets
    .map(
      (b) => `
    <div class="t-bar-col">
      <div class="t-track"><div class="t-fill" style="height:${Math.max(8, b.pct)}%"></div></div>
      <div class="t-pct">${b.pct}%</div>
      <div class="t-lbl">${b.label} (${b.windowLabel})</div>
    </div>`,
    )
    .join('');
}

function renderInspector() {
  const sp = state.analysis.sniperProfile;
  el('awper-sub').textContent = `Primary AWPer: ${sp.primaryAwper} · ${sp.totalSniperRounds} sniper engagements analyzed`;
  el('op-threat-pill').textContent = `${sp.predictedNextRoundOpPct}% ${sp.predictedNextWeapon}`;
  el('kpi-op-buy').textContent = `${sp.operatorBuyPct}%`;
  el('kpi-duel-wr').textContent = `${sp.openingDuelWinRatePct}%`;
  el('kpi-repeek').textContent = `${sp.rePeekRatePct}%`;
  el('kpi-hold').textContent = sp.predictedHoldZone;

  el('denial-box').innerHTML = `
    <strong>Anti-Op Denial Plan:</strong> ${sp.denialPlan.summary}<br/>
    <span class="muted">Smoke: ${sp.denialPlan.smokeZone} (${sp.denialPlan.smokeX}, ${sp.denialPlan.smokeY}) · Flash/Recon: ${sp.denialPlan.flashOrReconZone} (${sp.denialPlan.flashX}, ${sp.denialPlan.flashY})</span>
  `;

  el('eco-matrix-body').innerHTML = sp.ecoMatrix
    .map(
      (r) => `
    <tr>
      <td><strong>${r.ecoTier}</strong></td>
      <td>${r.attackSniperPct}% (${r.attackRounds})</td>
      <td>${r.defenseSniperPct}% (${r.defenseRounds})</td>
      <td>${r.primaryWeapon}</td>
    </tr>`,
    )
    .join('');

  el('cluster-sub').textContent = `${state.analysis.clusters.length} spatial cluster(s) across ${state.analysis.utilityEvents.length} casts`;
  el('clusters-list').innerHTML = state.analysis.clusters
    .map(
      (c) => `
    <div class="cluster-row" data-cid="${c.clusterId}">
      <div class="cluster-top">
        <span>${c.clusterId} · ${c.callsignZone} (${c.category.toUpperCase()})</span>
        <span style="color:#00f5d4">${c.sampleCount}x · ${c.roundWinRatePct}% WR</span>
      </div>
      <div class="cluster-meta">${c.side} · ${c.dominantTempo} · Agents: ${c.agents.join(', ')} · z=${c.avgZ}m</div>
    </div>`,
    )
    .join('');

  for (const row of document.querySelectorAll('.cluster-row')) {
    row.addEventListener('click', () => {
      state.selectedClusterId = row.dataset.cid;
      const cl = state.analysis.clusters.find((x) => x.clusterId === state.selectedClusterId);
      if (cl) {
        el('inspector-callout').innerHTML =
          `<strong>${cl.clusterId} · ${cl.callsignZone}:</strong> ${cl.coachNote}`;
      }
      renderMap();
    });
  }
}

function renderAll() {
  if (!state.analysis) return;
  renderMap();
  renderTempo();
  renderInspector();
}

async function init() {
  const [health, boot] = await Promise.all([apiJson('/api/health'), apiJson('/api/bootstrap')]);
  state.bootstrap = boot;
  el('grid-pill').textContent =
    health.gridMode === 'live_key_configured' ? 'GRID Live API Ready' : 'Pro Snapshot Telemetry';

  el('sel-team').innerHTML = boot.teams
    .map((t) => `<option value="${t.id}">${t.name} (${t.tag})</option>`)
    .join('');
  el('sel-map').innerHTML = boot.maps
    .map((m) => `<option value="${m.id}">${m.name}</option>`)
    .join('');

  el('sel-team').addEventListener('change', (e) => { state.teamId = e.target.value; analyzeAndRender(); });
  el('sel-map').addEventListener('change', (e) => { state.mapId = e.target.value; analyzeAndRender(); });
  el('sel-side').addEventListener('change', (e) => { state.side = e.target.value; analyzeAndRender(); });
  el('sel-cat').addEventListener('change', (e) => { state.category = e.target.value; analyzeAndRender(); });

  el('rng-credits').addEventListener('input', (e) => {
    state.opponentCredits = Number(e.target.value);
    el('credits-val').textContent = state.opponentCredits.toLocaleString('en-US');
    analyzeAndRender();
  });

  el('chk-kde').addEventListener('change', (e) => { state.showKde = e.target.checked; renderMap(); });
  el('chk-rays').addEventListener('change', (e) => { state.showRays = e.target.checked; renderMap(); });
  el('chk-sniper').addEventListener('change', (e) => { state.showSniper = e.target.checked; renderMap(); });
  el('chk-denial').addEventListener('change', (e) => { state.showDenial = e.target.checked; renderMap(); });

  el('btn-csv').addEventListener('click', () => {
    window.location.href = `/api/export/clusters.csv?team=${encodeURIComponent(state.teamId)}&map=${encodeURIComponent(state.mapId)}&side=${encodeURIComponent(state.side)}`;
  });

  el('btn-grid-modal').addEventListener('click', () => el('modal-grid').showModal());
  el('close-grid').addEventListener('click', () => el('modal-grid').close());
  el('btn-load-sample').addEventListener('click', async () => {
    const res = await apiJson('/api/grid/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'sample' }),
    });
    el('grid-out').textContent = JSON.stringify(res, null, 2);
  });

  el('btn-brief-modal').addEventListener('click', () => {
    el('brief-out').textContent = state.analysis?.coachBriefMarkdown || '';
    el('modal-brief').showModal();
  });
  el('close-brief').addEventListener('click', () => el('modal-brief').close());
  el('btn-copy-brief').addEventListener('click', async () => {
    await navigator.clipboard.writeText(el('brief-out').textContent);
    el('btn-copy-brief').textContent = 'Copied!';
    setTimeout(() => { el('btn-copy-brief').textContent = 'Copy Markdown'; }, 1400);
  });

  analyzeAndRender();
}

init().catch(console.error);
