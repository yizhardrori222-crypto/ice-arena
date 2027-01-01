"""Put the fingerprints of index.html's inline scripts into its security policy."""
import re, hashlib, base64
s = open('index.html', encoding='utf-8', newline='').read()
H = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() + "'" for x in re.findall(r'<script(?: type="importmap")?>(.*?)</script>', s, re.S))
s = re.sub(r"script-src 'self'[^;]*;", "script-src 'self' " + H + ';', s, count=1)
open('index.html', 'w', encoding='utf-8', newline='').write(s)
