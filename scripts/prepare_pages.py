#!/usr/bin/env python3
"""Validate TEDKOD and stage only its public files for GitHub Pages.

No network, dependencies, credentials, database access, or code execution are
needed. Add new public files deliberately to PUBLIC_FILES. This is a focused
deployment/secret gate, not a full vulnerability or Git history scanner.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree


PUBLIC_FILES = frozenset(
    """
    .nojekyll CNAME index.html 404.html config.js robots.txt sitemap.xml
    hakkimizda.html basvuru.html gizlilik.html yarismalar.html
    arena.html oyunlar.html zeka-oyunlari.html oyun-kazananlari.html
    hakkimizda/index.html basvuru/index.html gizlilik/index.html
    yarismalar/index.html arena/index.html oyunlar/index.html
    zeka-oyunlari/index.html admin/index.html admin/oyunlar.html admin/arena.html
    assets/site.css assets/site.js assets/cinematic.css assets/cinematic.js
    assets/games.css assets/games.js assets/application.css assets/application.js
    assets/competitions.css assets/competitions.js assets/shared.js
    assets/admin-base.css assets/admin.css assets/admin.js assets/admin-games.js
    assets/tedkod-logo.png assets/tedkod-symbol.png assets/favicon.png
    assets/tedkod-robot-3d.png assets/fonts/manrope.ttf assets/fonts/OFL.txt
    assets/data/competitions.json assets/vendor/supabase-2.120.0.js
    assets/vendor/supabase-LICENSE.txt assets/vendor/VERSIONS.json
    """.split()
)
SITE_ORIGIN = "https://konferanstakip.com"
LOCAL_HOSTS = frozenset({"konferanstakip.com", "www.konferanstakip.com"})
TEXT_EXTENSIONS = frozenset(
    {".html", ".css", ".js", ".mjs", ".cjs", ".json", ".xml", ".txt", ".md",
     ".sql", ".yml", ".yaml", ".py", ".sh", ".toml", ".ini", ".conf", ".env"}
)
SKIP_DIRECTORIES = frozenset(
    {".git", "_site", "node_modules", ".venv", "venv", "__pycache__", ".pytest_cache"}
)
SECRET_PATTERNS = (
    ("private key", re.compile(r"-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----")),
    ("GitHub token", re.compile(r"(?<![\w])gh[pousr]_[A-Za-z0-9]{36,255}(?![\w])")),
    ("GitHub fine-grained token", re.compile(r"(?<![\w])github_pat_[A-Za-z0-9_]{40,255}(?![\w])")),
    ("Supabase secret key", re.compile(r"(?<![\w])sb_secret_[A-Za-z0-9_-]{20,}(?![\w])")),
)
JWT_PATTERN = re.compile(r"(?<![\w-])eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?![\w-])")
CSS_URL_PATTERN = re.compile(r"url\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s)]*))\s*\)", re.I)
CSS_IMPORT_PATTERN = re.compile(r"@import\s+[\"']([^\"']+)[\"']", re.I)


class GateError(Exception):
    """A safe-to-display validation failure; never include secret contents."""


class Page(HTMLParser):
    def __init__(self, name: str) -> None:
        super().__init__(convert_charrefs=True)
        self.name = name
        self.ids: set[str] = set()
        self.references: list[tuple[str, str, str | None]] = []
        self.styles: list[str] = []
        self.in_style = False

    def handle_starttag(self, tag: str, attributes: list[tuple[str, str | None]]) -> None:
        attrs = dict(attributes)
        if tag == "style":
            self.in_style = True
        if attrs.get("style"):
            self.styles.append(attrs["style"])
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("name"):
            self.ids.add(attrs["name"])
        # A <base> changes every relative reference and is not part of this site.
        if tag == "base":
            raise GateError(f"{self.name}: unexpected base element")
        for key in ("href", "src", "poster", "action", "data-competitions-src"):
            if attrs.get(key):
                self.references.append((attrs[key], key, attrs.get("integrity")))
        if attrs.get("srcset") and not attrs["srcset"].lstrip().startswith("data:"):
            for item in attrs["srcset"].split(","):
                if item.strip():
                    self.references.append((item.strip().split()[0], "srcset", None))
        if tag == "meta":
            if attrs.get("property") in {"og:image", "og:url"} and attrs.get("content"):
                self.references.append((attrs["content"], "metadata", None))
            if attrs.get("http-equiv", "").lower() == "refresh":
                match = re.search(r";\s*url\s*=\s*(.+)", attrs.get("content", ""), re.I)
                if match:
                    self.references.append((match.group(1).strip("\"' "), "refresh", None))

    handle_startendtag = handle_starttag

    def handle_endtag(self, tag: str) -> None:
        if tag == "style":
            self.in_style = False

    def handle_data(self, data: str) -> None:
        if self.in_style:
            self.styles.append(data)


def safe_file(root: Path, relative: str) -> Path:
    parts = PurePosixPath(relative).parts
    if not parts or ".." in parts or PurePosixPath(relative).is_absolute():
        raise GateError("Invalid path in public file manifest")
    path = root
    for part in parts:
        path = path / part
        if path.is_symlink():
            raise GateError(f"{relative}: symbolic links are not allowed")
    if not path.is_file():
        raise GateError(f"{relative}: required public file is missing")
    if not path.stat().st_size and relative != ".nojekyll":
        raise GateError(f"{relative}: public file is empty")
    return path


def local_target(source: str, value: str) -> tuple[str, str] | None:
    value = value.strip()
    if not value or value == "#":
        return None
    try:
        initial = urlsplit(value)
        if initial.scheme.lower() in {"javascript", "vbscript"}:
            raise GateError(f"{source}: executable URL is not allowed")
        if initial.scheme and initial.scheme.lower() not in {"http", "https"}:
            return None
        resolved = urlsplit(urljoin(SITE_ORIGIN + "/" + source, value))
        if resolved.hostname not in LOCAL_HOSTS:
            return None
        path = unquote(resolved.path)
    except ValueError:
        raise GateError(f"{source}: invalid URL") from None
    if "\\" in path or "\x00" in path or ".." in PurePosixPath(path).parts:
        raise GateError(f"{source}: invalid local path")
    path = path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    elif path + "/index.html" in PUBLIC_FILES:
        path += "/index.html"
    return path, unquote(resolved.fragment)


def scan_secrets(root: Path) -> int:
    """Scan current repository text, including non-published docs/config.

    Supabase publishable/anon keys are intentionally public. Only elevated JWT
    roles are rejected; key values or matched source lines are never printed.
    """
    scanned = 0
    for directory, dirs, files in os.walk(root, followlinks=False):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRECTORIES
                         and not d.startswith("._site-build-")
                         and not (Path(directory) / d).is_symlink())
        for name in sorted(files):
            path = Path(directory) / name
            if path.is_symlink():
                continue
            if path.suffix.lower() not in TEXT_EXTENSIONS and not name.startswith(".env"):
                continue
            relative = path.relative_to(root).as_posix()
            try:
                contents = path.read_text(encoding="utf-8")
            except UnicodeError:
                raise GateError(f"{relative}: expected UTF-8 text; cannot scan safely") from None
            scanned += 1
            for label, pattern in SECRET_PATTERNS:
                if pattern.search(contents):
                    raise GateError(f"{relative}: possible {label} detected (value redacted)")
            for match in JWT_PATTERN.finditer(contents):
                try:
                    payload = match.group().split(".")[1]
                    decoded = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
                except (ValueError, UnicodeError):
                    continue
                if isinstance(decoded, dict) and decoded.get("role") in {
                    "service_role", "supabase_admin", "postgres"
                }:
                    raise GateError(f"{relative}: privileged JWT detected (value redacted)")
    return scanned


def validate(root: Path) -> dict[str, int]:
    # Check every manifest entry even when no page currently links to it.
    paths = {name: safe_file(root, name) for name in sorted(PUBLIC_FILES)}
    scanned = scan_secrets(root)
    if paths["CNAME"].read_text(encoding="utf-8").strip() != "konferanstakip.com":
        raise GateError("CNAME: unexpected production domain")
    pages: dict[str, Page] = {}
    for name, path in paths.items():
        if path.suffix == ".html":
            page = Page(name)
            page.feed(path.read_text(encoding="utf-8"))
            page.close()
            pages[name] = page

    references = 0

    def check(source: str, value: str, integrity: str | None = None) -> None:
        nonlocal references
        target = local_target(source, value)
        if target is None:
            return
        relative, fragment = target
        # No URL values in error messages: they can include user data or secrets.
        if relative not in PUBLIC_FILES:
            raise GateError(f"{source}: local reference is absent from the public manifest")
        if fragment and relative in pages and fragment not in pages[relative].ids:
            raise GateError(f"{source}: local link points to a missing HTML anchor")
        if integrity:
            hashes: dict[str, list[str]] = {}
            for entry in integrity.split():
                algorithm, separator, expected = entry.partition("-")
                if separator and algorithm in {"sha256", "sha384", "sha512"}:
                    hashes.setdefault(algorithm, []).append(expected)
            # Browsers use the strongest supported algorithm in the attribute.
            algorithm = next((name for name in ("sha512", "sha384", "sha256") if name in hashes), None)
            actual = (base64.b64encode(hashlib.new(algorithm, paths[relative].read_bytes()).digest()).decode()
                      if algorithm else None)
            if not algorithm or actual not in hashes[algorithm]:
                raise GateError(f"{source}: local resource integrity does not match")
        references += 1

    for name, page in pages.items():
        for value, _kind, integrity in page.references:
            check(name, value, integrity)
    for name, path in paths.items():
        if path.suffix in {".css", ".html"}:
            contents = ("\n".join(pages[name].styles) if path.suffix == ".html"
                        else path.read_text(encoding="utf-8"))
            for match in CSS_URL_PATTERN.finditer(contents):
                value = next((group for group in match.groups() if group is not None), "")
                # SVG paint URLs are not filesystem dependencies.
                if not value.startswith("#"):
                    check(name, value)
            for match in CSS_IMPORT_PATTERN.finditer(contents):
                check(name, match.group(1))
        if path.suffix == ".json":
            try:
                json.loads(path.read_text(encoding="utf-8"))
            except (ValueError, UnicodeError):
                raise GateError(f"{name}: invalid JSON") from None
    try:
        sitemap = ElementTree.parse(paths["sitemap.xml"])
    except ElementTree.ParseError:
        raise GateError("sitemap.xml: invalid XML") from None
    for node in sitemap.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc"):
        check("sitemap.xml", node.text or "")
    for line in paths["robots.txt"].read_text(encoding="utf-8").splitlines():
        if line.lower().startswith("sitemap:"):
            check("robots.txt", line.split(":", 1)[1].strip())

    # Catch the earlier mixed-release deployment where new HTML had old CSS.
    contracts = {
        "assets/site.css": (".school-bar", ".nav-wrap"),
        "assets/cinematic.css": (".launch-robot", ".ui-arrow", ".scroll-story"),
    }
    for name, selectors in contracts.items():
        contents = paths[name].read_text(encoding="utf-8")
        if any(selector not in contents for selector in selectors):
            raise GateError(f"{name}: stylesheet does not match the current layout")

    provenance = json.loads(paths["assets/vendor/VERSIONS.json"].read_text(encoding="utf-8"))
    if (not isinstance(provenance, dict)
            or provenance.get("package") != "@supabase/supabase-js"
            or provenance.get("version") != "2.120.0"):
        raise GateError("assets/vendor/VERSIONS.json: unexpected SDK provenance")
    entries = provenance.get("files")
    expected_files = {"supabase-2.120.0.js", "supabase-LICENSE.txt"}
    if (not isinstance(entries, list) or len(entries) != len(expected_files)
            or any(not isinstance(entry, dict) or not isinstance(entry.get("file"), str) for entry in entries)
            or {entry["file"] for entry in entries} != expected_files):
        raise GateError("assets/vendor/VERSIONS.json: incomplete SDK provenance")
    for entry in entries:
        relative = "assets/vendor/" + entry.get("file", "")
        if relative not in PUBLIC_FILES:
            raise GateError("assets/vendor/VERSIONS.json: unlisted dependency")
        data = paths[relative].read_bytes()
        digest = "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode()
        if digest != entry.get("sha384") or len(data) != entry.get("bytes"):
            raise GateError("assets/vendor/VERSIONS.json: vendored file integrity does not match")
    return {"public_files": len(PUBLIC_FILES), "local_references": references, "scanned_text_files": scanned}


def stage(root: Path) -> None:
    # A fixed output avoids an arbitrary --output accidentally deleting sources.
    output = root / "_site"
    if output.is_symlink() or (output.exists() and not output.is_dir()):
        raise GateError("_site: expected a normal build directory")
    if output.exists():
        shutil.rmtree(output)
    output.mkdir()
    for relative in sorted(PUBLIC_FILES):
        source = safe_file(root, relative)
        destination = output / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--check-only", action="store_true", help="Validate without creating _site")
    args = parser.parse_args()
    root = args.source.resolve()
    try:
        if not root.is_dir():
            raise GateError("Source directory is missing")
        result = validate(root)
        if not args.check_only:
            stage(root)
        print("PASS: " + json.dumps(result, sort_keys=True))
        print("Validated only." if args.check_only else "Public files staged in _site/.")
        return 0
    except GateError as error:
        diagnostic = str(error)
        for _label, pattern in SECRET_PATTERNS:
            diagnostic = pattern.sub("[redacted]", diagnostic)
        diagnostic = JWT_PATTERN.sub("[redacted JWT]", diagnostic)
        print("FAIL: " + diagnostic, file=sys.stderr)
        return 1
    except OSError:
        print("FAIL: cannot safely read or stage site files (details redacted)", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
