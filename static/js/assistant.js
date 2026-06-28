/* ════════════════════════════════════
   PhishGuard AI — assistant.js
   Chat UI and API integration
════════════════════════════════════ */

let chatHistory = [];
let suggestionsHidden = false;

// ── SEND MESSAGE ──────────────────────
async function sendChat() {
  const inp  = document.getElementById('chat-inp');
  const btn  = document.getElementById('chat-send');
  const msg  = inp.value.trim();
  if (!msg) return;

  inp.value = '';
  inp.style.height = 'auto';
  btn.disabled = true;

  if (!suggestionsHidden) {
    document.getElementById('chat-sugs').style.display = 'none';
    suggestionsHidden = true;
  }

  appendMsg('user', msg);
  chatHistory.push({ role: 'user', content: msg });
  scrollChat();

  const aiDiv = appendMsg('ai', '', true);

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, history: chatHistory.slice(-14) })
    });
    const data = await res.json();
    const reply = data.reply || 'Sorry, I could not generate a response.';

    chatHistory.push({ role: 'assistant', content: reply });
    const bubble = aiDiv.querySelector('.msg-bubble');
    bubble.classList.remove('typing-cursor');
    bubble.innerHTML = formatMsg(reply);

  } catch (err) {
    const bubble = aiDiv.querySelector('.msg-bubble');
    bubble.classList.remove('typing-cursor');
    bubble.textContent = '⚠️ Connection error. Is Flask running? Check your ANTHROPIC_API_KEY.';
  }

  btn.disabled = false;
  scrollChat();
}

// ── APPEND MESSAGE ────────────────────
function appendMsg(role, text, streaming = false) {
  const area = document.getElementById('chat-messages');
  const wrap = document.createElement('div');
  wrap.className = `chat-msg ${role === 'user' ? 'user-msg' : ''}`;

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const avClass = role === 'ai' ? 'ai-av' : 'user-av';
  const avIcon  = role === 'ai' ? '🛡️' : '👤';
  const bubClass = role === 'ai' ? 'ai-bubble' : 'user-bubble';

  wrap.innerHTML = `
    <div class="msg-av ${avClass}">${avIcon}</div>
    <div class="msg-body">
      <div class="msg-bubble ${bubClass}${streaming ? ' typing-cursor' : ''}">${streaming ? '' : formatMsg(text)}</div>
      <div class="msg-time">${now}</div>
    </div>`;
  area.appendChild(wrap);
  return wrap;
}

// ── FORMAT MESSAGE ────────────────────
function formatMsg(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/```([\s\S]*?)```/g, '<pre>$1</pre>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

// ── SCROLL CHAT ───────────────────────
function scrollChat() {
  const area = document.getElementById('chat-messages');
  if (area) area.scrollTop = area.scrollHeight;
}

// ── TOPIC QUICK-FIRE ──────────────────
function askTopic(msg) {
  const inp = document.getElementById('chat-inp');
  inp.value = msg;
  sendChat();
}

// ── SUGGESTION CHIPS ──────────────────
function useSuggestion(btn) {
  document.getElementById('chat-inp').value = btn.textContent;
  sendChat();
}

// ── ENTER TO SEND ─────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const ta = document.getElementById('chat-inp');
  if (ta) {
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendChat();
      }
    });
    ta.addEventListener('input', () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
    });
  }
});
