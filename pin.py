"""Run after every change, before committing.
Gives game.js and rtc.js an address that changes with their content, so no browser keeps an old one,
and puts the fingerprints of index.html's inline scripts into its security policy."""
import re, hashlib, base64
def rd(f): return open(f, encoding='utf-8', newline='').read()
def wr(f, s): open(f, 'w', encoding='utf-8', newline='').write(s)
def tag(s): return hashlib.sha256(s.encode()).hexdigest()[:6]
g = re.sub(r"rtc\.js\?v=\w+", 'rtc.js?v=' + tag(rd('rtc.js')), rd('game.js'))
g = re.sub(r"career\.js\?v=\w+", 'career.js?v=' + tag(rd('career.js')), g)
g = re.sub(r"crate\.js(\?v=\w+)?'", "crate.js?v=" + tag(rd('crate.js')) + "'", g)
v = tag(re.sub(r"const VER='\w*'", "const VER=''", g))
wr('game.js', re.sub(r"const VER='\w*'", "const VER='" + v + "'", g))
s = re.sub(r'game\.js\?v=\w+', 'game.js?v=' + v, rd('index.html'))
H = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() + "'" for x in re.findall(r'<script(?: type="importmap")?>(.*?)</script>', s, re.S))
wr('index.html', re.sub(r"script-src 'self'[^;]*;", "script-src 'self' " + H + ';', s, count=1))
print('version', v)
