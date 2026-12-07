"""Apply compatible static-page security headers to the generated TEDKOD site.

GitHub Pages does not expose custom response headers. These meta policies cover
resource loading only; they cannot provide frame-ancestors or HttpOnly sessions.
"""
from pathlib import Path
import base64
import hashlib
import html
import json
import re

WEB = Path(__file__).resolve().parent.parent
VERSION = '8.2.1'
SDK_VERSION = '2.120.0'
SDK_PATH = f'assets/vendor/supabase-{SDK_VERSION}.js'


def harden_html(text, relative_path):
    """Process reviewed, generated HTML; idempotent for this site."""
    vendor = (WEB / SDK_PATH).read_bytes()
    integrity = 'sha384-' + base64.b64encode(hashlib.sha384(vendor).digest()).decode()
    base = '../' if '/' in relative_path else './'
    text = text.replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', base + SDK_PATH)
    text = re.sub(r'\?v=(?:7|8|8\.1\.0|8\.2\.0|8\.2\.1)(?=["\'])', '?v=' + VERSION, text)
    # SDK is exact-version, same-origin and integrity checked. Preserve defer.
    text = re.sub(
        r'<script\b[^>]*\bsrc=["\'][^"\']*assets/vendor/supabase-[^"\']+["\'][^>]*></script>',
        f'<script defer src="{base}{SDK_PATH}" integrity="{integrity}" crossorigin="anonymous"></script>',
        text, flags=re.I,
    )
    text = re.sub(r'<meta\b(?=[^>]*\bhttp-equiv=["\']Content-Security-Policy["\'])[^>]*>\s*', '', text, flags=re.I)
    text = re.sub(r'<meta\b(?=[^>]*\bname=["\']referrer["\'])[^>]*>\s*', '', text, flags=re.I)
    scripts = []
    for match in re.finditer(r'<script\b([^>]*)>(.*?)</script\s*>', text, re.S | re.I):
        if not re.search(r'\bsrc\s*=', match.group(1), re.I) and match.group(2).strip():
            scripts.append("'sha256-" + base64.b64encode(hashlib.sha256(match.group(2).encode()).digest()).decode() + "'")
    config = (WEB / 'config.js').read_text()
    source = re.search(r"supabaseUrl\s*:\s*['\"](https://[a-z0-9-]+\.supabase\.co)/?['\"]", config)
    if not source:
        raise ValueError('Expected existing HTTPS Supabase URL not found; refusing broad CSP.')
    policy = '; '.join([
        "default-src 'none'",
        "script-src 'self'" + ((' ' + ' '.join(sorted(set(scripts)))) if scripts else ''),
        "script-src-attr 'none'",
        # Existing visual controls set CSS custom properties and style attributes.
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' " + source.group(1),
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-src 'none'",
        "worker-src 'none'",
    ])
    metas = '<meta http-equiv="Content-Security-Policy" content="' + html.escape(policy, quote=True) + '"><meta name="referrer" content="no-referrer">'
    # Place immediately after charset and before all scripts, links or page text.
    return re.sub(r'(<meta\s+charset=["\'][^"\']+["\']\s*/?>)', lambda m: m.group(1) + metas, text, count=1, flags=re.I)


def apply_all():
    count = 0
    for path in WEB.rglob('*.html'):
        rel = path.relative_to(WEB)
        if any(part in rel.parts for part in ('fragments', '_site')):
            continue
        path.write_text(harden_html(path.read_text(), rel.as_posix()))
        count += 1
    print(f'Applied compatible CSP, referrer policy and pinned SDK to {count} pages.')


if __name__ == '__main__':
    apply_all()
