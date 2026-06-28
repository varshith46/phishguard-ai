/* ════════════════════════════════════
   PhishGuard AI — quiz.js
   10-question phishing awareness quiz
   With gamified elements, streaks,
   flashing classes, and ranks.
   ════════════════════════════════════ */

const QUESTIONS = [
  {
    q: "You receive this SMS. Is it legitimate or a smishing attempt?",
    excerpt: '"HDFC Bank: Your account will be blocked in 24hrs. Verify now: http://hdfc-secure.xyz/verify"',
    opts: ["Legitimate — HDFC banks do send these", "Smishing — multiple red flags present", "Cannot determine without more info", "Legitimate — it links to a website"],
    ans: 1,
    fb: "This is a classic smishing attack. Red flags: (1) Urgency — '24hrs', (2) Suspicious domain 'hdfc-secure.xyz' instead of hdfcbank.com, (3) Banks never block accounts via SMS links, (4) HTTP not HTTPS."
  },
  {
    q: "Which of these URLs is MOST likely to be phishing?",
    excerpt: null,
    opts: [
      "https://www.paypal.com/myaccount/transfer",
      "http://paypal-secure-login.com/verify",
      "https://paypal.com.verify.account.security-check.net",
      "Both B and C are phishing"
    ],
    ans: 3,
    fb: "Both B and C are phishing! B uses HTTP and a fake domain. C uses a subdomain trick — 'paypal.com' looks real but it's a subdomain of 'security-check.net', which is the actual domain."
  },
  {
    q: "Your colleague's email asks you to urgently review an invoice attached as 'Invoice_2024.exe'. What do you do?",
    excerpt: '"Hi, please review this urgent invoice ASAP. — Michael"',
    opts: ["Open it immediately — Michael sent it", "Call Michael to verify he sent this file", "Forward it to your IT department only", "Reply to Michael asking what it's about"],
    ans: 1,
    fb: "Always call (don't reply by email) to verify before opening. No legitimate invoice is an .exe file — it's an executable file. This is likely malware delivery via phishing, possibly with Michael's email account already compromised."
  },
  {
    q: "You get an email from 'support@paypa1.com' saying your account is suspended. What do you do?",
    excerpt: null,
    opts: ["Click the link to verify your account", "Reply asking for more details", "Navigate directly to paypal.com by typing it in your browser", "Forward to your IT department only"],
    ans: 2,
    fb: "Always navigate directly by typing the real URL. 'paypa1.com' uses the number '1' instead of the letter 'l' — this is typosquatting. Never click links in suspicious emails."
  },
  {
    q: "An SMS says: 'Congratulations! You've won an iPhone 15 Pro. Claim before midnight: bit.ly/claim-prize'. Is this safe?",
    excerpt: '"Congratulations! You\'ve won an iPhone 15 Pro in our lucky draw! Claim your prize before midnight: bit.ly/claim-prize-2024"',
    opts: ["Safe — companies do run lucky draws", "Suspicious but might be real if you entered a contest", "Smishing — prize lure + urgency + shortened URL are classic red flags", "Safe only if the link uses HTTPS"],
    ans: 2,
    fb: "This is classic smishing. Red flags: (1) Unsolicited prize notification, (2) Urgency ('before midnight'), (3) Shortened URL hiding the real destination, (4) Legitimate prize notifications never use bit.ly."
  },
  {
    q: "Which is the BEST protection against phishing credential theft?",
    excerpt: null,
    opts: ["Using a unique strong password", "Enabling Two-Factor Authentication (2FA)", "Using a VPN at all times", "Keeping antivirus software updated"],
    ans: 1,
    fb: "2FA is the most effective protection — even if your password is stolen via phishing, attackers cannot log in without the second factor. Password managers (which auto-fill only on correct domains) are also highly effective."
  },
  {
    q: "Your bank's 'fraud department' calls saying your account was compromised and asks for your OTP to 'secure it'. What do you do?",
    excerpt: null,
    opts: ["Give the OTP — they need it to protect your account", "Hang up and call the number printed on your bank card", "Give only the first 2 digits to verify their identity", "Ask them to send a written request to your email"],
    ans: 1,
    fb: "This is vishing (voice phishing). Banks NEVER ask for OTPs over the phone — ever. Hang up immediately and call the official number on the back of your card or the bank's official website."
  },
  {
    q: "An IT Support email says to update your VPN credentials before they expire. The sender is it-support@company-helpdesk.net. Is this suspicious?",
    excerpt: '"Your VPN credentials expire tomorrow. Update now to maintain access. [Update Credentials]"',
    opts: ["Looks legitimate — IT sends these reminders", "Very suspicious — verify the sender domain and call IT directly", "Safe because the link will use HTTPS", "Only suspicious if you don't use a VPN"],
    ans: 1,
    fb: "Very suspicious! The sender domain 'company-helpdesk.net' is not your company's actual domain. IT departments use official company domains. Always call IT directly before clicking any credential update links."
  },
  {
    q: "What does 'https://' at the start of a URL actually guarantee?",
    excerpt: null,
    opts: ["The website is legitimate and safe to use", "The website belongs to the stated organization", "The connection between you and the server is encrypted", "The website has been verified by Google or a trusted authority"],
    ans: 2,
    fb: "HTTPS only means your connection is encrypted — it does NOT mean the site is legitimate. Phishers regularly obtain free SSL certificates for fake sites. A phishing site can absolutely have HTTPS."
  },
  {
    q: "Which is the MOST reliable method to identify a phishing email?",
    excerpt: null,
    opts: ["Check if the email uses your correct name", "Hover over all links to see their actual destination URL", "Check if the email has proper logos and formatting", "See if the email landed in your inbox (not spam folder)"],
    ans: 1,
    fb: "Hovering over links reveals the actual destination URL — this is the most reliable check. Phishers can use your real name (from data breaches), create perfect-looking emails, and even bypass spam filters."
  }
];

let qIdx = 0, score = 0, answered = false;
let streak = 0, maxStreak = 0;

function initQuiz() {
  qIdx = 0;
  score = 0;
  streak = 0;
  maxStreak = 0;
  const card = document.getElementById('quiz-card');
  if (card) {
    card.classList.remove('correct-flash', 'wrong-flash');
  }
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  const q = QUESTIONS[qIdx];
  const pct = Math.round((qIdx / QUESTIONS.length) * 100);

  // Remove any flash classes from previous answer
  const card = document.getElementById('quiz-card');
  if (card) {
    card.className = 'quiz-card-gamified';
  }

  let streakHtml = '';
  if (streak > 0) {
    streakHtml = `<div class="streak-counter-gamified">🔥 Streak: ${streak}</div>`;
  }

  document.getElementById('quiz-body').innerHTML = `
    <div style="display:flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
      ${streakHtml}
      <div style="flex-grow:1; text-align:right;">
        <span class="quiz-step-lbl" style="font-family:var(--font-mono); font-size:10px; color:var(--text-tertiary); text-transform:uppercase;">Scenario ${qIdx + 1} of ${QUESTIONS.length}</span>
      </div>
    </div>
    <div class="quiz-ph" style="margin-bottom: 12px;">
      <span class="quiz-score" style="font-family:var(--font-mono); font-size:11px; color:var(--cyan)">Score: ${score} / ${qIdx}</span>
    </div>
    <div class="progress-track" style="margin-bottom:24px; height: 4px; background: var(--surface-4);">
      <div class="progress-fill" style="width:${pct}%; background: linear-gradient(90deg, var(--cyan), var(--violet)); transition: width 0.3s ease;"></div>
    </div>
    <div class="quiz-q" style="font-size: 16px; font-weight:700; color:#fff; margin-bottom: 16px; line-height: 1.4;">${esc(q.q)}</div>
    ${q.excerpt ? `<div class="quiz-excerpt" style="background:rgba(0,0,0,0.25); border-left: 3px solid var(--cyan); padding: 12px 16px; border-radius: 4px; margin-bottom: 20px; font-style: italic; color: var(--text-secondary); font-size: 13px;">${esc(q.excerpt)}</div>` : ''}
    <div class="quiz-opts" style="display:grid; grid-template-columns:1fr; gap:10px; margin-bottom: 20px;">
      ${q.opts.map((o, i) => `<button class="quiz-opt" style="text-align:left; padding: 14px 18px; border: 1px solid var(--border); border-radius: var(--r); background: var(--surface-1); color:#fff; cursor:pointer; font-size: 13px; transition: all 0.2s;" onclick="answerQ(${i})">${esc(o)}</button>`).join('')}
    </div>
    <div class="quiz-fb" id="quiz-fb" style="display:none; padding:14px 18px; border-radius: var(--r); margin-top: 16px; font-size: 13px; line-height: 1.4;"></div>
    <div id="quiz-next" style="display:none;margin-top:18px">
      <button class="btn btn-primary" style="width: 100%; justify-content: center; height: 44px;" onclick="nextQ()">
        ${qIdx < QUESTIONS.length - 1 ? 'Next Question →' : 'See My Cyber Rating'}
      </button>
    </div>`;
}

function answerQ(i) {
  if (answered) return;
  answered = true;

  const q    = QUESTIONS[qIdx];
  const opts = document.querySelectorAll('.quiz-opt');

  opts.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.ans) {
      btn.style.borderColor = 'var(--green)';
      btn.style.background = 'var(--green-dim)';
      btn.style.color = 'var(--green)';
      btn.style.boxShadow = '0 0 10px rgba(57, 255, 20, 0.2)';
    } else if (idx === i && i !== q.ans) {
      btn.style.borderColor = 'var(--red)';
      btn.style.background = 'var(--red-dim)';
      btn.style.color = 'var(--red)';
      btn.style.boxShadow = '0 0 10px rgba(255, 0, 85, 0.2)';
    }
  });

  const correct = i === q.ans;
  if (correct) {
    score++;
    streak++;
    if (streak > maxStreak) maxStreak = streak;
  } else {
    streak = 0;
  }

  // Flash card color animation
  const card = document.getElementById('quiz-card');
  if (card) {
    card.classList.remove('correct-flash', 'wrong-flash');
    card.getBoundingClientRect(); // force reflow
    card.classList.add(correct ? 'correct-flash' : 'wrong-flash');
  }

  const fb = document.getElementById('quiz-fb');
  fb.style.display = 'block';
  if (correct) {
    fb.style.background = 'var(--green-dim)';
    fb.style.border = '1px solid rgba(57, 255, 20, 0.3)';
    fb.style.color = 'var(--green)';
    fb.innerHTML = `<strong>✅ Correct Streak!</strong> ${esc(q.fb)}`;
  } else {
    fb.style.background = 'var(--red-dim)';
    fb.style.border = '1px solid rgba(255, 0, 85, 0.3)';
    fb.style.color = 'var(--red)';
    fb.innerHTML = `<strong>❌ Threat Alert (Incorrect).</strong> ${esc(q.fb)}`;
  }

  document.getElementById('quiz-next').style.display = 'block';
}

function nextQ() {
  qIdx++;
  if (qIdx >= QUESTIONS.length) showResult();
  else renderQuestion();
}

function showResult() {
  const pct  = Math.round((score / QUESTIONS.length) * 100);
  
  // Custom Cyberpunk Security Ratings
  let rank = '';
  let badge = '';
  let msg = '';
  
  if (score === 10) {
    rank = '👑 CYBER SHIELD COMMANDER';
    badge = '👑';
    msg = 'Perfection. Your threat spotting skills are unmatched. You are a human firewall, invulnerable to phishing and smishing tricks!';
  } else if (score >= 8) {
    rank = '🛡️ ELITE SEC-OPS ANALYST';
    badge = '🛡️';
    msg = 'Outstanding! You identified nearly every threat vector. You display elite defensive cybersecurity instincts.';
  } else if (score >= 6) {
    rank = '🔍 CYBERNETIC INVESTIGATOR';
    badge = '🔍';
    msg = 'Good job. You are aware of common phishing patterns. Use our Threat Library and Scan tools to check suspicious items.';
  } else if (score >= 4) {
    rank = '🟢 JUNIOR ANALYST IN TRAINING';
    badge = '🟢';
    msg = 'Moderate awareness. Some sophisticated social engineering traps caught you off guard. Review the Prevention Guide.';
  } else {
    rank = '⚠️ VULNERABLE TARGET';
    badge = '⚠️';
    msg = 'Warning: High susceptibility to digital scams. Phishers could easily compromise your credentials. Study the Prevention Guide immediately.';
  }

  document.getElementById('quiz-body').innerHTML = `
    <div class="quiz-result" style="text-align: center; padding: 10px 0;">
      <span class="badge badge-cyan" style="margin-bottom:12px; font-family:var(--font-mono); text-transform:uppercase; letter-spacing:1px;">Quiz Complete</span>
      <div class="rank-badge-gamified" style="font-size: 72px; margin: 16px 0;">${badge}</div>
      <h2 style="font-size: 18px; font-weight:800; color:var(--cyan); margin-bottom: 8px; font-family:var(--font-mono);">${rank}</h2>
      <div class="result-score" style="font-size: 56px; font-weight:900; color:#fff; margin-bottom:16px; font-family:var(--font-display);">${pct}%</div>
      <p style="color:var(--text-secondary); margin-bottom: 24px; max-width: 460px; margin-left:auto; margin-right:auto; line-height: 1.5; font-size:13px;">
        ${esc(msg)}
        <br><br>
        <strong>Correct:</strong> ${score} / ${QUESTIONS.length} &nbsp;·&nbsp; <strong>Max Streak:</strong> 🔥 ${maxStreak}
      </p>
      <div class="quiz-result-btns" style="display:flex; flex-direction:column; gap:10px; max-width: 280px; margin: 0 auto;">
        <button class="btn btn-primary" style="justify-content:center; height: 40px;" onclick="initQuiz()">Retake Quiz</button>
        <a href="/prevention" class="btn btn-ghost" style="justify-content:center; height: 40px;">Read Prevention Guide</a>
        <a href="/threats" class="btn btn-ghost" style="justify-content:center; height: 40px;">Explore Threat Radar</a>
      </div>
    </div>`;
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Init on page load
document.addEventListener('DOMContentLoaded', initQuiz);
