"""
PhishGuard AI — Flask Web Application
A Hybrid Machine Learning and Large Language Model Approach for Real-Time Phishing and Smishing Detection
Final Year Project — CSE, BIHER Chennai
"""

from flask import Flask, request, render_template, jsonify, session
import numpy as np
import warnings
import pickle
import os
import re
import urllib.parse
import json
import logging
import time
from datetime import datetime
from groq import Groq
import socket

# Helper datasets for lexical feature heuristics
TRUSTED_DOMAINS = {
    'google.com', 'youtube.com', 'facebook.com', 'baidu.com', 'yahoo.com', 
    'amazon.com', 'wikipedia.org', 'twitter.com', 'instagram.com', 'linkedin.com',
    'netflix.com', 'microsoft.com', 'apple.com', 'github.com', 'reddit.com',
    'office.com', 'zoom.us', 'outlook.com', 'live.com', 'microsoftonline.com',
    'ebay.com', 'cnn.com', 'nytimes.com', 'bbc.com', 'paypal.com', 'chase.com',
    'bankofamerica.com', 'wellsfargo.com', 'hdfcbank.com', 'icicibank.com',
    'sbi.co.in', 'irctc.co.in', 'gmail.com', 'yahoo.co.in', 'google.co.in',
    'whatsapp.com', 'zoom.com', 'salesforce.com', 'tumblr.com', 'pinterest.com',
    'imgur.com', 'flickr.com', 'vimeo.com', 'medium.com', 'quora.com',
    'stackoverflow.com', 'adobe.com', 'dropbox.com', 'wordpress.com', 'blogspot.com'
}

SUSPICIOUS_TLDS = {
    'xyz', 'top', 'club', 'click', 'link', 'work', 'gq', 'cf', 'ml', 'tk', 'cc',
    'info', 'online', 'site', 'website', 'space', 'tech', 'store', 'vip', 'shop',
    'fit', 'bid', 'loan', 'download', 'party', 'date', 'download', 'science',
    'accountant', 'cricket', 'faith', 'racing', 'win'
}

TRUSTED_BRANDS = [
    'paypal', 'google', 'microsoft', 'apple', 'amazon', 'netflix', 'facebook',
    'twitter', 'linkedin', 'hdfc', 'sbi', 'icici', 'axis', 'bank', 'yahoo',
    'netflix', 'instagram', 'whatsapp', 'dropbox', 'chase'
]

# ── Logging ────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
warnings.filterwarnings('ignore')

# ── App Init ───────────────────────────────────────────────────────
app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'phishguard-secret-2024')

# ── Groq Meta Llama AI ──────────────────────────────────────────────────────────────────────────────────────────────
# Free AI using Groq (Meta Llama, Mixtral, etc.)
# Get free API key at: https://console.groq.com/keys
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")

def get_groq_client():
    """Get Groq client for Meta Llama AI"""
    api_key = os.environ.get('GROQ_API_KEY') or GROQ_API_KEY
    if not api_key:
        logger.warning("GROQ_API_KEY not set. Get free key at https://console.groq.com/keys")
    return Groq(api_key=api_key)

groq_client = get_groq_client()

# ── Load ML Model ──────────────────────────────────────────────────
gbc = None
try:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    filepath = os.path.join(base_dir, "newmodel.pkl")
    with open(filepath, "rb") as f:
        gbc = pickle.load(f)
    logger.info("ML model loaded successfully.")
except FileNotFoundError:
    logger.warning("newmodel.pkl not found — ML prediction will be skipped.")

# ── Feature Extraction (inline, no external dependency) ───────────
class FeatureExtraction:
    """Extracts 30 features from a URL for phishing detection using smart heuristics."""

    def __init__(self, url):
        self.url = url.strip()
        self.domain = ""
        self.path = ""
        self.query = ""
        self._parse()

    def _parse(self):
        try:
            parsed = urllib.parse.urlparse(self.url)
            self.domain = parsed.netloc.lower()
            self.path = parsed.path.lower()
            self.query = parsed.query.lower()
        except Exception:
            pass

    # Helper: Check if domain ends with trusted parent domain
    def _is_trusted_domain(self):
        if self._has_ip() == -1:
            return False
        # Exact match
        if self.domain in TRUSTED_DOMAINS:
            return True
        # Subdomain match
        for td in TRUSTED_DOMAINS:
            if self.domain.endswith('.' + td):
                return True
        return False

    # Helper: Check if domain is in suspicious TLD list
    def _is_suspicious_tld(self):
        if self._has_ip() == -1:
            return False
        parts = self.domain.split('.')
        if len(parts) >= 2:
            tld = parts[-1]
            if tld in SUSPICIOUS_TLDS:
                return True
        return False

    # 1. Using IP Address
    def _has_ip(self):
        pattern = r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}'
        # Also handle hex and octal representations
        return -1 if re.search(pattern, self.domain) or re.search(r'0x[0-9a-fA-F]{2,8}', self.domain) else 1

    # 2. URL Length
    def _url_length(self):
        length = len(self.url)
        if length < 54: return 1
        if length <= 75: return 0
        return -1

    # 3. Shortening Service
    def _is_shortened(self):
        short_domains = ['bit.ly', 'tinyurl', 'goo.gl', 't.co', 'ow.ly',
                         'is.gd', 'buff.ly', 'adf.ly', 'bitly', 'short.link',
                         'tiny.cc', 'rebrand.ly', 't.ly', 'cutt.ly']
        # Check if URL starts with or contains shortening service domains
        domain_only = self.domain.replace('www.', '')
        return -1 if domain_only in short_domains or any(s in self.url.lower() for s in short_domains) else 1

    # 4. @ Symbol in URL
    def _has_at_symbol(self):
        return -1 if '@' in self.url else 1

    # 5. Double Slash Redirect
    def _has_double_slash(self):
        # Check if '//' appears anywhere after the scheme separator
        last_slash_idx = self.url.rfind('//')
        return -1 if last_slash_idx > 7 else 1

    # 6. Prefix-Suffix (hyphen in domain)
    def _has_prefix_suffix(self):
        return -1 if '-' in self.domain else 1

    # 7. Number of subdomains
    def _subdomain_count(self):
        if self._has_ip() == -1:
            return -1
        domain_clean = self.domain.replace('www.', '')
        parts = domain_clean.split('.')
        # Subdomains = parts - 2 (domain + TLD)
        count = len(parts) - 2
        if count <= 1: return 1
        if count == 2: return 0
        return -1

    # 8. HTTPS
    def _is_https(self):
        # SSLfinal_State: 1 (safe HTTPS), 0 (suspicious HTTPS), -1 (unsecure HTTP)
        if not self.url.startswith('https://'):
            return -1
        # HTTPS present - check if trusted
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        # Checks if domain contains hyphens or brand spoofs
        if '-' in self.domain or any(brand in self.domain for brand in TRUSTED_BRANDS):
            return 0
        return 1

    # 9. Domain registration length (approximated)
    def _domain_reg_length(self):
        # Phishing domains are registered for 1 year or less.
        # Popular domains are registered long term.
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 1

    # 10. Favicon (same domain)
    def _favicon(self):
        # If domain is trusted, assume favicon is clean.
        # If domain has suspicious TLD or contains brand keywords in path, it's likely loading external favicons.
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 1

    # 11. Port in URL
    def _has_port(self):
        # standard ports: 80 (http), 443 (https)
        # check if port is present in domain (e.g. domain:port)
        if ':' in self.domain:
            parts = self.domain.split(':')
            if len(parts) > 1:
                port = parts[1]
                if port in ('80', '443', ''):
                    return 1
                return -1
        return 1

    # 12. HTTPS token in domain part
    def _https_in_domain(self):
        # checks if https or http is present in the domain name (e.g. login-https.com)
        return -1 if 'https' in self.domain or 'http' in self.domain else 1

    # 13. Request URL ratio (approximated)
    def _request_url(self):
        # External resource ratio. Phishing URLs frequently query external scripts/images.
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1 or any(brand in self.path for brand in TRUSTED_BRANDS):
            return -1
        return 1

    # 14. URL of anchor (approximated)
    def _url_of_anchor(self):
        # Anchors targeting different domains.
        # If URL contains empty anchor '#' or redirect queries, return -1.
        if '#' in self.url or 'redirect' in self.query:
            return -1
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 0

    # 15. Links in meta/script tags
    def _links_in_tags(self):
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 1

    # 16. Server Form Handler
    def _sfh(self):
        # Server Form Handler. Empty action, about:blank, or external domain.
        # Check for login/form keywords in path or query
        form_keywords = ['login', 'signin', 'submit', 'form', 'post', 'update', 'verify', 'account', 'secure']
        if any(kw in self.path or kw in self.query for kw in form_keywords):
            if self._is_trusted_domain():
                return 1
            return -1
        return 1

    # 17. Submitting to email
    def _submit_email(self):
        # Check if mailto or dynamic mail triggers are present in path/query
        return -1 if 'mailto:' in self.url or 'mail(' in self.url or 'email=' in self.query else 1

    # 18. Abnormal URL
    def _abnormal_url(self):
        # Brand spoofing: brand name inside path/query but not in the domain (e.g. evil.com/paypal/)
        for brand in TRUSTED_BRANDS:
            if brand in self.path or brand in self.query:
                if brand not in self.domain:
                    return -1
        return 1

    # 19. Redirect
    def _redirect(self):
        # Check if redirect parameter exists (suggests intermediate page)
        redirect_params = ['url=', 'redirect=', 'next=', 'r=', 'dest=', 'goto=', 'target=', 'link=']
        if any(p in self.url for p in redirect_params):
            return 1 # Phishing redirect count
        return 0 # Standard redirect count

    # 20. Mouse-over
    def _mouseover(self):
        return 1  # Default

    # 21. Right Click disabled
    def _right_click(self):
        return 1  # Default

    # 22. Popup window
    def _popup_window(self):
        return 1  # Default

    # 23. Iframe
    def _iframe(self):
        return 1  # Default

    # 24. Domain age (approximated)
    def _domain_age(self):
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 1

    # 25. DNS record
    def _dns_record(self):
        # Quick DNS check. Phishing domains might not resolve or have been taken down.
        # Run in a try/except with a timeout.
        if not self.domain:
            return -1
        try:
            # Strip port if present
            host = self.domain.split(':')[0]
            # If it's a raw IP address, we just verify it's a valid IP format
            if self._has_ip() == -1:
                parts = host.split('.')
                if len(parts) == 4 and all(0 <= int(x) <= 255 for x in parts):
                    return 1
                return -1
            socket.setdefaulttimeout(1.0)
            socket.gethostbyname(host)
            return 1
        except Exception:
            return -1

    # 26. Website traffic (approximated)
    def _web_traffic(self):
        # Popular domains have high traffic (1). Suspicious cheap TLDs have low traffic (-1).
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 0

    # 27. Page rank (approximated)
    def _page_rank(self):
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return -1

    # 28. Google index
    def _google_index(self):
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 1

    # 29. Number of links pointing to page
    def _links_pointing(self):
        if self._is_trusted_domain():
            return 1
        if self._is_suspicious_tld() or self._has_ip() == -1:
            return -1
        return 0

    # 30. Stats report
    def _stats_report(self):
        if self._has_ip() == -1:
            return -1
        # Check if URL contains keywords often used in scam kits (e.g. account-update, hdfc-secure)
        scam_patterns = ['update', 'verify', 'secure', 'account', 'banking', 'billing', 'login']
        if '-' in self.domain and any(pat in self.domain for pat in scam_patterns):
            return -1
        return 1

    def get_features_list(self):
        return [
            self._has_ip(),
            self._url_length(),
            self._is_shortened(),
            self._has_at_symbol(),
            self._has_double_slash(),
            self._has_prefix_suffix(),
            self._subdomain_count(),
            self._is_https(),
            self._domain_reg_length(),
            self._favicon(),
            self._has_port(),
            self._https_in_domain(),
            self._request_url(),
            self._url_of_anchor(),
            self._links_in_tags(),
            self._sfh(),
            self._submit_email(),
            self._abnormal_url(),
            self._redirect(),
            self._mouseover(),
            self._right_click(),
            self._popup_window(),
            self._iframe(),
            self._domain_age(),
            self._dns_record(),
            self._web_traffic(),
            self._page_rank(),
            self._google_index(),
            self._links_pointing(),
            self._stats_report(),
        ]


def ml_predict(url):
    """Run the ML model on a URL. Returns (prediction, probability)."""
    if gbc is None:
        return None, None
    try:
        obj = FeatureExtraction(url)
        x = np.array(obj.get_features_list()).reshape(1, 30)
        y_pred = int(gbc.predict(x)[0])
        try:
            prob = float(gbc.predict_proba(x)[0].max())
        except Exception:
            prob = 0.85
        return y_pred, prob
    except Exception as e:
        logger.error(f"ML prediction error: {e}")
        return None, None


def rule_based_score(text, scan_type):
    """Fallback rule-based scoring when ML model not available."""
    lower = text.lower()
    score = 50
    signals, safe_signals = [], []

    if scan_type in ('url', 'email'):
        if not lower.startswith('https://'): score += 20; signals.append('No HTTPS')
        if any(s in lower for s in ['bit.ly', 'tinyurl', 't.co', 'goo.gl']): score += 25; signals.append('Shortened URL')
        if '@' in lower: score += 20; signals.append('@ symbol in URL')
        if re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', lower): score += 25; signals.append('IP address in URL')
        if any(lower.endswith(t) or ('.' + t + '/') in lower for t in ['.xyz', '.tk', '.cf', '.ml', '.gq', '.click']): score += 20; signals.append('Suspicious TLD')
        if re.search(r'(paypal|amazon|google|apple|microsoft|bank|secure|login|verify)', lower): score += 15; signals.append('Sensitive brand keyword')
        if '-' in urllib.parse.urlparse(text).netloc: score += 10; signals.append('Hyphen in domain')
        if lower.startswith('https://'): safe_signals.append('HTTPS present')
        if re.search(r'(google\.com|github\.com|microsoft\.com|amazon\.com|youtube\.com)$', urllib.parse.urlparse(text).netloc): score -= 45; safe_signals.append('Known trusted domain')
    else:
        if re.search(r'(urgent|immediately|expire|suspend|block|alert|warning)', lower): score += 25; signals.append('Urgency language')
        if re.search(r'(free|prize|winner|won|reward|congratulation|selected)', lower): score += 30; signals.append('Prize/reward lure')
        if re.search(r'(bank|account|password|otp|pin|verify|confirm|credential)', lower): score += 25; signals.append('Credential request')
        if re.search(r'(bit\.ly|tinyurl|http://)', lower): score += 25; signals.append('Suspicious link')
        if not re.search(r'http', lower): safe_signals.append('No embedded links'); score -= 20

    score = max(0, min(100, score))
    return score, signals, safe_signals


# ─────────────────────────────────────────────
#  ROUTES — PAGES
# ─────────────────────────────────────────────

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/scanner')
def scanner():
    return render_template('scanner.html')

@app.route('/assistant')
def assistant():
    return render_template('assistant.html')

@app.route('/threats')
def threats():
    return render_template('threats.html')

@app.route('/prevention')
def prevention():
    return render_template('prevention.html')

@app.route('/quiz')
def quiz():
    return render_template('quiz.html')

@app.route('/resources')
def resources():
    return render_template('resources.html')

@app.route('/about')
def about():
    return render_template('about.html')


# ─────────────────────────────────────────────
#  API — SCAN ENDPOINT
# ─────────────────────────────────────────────

@app.route('/api/scan', methods=['POST'])
def api_scan():
    """
    Main AI + ML scan endpoint.
    Accepts: { "input": "...", "type": "url|sms|email" }
    Returns: JSON with verdict, risk score, AI explanation, signals.
    """
    start_time = time.time()
    data = request.get_json()
    if not data or 'input' not in data:
        return jsonify({'error': 'Missing input'}), 400

    user_input = data.get('input', '').strip()
    scan_type  = data.get('type', 'url').lower()

    if not user_input:
        return jsonify({'error': 'Empty input'}), 400

    # ── Step 1: ML prediction (URL only) ──────────────────────────
    ml_start = time.time()
    ml_verdict = None
    ml_confidence = None
    features_list = None
    if scan_type in ('url', 'email'):
        try:
            fe = FeatureExtraction(user_input)
            features_list = fe.get_features_list()
        except Exception as e:
            logger.error(f"Error extracting features: {e}")
        if gbc is not None:
            y_pred, prob = ml_predict(user_input)
            if y_pred is not None:
                ml_verdict     = 'SAFE' if y_pred == 1 else 'PHISHING DETECTED'
                ml_confidence  = round(prob * 100)
    ml_time = time.time() - ml_start

    # ── Step 2: Claude AI deep analysis ───────────────────────────
    ai_start = time.time()
    json_template = '{"verdict":"SAFE"|"SUSPICIOUS"|"PHISHING DETECTED","riskScore":0-100,"confidence":60-99,"signalCount":number,"threatType":"string","signals":["max 5 red flags"],"safeSignals":["max 3 positive signals"],"explanation":"2-3 sentences","recommendation":"1 sentence"}'
    
    prompts = {
        'url': "You are a cybersecurity expert. Analyze this URL for phishing threats.\nURL: \"" + user_input + "\"\nRespond ONLY with valid JSON (no markdown):\n" + json_template,
        'sms': "You are a cybersecurity expert specializing in smishing. Analyze this SMS message.\nMESSAGE: \"" + user_input + "\"\nRespond ONLY with valid JSON (no markdown):\n" + json_template.replace("PHISHING DETECTED", "SMISHING DETECTED"),
        'email': "You are a cybersecurity expert. Analyze this email link for phishing.\nLINK: \"" + user_input + "\"\nRespond ONLY with valid JSON (no markdown):\n" + json_template
    }

    ai_result = None
    try:
        client = get_groq_client()
        prompt = prompts.get(scan_type, prompts['url'])
        message = client.chat.completions.create(
            model="llama-3.1-8b-instant",  # Stable, free Llama 3.1 model
            messages=[{"role": "user", "content": prompt}],
            max_tokens=800,
            temperature=0.7
        )
        raw = message.choices[0].message.content.strip()
        raw = re.sub(r'```json|```', '', raw).strip()
        ai_result = json.loads(raw)
    except json.JSONDecodeError:
        logger.warning("AI returned non-JSON, using rule-based fallback.")
    except Exception as e:
        logger.error(f"Groq API error: {e}")
    ai_time = time.time() - ai_start

    # ── Step 3: Merge ML + AI results ─────────────────────────────
    if ai_result:
        # If ML disagrees strongly, adjust confidence
        if ml_verdict and ml_verdict != ai_result.get('verdict'):
            ai_result['confidence'] = max(60, ai_result.get('confidence', 80) - 10)
        result = ai_result
    else:
        # Pure fallback
        score, signals, safe_signals = rule_based_score(user_input, scan_type)
        if ml_verdict:
            score = (score + (0 if ml_verdict == 'SAFE' else 80)) // 2
        verdict = ('SMISHING DETECTED' if scan_type == 'sms' else 'PHISHING DETECTED') if score >= 55 else 'SUSPICIOUS' if score >= 30 else 'SAFE'
        result = {
            'verdict': verdict,
            'riskScore': score,
            'confidence': ml_confidence or 72,
            'signalCount': len(signals),
            'threatType': 'Suspicious' if score >= 30 else 'Appears Legitimate',
            'signals': signals,
            'safeSignals': safe_signals,
            'explanation': f"Rule-based analysis detected {len(signals)} risk indicator(s).",
            'recommendation': 'Do not interact.' if score >= 55 else 'Proceed with caution.' if score >= 30 else 'Appears safe.'
        }

    # Attach ML data
    result['mlVerdict']    = ml_verdict
    result['mlConfidence'] = ml_confidence
    result['scanType']     = scan_type
    result['scannedAt']    = datetime.now().strftime('%H:%M:%S')
    result['featuresList'] = features_list
    
    # ── Execution timing ──────────────────────────────────────────
    total_time = time.time() - start_time
    result['executionTime'] = {
        'mlTime': round(ml_time * 1000, 1),  # milliseconds
        'aiTime': round(ai_time * 1000, 1),  # milliseconds
        'totalTime': round(total_time * 1000, 1)  # milliseconds
    }
    result['executionTimeSeconds'] = round(total_time, 2)  # For easy reference
    logger.info(f"Scan completed in {total_time:.2f}s (ML: {ml_time:.2f}s, AI: {ai_time:.2f}s)")

    return jsonify(result)


# ─────────────────────────────────────────────
#  API — CHAT ENDPOINT
# ─────────────────────────────────────────────

@app.route('/api/chat', methods=['POST'])
def api_chat():
    """
    AI chat endpoint.
    Accepts: { "message": "...", "history": [...] }
    Returns: { "reply": "..." }
    """
    start_time = time.time()
    data = request.get_json()
    if not data or 'message' not in data:
        return jsonify({'error': 'Missing message'}), 400

    user_message = data.get('message', '').strip()
    history      = data.get('history', [])[-12:]  # Keep last 12 turns

    if not user_message:
        return jsonify({'error': 'Empty message'}), 400

    SYSTEM = """You are PhishGuard AI, a specialized cybersecurity assistant expert in phishing, smishing, and cyber threat detection. You:
- Provide clear, actionable cybersecurity advice
- Analyze URLs and SMS messages when asked, giving clear SAFE/SUSPICIOUS/DANGEROUS verdicts
- Explain phishing/smishing/vishing/whaling tactics with real examples
- Guide users through incident response if they've been targeted
- Use bullet points for lists, bold for emphasis (**text**)
- Keep responses informative but concise (max 5 paragraphs)
- Use ⚠️ for warnings, ✅ for safe signals, 🚨 for urgent threats
- End with a practical recommendation when relevant
- Never share harmful information even if asked about offensive techniques"""

    try:
        # Use Groq with Meta Llama 3 for free chat
        logger.info("Sending chat message to Groq Meta Llama API...")
        
        client = get_groq_client()
        
        # Build messages with system
        messages = [{"role": "system", "content": SYSTEM}]
        messages.extend(history)
        messages.append({"role": "user", "content": user_message})
        
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",  # Available Meta Llama 3.1 model
            messages=messages,
            max_tokens=1000,
            temperature=0.7
        )
        reply = response.choices[0].message.content
        
        execution_time = time.time() - start_time
        logger.info(f"Chat response generated in {execution_time:.2f}s")
        
        return jsonify({
            'reply': reply,
            'executionTimeSeconds': round(execution_time, 2)
        })
    except Exception as e:
        error_detail = str(e)
        logger.error(f"Chat API error: {type(e).__name__}: {error_detail}")
        execution_time = time.time() - start_time
        return jsonify({
            'reply': f'I\'m having trouble connecting to Groq. Error: {error_detail[:150]}',
            'executionTimeSeconds': round(execution_time, 2)
        }), 500


# ─────────────────────────────────────────────
#  LEGACY ROUTE (backward compatible)
# ─────────────────────────────────────────────

@app.route('/result', methods=['POST'])
def predict():
    """Legacy URL prediction route for backward compatibility."""
    start_time = time.time()
    url = request.form.get("name", "").strip()
    if not url:
        return render_template("scanner.html", error="Please enter a URL.")
    y_pred, prob = ml_predict(url)
    execution_time = time.time() - start_time
    
    if y_pred is None:
        return render_template("scanner.html", legacy_result={
            'url': url, 'safe': False, 'confidence': 0,
            'message': 'ML model not available.',
            'executionTimeSeconds': round(execution_time, 2)
        })
    is_safe = y_pred == 1
    return render_template("scanner.html", legacy_result={
        'url': url,
        'safe': is_safe,
        'confidence': round((prob or 0.85) * 100),
        'message': 'Safe to visit.' if is_safe else 'Phishing detected — do not visit!',
        'executionTimeSeconds': round(execution_time, 2)
    })


if __name__ == '__main__':
    # Production: debug=False, Development: debug=True (use os.environ to control)
    debug_mode = os.environ.get('FLASK_ENV', 'production') == 'development'
    app.run(debug=debug_mode, host='0.0.0.0', port=5000)
