/* ════════════════════════════════════
   PhishGuard AI — scanner.js
   Handles scan UI, API calls, results,
   interactive SVG gauges, step progress,
   and 30-feature check breakdown.
   ════════════════════════════════════ */

const SCAN_STEPS = {
  url:   ['Parsing URL structure...','Checking domain patterns...','Analyzing SSL & redirects...','Detecting brand spoofing...','Running AI analysis...'],
  sms:   ['Extracting message text...','Detecting urgency patterns...','Scanning credential requests...','Checking embedded links...','Running AI analysis...'],
  email: ['Parsing link structure...','Analyzing redirect chain...','Checking domain spoofing...','Pattern matching...','Running AI analysis...']
};

const FEATURE_DEFS = [
  { name: 'IP Address Check', desc: 'Checks if raw IP address is used instead of domain' },
  { name: 'URL Length Validation', desc: 'Checks if URL is excessively long (phishing characteristic)' },
  { name: 'Shortening Service Detection', desc: 'Detects if URL uses a shortening redirect service' },
  { name: 'Symbol "@" Verification', desc: 'Checks if "@" is present in URL to redirect browser' },
  { name: 'Double Slash Redirection', desc: 'Finds if double slash "//" appears after position 7' },
  { name: 'Prefix/Suffix Hyphen Search', desc: 'Checks if domain uses a hyphen to spoof brand' },
  { name: 'Subdomain Count Analysis', desc: 'Validates count of subdomains inside domain' },
  { name: 'SSL State & HTTPS', desc: 'Verifies secure HTTPS protocol and trusted certificate' },
  { name: 'Domain Registration Length', desc: 'Checks registration duration (phishers use short terms)' },
  { name: 'Favicon Source Check', desc: 'Checks if favicon is loaded from an external domain' },
  { name: 'Port Configuration', desc: 'Checks for non-standard port redirection in URL' },
  { name: 'HTTPS Token Spoofing', desc: 'Checks if "https" token is misleadingly embedded in domain' },
  { name: 'Resource Request Ratio', desc: 'Checks external images/scripts request ratio' },
  { name: 'URL Anchor Relevance', desc: 'Checks percentage of links/anchors referencing external domain' },
  { name: 'Meta & Script Tag Links', desc: 'Verifies links inside script and meta tags' },
  { name: 'Server Form Handler (SFH)', desc: 'Validates if form submission actions lead to external URLs' },
  { name: 'Email Submission Check', desc: 'Detects email sending functions/parameters' },
  { name: 'Abnormal URL Check', desc: 'Detects brand name in path but not in domain name' },
  { name: 'Redirect Actions Count', desc: 'Counts active page redirection rules' },
  { name: 'Mouse-over Status Action', desc: 'Checks if mouse hover changes status bar' },
  { name: 'Right-Click Restrictions', desc: 'Checks if right-click is disabled to hide source code' },
  { name: 'Pop-up Window Detection', desc: 'Checks for automatic popups requesting credentials' },
  { name: 'IFrame Embedding Check', desc: 'Detects invisible iframes used to overlay forms' },
  { name: 'Domain Age Verification', desc: 'Validates domain age against active WHOIS threshold' },
  { name: 'DNS Record Integrity', desc: 'Checks if domain has active and valid DNS records' },
  { name: 'Web Traffic Popularity', desc: 'Compares domain traffic rank against global popular lists' },
  { name: 'PageRank Score Check', desc: 'Validates domain authority index' },
  { name: 'Google Index Status', desc: 'Checks if domain is indexed inside Google search engines' },
  { name: 'External Backlinks Count', desc: 'Counts references pointing to the target URL' },
  { name: 'Spam Statistical Reports', desc: 'Runs statistical heuristics against active scam kits' }
];

let recentScans = [];

// ── TAB SWITCHING ─────────────────────
function switchTab(type, btn) {
  document.querySelectorAll('.scan-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.scan-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('panel-' + type).classList.add('active');
  btn.classList.add('active');
}

// ── PROGRESS BAR & TIMELINE DOTS ──────
function startProgress(type) {
  const bar  = document.getElementById('prog-' + type);
  const stat = document.getElementById('stat-' + type);
  const stepsVisual = document.getElementById('steps-' + type);
  if (!bar || !stat) return { w_iv: null, s_iv: null };

  let w = 0, si = 0;
  const steps = SCAN_STEPS[type];
  stat.innerHTML = `<span class="spin">⟳</span> ${steps[0]}`;

  // Make timeline visual active
  if (stepsVisual) {
    stepsVisual.style.display = 'flex';
    for (let i = 0; i < steps.length; i++) {
      const dot = document.getElementById(`dot-${type}-${i}`);
      if (dot) {
        dot.className = i === 0 ? 'scan-step-dot active' : 'scan-step-dot';
      }
    }
    const line = document.getElementById('line-' + type);
    if (line) line.style.width = '0%';
  }

  const w_iv = setInterval(() => {
    w += Math.random() * 11;
    if (w > 88) w = 88;
    bar.style.width = w + '%';
  }, 220);

  const s_iv = setInterval(() => {
    si = (si + 1) % steps.length;
    stat.innerHTML = `<span class="spin">⟳</span> ${steps[si]}`;

    // Update dots
    for (let i = 0; i < steps.length; i++) {
      const dot = document.getElementById(`dot-${type}-${i}`);
      if (dot) {
        if (i < si) {
          dot.className = 'scan-step-dot done';
        } else if (i === si) {
          dot.className = 'scan-step-dot active';
        } else {
          dot.className = 'scan-step-dot';
        }
      }
    }
    const line = document.getElementById('line-' + type);
    if (line) {
      line.style.width = ((si / (steps.length - 1)) * 100) + '%';
    }
  }, 650);

  return { w_iv, s_iv, bar, stat };
}

function endProgress(prog, type) {
  if (!prog || !prog.bar) return;
  clearInterval(prog.w_iv);
  clearInterval(prog.s_iv);

  // Mark all timeline steps completed
  const steps = SCAN_STEPS[type];
  for (let i = 0; i < steps.length; i++) {
    const dot = document.getElementById(`dot-${type}-${i}`);
    if (dot) dot.className = 'scan-step-dot done';
  }
  const line = document.getElementById('line-' + type);
  if (line) line.style.width = '100%';

  prog.bar.style.width = '100%';
  prog.stat.innerHTML = '';
  setTimeout(() => {
    prog.bar.style.transition = 'none';
    prog.bar.style.width = '0%';
    setTimeout(() => { prog.bar.style.transition = 'width .3s ease'; }, 80);
    // Auto-hide the steps visual after a short duration
    const stepsVisual = document.getElementById('steps-' + type);
    if (stepsVisual) {
      setTimeout(() => {
        stepsVisual.style.display = 'none';
      }, 1500);
    }
  }, 900);
}

// ── MAIN SCAN FUNCTION ────────────────
async function runScan(type) {
  const inp    = document.getElementById('inp-' + type);
  const btnId  = 'btn-' + type;
  const btn    = document.getElementById(btnId);
  const resBox = document.getElementById('res-' + type);

  const val = inp.value.trim();
  if (!val) {
    inp.style.borderColor = 'var(--red)';
    inp.style.boxShadow = '0 0 0 3px rgba(255,45,85,.25)';
    inp.focus();
    setTimeout(() => { inp.style.borderColor = ''; inp.style.boxShadow = ''; }, 1800);
    return;
  }

  if (btn) btn.disabled = true;
  resBox.classList.add('hidden');
  resBox.innerHTML = '';

  const prog = startProgress(type);

  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: val, type })
    });

    if (!response.ok) throw new Error('Server error ' + response.status);
    const data = await response.json();
    endProgress(prog, type);
    renderResult(resBox, val, data);
    addRecent(val, data);

  } catch (err) {
    endProgress(prog, type);
    resBox.innerHTML = `
      <div style="background:var(--red-d);border:1px solid rgba(255,45,85,.3);border-radius:var(--r);padding:16px 18px;color:var(--red);font-size:13px">
        <strong>⚠ Error:</strong> ${err.message || 'Could not reach server. Make sure Flask is running.'}
      </div>`;
    resBox.classList.remove('hidden');
  }

  if (btn) btn.disabled = false;
}

// ── RENDER RESULT ─────────────────────
function renderResult(box, input, r) {
  const v = r.verdict || '';
  const isSafe    = v.includes('SAFE') && !v.includes('PHISHING') && !v.includes('SMISHING');
  const isWarn    = v.includes('SUSPICIOUS');
  const lvl       = isSafe ? 'safe' : isWarn ? 'warning' : 'danger';
  const icon      = isSafe ? '✅' : isWarn ? '⚠️' : '🚨';
  const displayIn = input.length > 72 ? input.slice(0, 72) + '…' : input;

  const sigHtml  = (r.signals || []).map(s => `<span class="tag tag-danger">${esc(s)}</span>`).join('');
  const safeHtml = (r.safeSignals || []).map(s => `<span class="tag tag-safe">${esc(s)}</span>`).join('');

  // Determine threat severity color
  const gaugeColor = isSafe ? 'var(--green)' : isWarn ? 'var(--amber)' : 'var(--red)';

  // ML badge
  let mlHtml = '';
  if (r.mlVerdict) {
    const mlColor = r.mlVerdict === 'SAFE' ? 'var(--green)' : 'var(--red)';
    mlHtml = `<div style="margin-top:10px;padding:8px 12px;background:rgba(0,0,0,.2);border-radius:6px;font-family:var(--mono);font-size:10px;color:var(--text-secondary)">
      🤖 ML Model Classifier: <strong style="color:${mlColor}">${r.mlVerdict}</strong>
      ${r.mlConfidence ? `(${r.mlConfidence}% confidence)` : ''}
      &nbsp;·&nbsp; Scanned at ${r.scannedAt || ''}
    </div>`;
  }

  // 30-feature check list if present
  let featuresHtml = '';
  if (r.featuresList && Array.isArray(r.featuresList) && r.featuresList.length === 30) {
    featuresHtml = `
      <div class="feature-breakdown-section" style="margin-top: 32px; border-top: 1px solid var(--surface-4); padding-top: 24px;">
        <h3 class="mono" style="font-size: 14px; color: var(--cyan); margin-bottom: 16px; text-transform: uppercase; letter-spacing: 1.5px;">
          🤖 Heuristic Feature Breakdown (30 Point Integrity Check)
        </h3>
        <div class="feature-grid-scam">
          ${r.featuresList.map((val, idx) => {
            const def = FEATURE_DEFS[idx] || { name: `Feature ${idx + 1}`, desc: 'Integrity scan point' };
            const isFeatSafe = val === 1;
            const isFeatSusp = val === 0;
            const statusClass = isFeatSafe ? 'safe' : 'flagged';
            const statusIcon = isFeatSafe ? '✓' : isFeatSusp ? '⚠' : '✗';
            const statusText = isFeatSafe ? 'LEGITIMATE' : isFeatSusp ? 'SUSPICIOUS' : 'FLAGGED / RISK';
            const fColor = isFeatSafe ? 'var(--green)' : isFeatSusp ? 'var(--amber)' : 'var(--red)';
            
            return `
              <div class="feature-item-scam">
                <div class="feature-icon-scam ${statusClass}" style="border-color:${fColor}; color:${fColor}">
                  ${statusIcon}
                </div>
                <div class="feature-details-scam">
                  <h4>${esc(def.name)}</h4>
                  <p style="color: ${fColor}; font-size: 8px; font-weight: 700; margin-bottom: 2px; letter-spacing: 0.5px;">STATUS: ${statusText}</p>
                  <p>${esc(def.desc)}</p>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  box.innerHTML = `
    <div>
      <div class="verdict-banner ${lvl}">
        <div style="display:flex;align-items:center;gap:14px">
          <span class="verdict-icon">${icon}</span>
          <div>
            <div class="verdict-text">${esc(v)}</div>
            <div class="verdict-sub">${esc(displayIn)}</div>
          </div>
        </div>
        <span class="badge ${lvl==='safe'?'badge-green':lvl==='warning'?'badge-amber':'badge-red'}">${esc(r.threatType || 'Unknown')}</span>
      </div>

      <div class="result-details-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; margin-top:20px; align-items: center;">
        <!-- Radial Threat Gauge -->
        <div class="radial-gauge-container">
          <svg class="radial-gauge-svg" viewBox="0 0 200 200">
            <circle class="radial-gauge-track" cx="100" cy="100" r="90"></circle>
            <circle class="radial-gauge-fill" id="gauge-fill-${r.scanType}" cx="100" cy="100" r="90" style="stroke: var(--surface-4)"></circle>
          </svg>
          <div class="radial-gauge-text">
            <div class="radial-gauge-val" id="gauge-val-${r.scanType}">0%</div>
            <div class="radial-gauge-lbl">Threat Level</div>
          </div>
        </div>

        <!-- Metrics & AI explanations -->
        <div>
          <div class="verdict-metrics" style="margin-bottom: 16px;">
            <div class="v-met"><div class="v-met-val">${r.riskScore ?? 0}%</div><div class="v-met-lbl">Risk Score</div></div>
            <div class="v-met"><div class="v-met-val">${r.confidence ?? 0}%</div><div class="v-met-lbl">AI Confidence</div></div>
            <div class="v-met"><div class="v-met-val">${r.signalCount ?? (r.signals || []).length}</div><div class="v-met-lbl">Signals Found</div></div>
          </div>

          <div class="analysis-box">
            <div class="analysis-header" style="text-transform: uppercase; letter-spacing: 1px;">✦ AI Scan Report — Llama 3.1</div>
            <div class="analysis-body">
              <p>${esc(r.explanation || '')}</p>
              ${r.recommendation ? `<div class="analysis-rec"><strong>Recommended Action:</strong> ${esc(r.recommendation)}</div>` : ''}
              <div class="signal-tags">
                ${sigHtml}${safeHtml}
                ${!sigHtml && !safeHtml ? '<span class="tag tag-safe">No threats detected</span>' : ''}
              </div>
              ${mlHtml}
            </div>
          </div>
        </div>
      </div>

      ${featuresHtml}
    </div>`;
  box.classList.remove('hidden');

  // Trigger SVG gauge and text animations
  setTimeout(() => {
    animateGauge(r.scanType, r.riskScore ?? 0, gaugeColor);
  }, 100);
}

// ── GAUGE ANIMATION ENGINE ────────────
function animateGauge(type, riskScore, color) {
  const fill = document.getElementById(`gauge-fill-${type}`);
  const valEl = document.getElementById(`gauge-val-${type}`);
  if (!fill || !valEl) return;

  const totalLength = 565.48; // 2 * PI * r (r=90)
  const offset = totalLength - (riskScore / 100) * totalLength;

  fill.style.stroke = color;
  // Trigger layout reflow to register style changes
  fill.getBoundingClientRect();
  fill.style.strokeDashoffset = offset;

  // Numerical count up animation
  let currentVal = 0;
  const duration = 1500;
  const startTime = performance.now();

  function updateCount(timestamp) {
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Easing out exponential formula
    const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
    currentVal = Math.round(easeProgress * riskScore);
    valEl.textContent = currentVal + '%';

    if (progress < 1) {
      requestAnimationFrame(updateCount);
    }
  }
  requestAnimationFrame(updateCount);
}

// ── RECENT SCANS ──────────────────────
function addRecent(input, r) {
  const v     = r.verdict || '';
  const isSafe = v.includes('SAFE') && !v.includes('PHISHING') && !v.includes('SMISHING');
  const isWarn = v.includes('SUSPICIOUS');
  const tagCls = isSafe ? 'tag-safe' : isWarn ? 'tag-warn' : 'tag-danger';
  const disp   = input.length > 28 ? input.slice(0, 28) + '…' : input;

  recentScans.unshift({ disp, tagCls, score: r.riskScore ?? 0 });
  if (recentScans.length > 5) recentScans.pop();

  const el = document.getElementById('recent-list');
  if (!el) return;
  el.innerHTML = recentScans.map(s => `
    <div class="recent-item">
      <span class="recent-text">${esc(s.disp)}</span>
      <span class="tag ${s.tagCls}">${s.score}%</span>
    </div>`).join('');
}

// ── MODEL STATUS CHECK ────────────────
async function checkModelStatus() {
  const dot  = document.getElementById('ms-dot');
  const text = document.getElementById('ms-text');
  if (!dot || !text) return;

  try {
    const r = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'https://google.com', type: 'url' })
    });
    const d = await r.json();
    if (d.mlVerdict) {
      dot.className  = 'ms-dot ok';
      text.textContent = '✓ ML Model loaded · Llama 3.1 AI ready';
      text.style.color = 'var(--green)';
    } else {
      dot.className  = 'ms-dot warn';
      text.textContent = '⚠ ML Model offline · Llama 3.1 AI only';
      text.style.color = 'var(--amber)';
    }
  } catch {
    dot.className  = 'ms-dot off';
    text.textContent = '✗ Cannot reach Flask server';
    text.style.color = 'var(--red)';
  }
}

// ── UTILS ─────────────────────────────
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── INIT ──────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  checkModelStatus();
});
