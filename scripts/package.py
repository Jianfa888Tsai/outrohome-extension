#!/usr/bin/env python3
"""
OutroHome for YouTube™ — Release Packager & Zero-PII Compliance Audit
Maintainer: OutroHome Contributors
License: MIT
"""

from __future__ import annotations

import getpass
import hashlib
import json
import pathlib
import re
import struct
import subprocess
import sys
import zipfile

REQUIRED_MAINTAINER = "OutroHome Contributors"
EXPECTED_GIT_AUTHOR = "OutroHome Contributors"
EXPECTED_GIT_EMAIL = "contributors@users.noreply.github.com"
ALLOWED_EMAILS = {EXPECTED_GIT_EMAIL}

# Precomputed 24-hex-char SHA-256 prefixes of forbidden personal/account/ID tokens
# so this auditor enforces Zero-PII without containing any plaintext PII.
FORBIDDEN_PII_TOKEN_HASH_PREFIXES = frozenset(
    {
        "8552fec4e299661e25887f56",
        "fe7ec37f4f64283c7c753ba5",
        "ea2ca147dd1e194190df2a59",
        "cdf5bee16393d0262b7d0fdd",
        "25f4058b254df06579dc4ac2",
        "dc891c81d2941143b9a9b4c8",
        "72d13942b0e08d5c73a44728",
        "b11a1d46d3740d8ecc11f17d",
        "64bb34b409a8207305ef3422",
        "d02de3dc7e2deed1da63bc54",
        "352502165231fd81687d3386",
        "e1ee8d03ac705a7ba4133baa",
        "bb5415ba35355883890c9c7e",
        "f6e825485be1f2c87097a786",
        "eb7d23b1feb31c58c6f4cd15",
        "80be41649a69d9202c80660f",
        "a7bcbc81a1e769ba08e9c2c7",
        "3c921a3297ab1153170e91b4",
        "f9121f9e83442b9916c62ae5",
        "af967e92d78921c2c3c2a29b",
    }
)

GENERIC_SYSTEM_USERS = {
    "runner",
    "root",
    "ubuntu",
    "admin",
    "user",
    "nobody",
    "codespace",
    "actions",
}

MAX_CWS_ZIP_BYTES = 2 * 1024 * 1024 * 1024  # 2 GB Chrome Web Store limit
MAX_GITHUB_FILE_BYTES = 50 * 1024 * 1024    # 50 MiB GitHub file warning limit (100 MiB hard block)
MAX_DESCRIPTION_LEN = 132

PNG_SIG = b"\x89PNG\r\n\x1a\n"
FORBIDDEN_PNG_CHUNKS = {b"tEXt", b"iTXt", b"zTXt", b"eXIf", b"tIME"}

DETERMINISTIC_ZIP_TIME = (2026, 12, 4, 0, 0, 0)

ALLOWED_RUNTIME_URLS = {
    "https://www.youtube.com",
    "https://www.youtube.com/",
    "https://www.youtube.com/*",
}

RUNTIME_FILES = (
    "manifest.json",
    "LICENSE",
    "src/defaults.js",
    "src/guard-logic.js",
    "src/content.js",
    "src/popup.html",
    "src/popup.css",
    "src/popup.js",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
)

ATTRIBUTION_REQUIRED_FILES = (
    "LICENSE",
    "README.md",
    "SECURITY.md",
    "package.json",
    ".github/dependabot.yml",
    ".github/workflows/ci.yml",
    "src/defaults.js",
    "src/guard-logic.js",
    "src/content.js",
    "src/popup.html",
    "src/popup.css",
    "src/popup.js",
    "docs/PRIVACY.md",
    "docs/TRADEMARK_AND_IP_NOTICE.md",
    "docs/STORE_LISTING_COPY.md",
    "docs/COMPLIANCE_CHECKLIST.md",
    "scripts/generate_icons.py",
    "scripts/generate_store_assets.py",
    "scripts/render_store_assets.swift",
    "scripts/package.py",
    "scripts/git-hooks/pre-push",
    "tests/guard-logic.test.js",
)

TEXT_SUFFIXES = {"", ".json", ".js", ".html", ".css", ".md", ".py", ".yml", ".yaml", ".swift"}

# Patterns constructed without self-matching literals inside this script
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
URL_RE = re.compile(r"https?://[^\s'\"`<>)]+")
TOKEN_SIMPLE_RE = re.compile(r"[a-z0-9]+")
TOKEN_HYPHEN_RE = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)+")
TOKEN_DOT_RE = re.compile(r"[a-z0-9]+(?:\.[a-z0-9]+)+")

LEAK_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("macOS local user path", re.compile(r"/Users/[A-Za-z0-9._-]+")),
    ("Linux local home path", re.compile(r"/home/[A-Za-z0-9._-]+")),
    ("Windows local user path", re.compile(r"[A-Za-z]:\\Users\\[A-Za-z0-9._-]+")),
    (
        "Chrome Web Store Dev Console UUID URL",
        re.compile(r"chrome\.google\.com/webstore/devconsole/[0-9a-f-]{36}", re.IGNORECASE),
    ),
    ("Australian phone pattern", re.compile(r"\+61[\s-]?\d[\s-]?\d{4}[\s-]?\d{4}")),
    ("Australian mobile pattern", re.compile(r"\b04\d{2}[\s-]?\d{3}[\s-]?\d{3}\b")),
    ("IPv4 address literal", re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")),
    ("YouTube Channel ID pattern", re.compile(r"\bUC[0-9A-Za-z_-]{22}\b")),
    ("Blogger dashboard post URL", re.compile(r"blogger\.com/blog/posts/\d+", re.IGNORECASE)),
    ("Google API key pattern", re.compile("AIza" + r"[0-9A-Za-z_-]{35}")),
    ("GitHub PAT pattern", re.compile("ghp" + "_" + r"[A-Za-z0-9]{20,}")),
    ("Private key header", re.compile("BEGIN " + "PRIVATE KEY")),
    ("Disallowed eval call", re.compile(r"\beval" + r"\s*\(")),
    ("Disallowed dynamic Function constructor", re.compile("new " + "Function" + r"\s*\(")),
    (
        "Disallowed remote script tag",
        re.compile(r"<" + r"script\b[^>]*\bsrc\s*=\s*['\"]https?:", re.IGNORECASE),
    ),
    ("Unsafe innerHTML sink", re.compile(r"\." + "inner" + r"HTML\b")),
    ("Unsafe outerHTML sink", re.compile(r"\." + "outer" + r"HTML\b")),
    ("Unsafe insertAdjacentHTML sink", re.compile("insert" + "AdjacentHTML" + r"\s*\(")),
    ("Unsafe document.write sink", re.compile(r"document\." + "write" + r"\s*\(")),
]


def collect_local_usernames() -> set[str]:
    names: set[str] = set()
    try:
        user = getpass.getuser().strip()
        if user and user.lower() not in GENERIC_SYSTEM_USERS:
            names.add(user)
    except Exception:
        pass
    try:
        home_name = pathlib.Path.home().name.strip()
        if home_name and home_name.lower() not in GENERIC_SYSTEM_USERS:
            names.add(home_name)
    except Exception:
        pass
    return names


def extract_candidate_tokens(text: str) -> set[str]:
    lowered = text.lower()
    tokens: set[str] = set()
    tokens.update(TOKEN_SIMPLE_RE.findall(lowered))
    tokens.update(TOKEN_HYPHEN_RE.findall(lowered))
    tokens.update(TOKEN_DOT_RE.findall(lowered))
    return tokens


def audit_manifest(root: pathlib.Path, errors: list[str]) -> dict:
    manifest_path = root / "manifest.json"
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"manifest.json parse failed: {exc}")
        return {}

    if manifest.get("manifest_version") != 3:
        errors.append("manifest_version must be 3")
    if "author" in manifest:
        errors.append("manifest.json must omit deprecated 'author' key")
    desc = manifest.get("description", "")
    if not isinstance(desc, str) or not desc or len(desc) > MAX_DESCRIPTION_LEN:
        errors.append(f"manifest description length ({len(desc)}) must be 1..{MAX_DESCRIPTION_LEN}")
    if manifest.get("incognito") != "split":
        errors.append("manifest incognito must be 'split'")
    if manifest.get("permissions") != ["storage"]:
        errors.append(f"manifest permissions must be ['storage'], got {manifest.get('permissions')!r}")
    if "host_permissions" in manifest:
        errors.append("manifest must not declare broad host_permissions")
    if "web_accessible_resources" in manifest:
        errors.append("manifest must not declare web_accessible_resources")
    if "externally_connectable" in manifest:
        errors.append("manifest must not declare externally_connectable")

    csp = manifest.get("content_security_policy", {})
    ext_csp = csp.get("extension_pages", "") if isinstance(csp, dict) else ""
    required_csp_tokens = (
        "script-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
    )
    for token in required_csp_tokens:
        if token not in ext_csp:
            errors.append(f"manifest content_security_policy.extension_pages missing '{token}'")
    for forbidden_csp in ("unsafe-eval", "unsafe-inline", "http:", "https:"):
        if forbidden_csp in ext_csp:
            errors.append(f"manifest content_security_policy.extension_pages contains forbidden '{forbidden_csp}'")

    cs = manifest.get("content_scripts", [])
    if not isinstance(cs, list) or len(cs) != 1:
        errors.append("manifest content_scripts must have exactly 1 entry")
    else:
        if cs[0].get("matches") != ["https://www.youtube.com/*"]:
            errors.append("manifest content_scripts[0].matches must be ['https://www.youtube.com/*']")
        if cs[0].get("all_frames") is not False:
            errors.append("manifest content_scripts[0].all_frames must be false")

    return manifest


def audit_png_icons(root: pathlib.Path, errors: list[str]) -> None:
    for size in (16, 32, 48, 128):
        icon_path = root / "icons" / f"icon{size}.png"
        if not icon_path.is_file():
            errors.append(f"Missing icon file: icons/icon{size}.png")
            continue
        data = icon_path.read_bytes()
        if not data.startswith(PNG_SIG):
            errors.append(f"icons/icon{size}.png has invalid PNG signature")
            continue

        pos = 8
        saw_ihdr = False
        while pos + 8 <= len(data):
            length = struct.unpack(">I", data[pos : pos + 4])[0]
            ctype = data[pos + 4 : pos + 8]
            payload_start = pos + 8
            payload_end = payload_start + length
            if payload_end + 4 > len(data):
                errors.append(f"icons/icon{size}.png has truncated chunk {ctype!r}")
                break
            if ctype == b"IHDR" and length >= 8:
                w, h = struct.unpack(">II", data[payload_start : payload_start + 8])
                saw_ihdr = True
                if w != size or h != size:
                    errors.append(f"icons/icon{size}.png dimensions {w}x{h} != {size}x{size}")
            if ctype in FORBIDDEN_PNG_CHUNKS:
                errors.append(f"icons/icon{size}.png contains metadata chunk {ctype.decode('ascii', 'replace')}")
            pos = payload_end + 4
            if ctype == b"IEND":
                break
        if not saw_ihdr:
            errors.append(f"icons/icon{size}.png missing IHDR chunk")


def audit_attribution(root: pathlib.Path, errors: list[str]) -> None:
    for rel in ATTRIBUTION_REQUIRED_FILES:
        file_path = root / rel
        if not file_path.is_file():
            errors.append(f"Missing required attribution file: {rel}")
            continue
        text = file_path.read_text(encoding="utf-8")
        if REQUIRED_MAINTAINER not in text:
            errors.append(f"Missing neutral maintainer attribution '{REQUIRED_MAINTAINER}' in {rel}")


def scan_text_for_leaks(
    label: str,
    text: str,
    local_usernames: set[str],
    errors: list[str],
    *,
    enforce_runtime_url_allowlist: bool = False,
) -> None:
    for email in sorted(set(EMAIL_RE.findall(text))):
        if email.lower() not in ALLOWED_EMAILS:
            errors.append(f"Unauthorized email found in {label}")

    sanitized_lower = text.lower()
    for allowed_email in ALLOWED_EMAILS:
        sanitized_lower = sanitized_lower.replace(allowed_email, "")
    for uname in local_usernames:
        if uname.lower() in sanitized_lower:
            errors.append(f"Local OS username leaked in {label}")

    matched_hashes: set[str] = set()
    for token in extract_candidate_tokens(text):
        digest_prefix = hashlib.sha256(token.encode("utf-8")).hexdigest()[:24]
        if digest_prefix in FORBIDDEN_PII_TOKEN_HASH_PREFIXES:
            matched_hashes.add(digest_prefix)
    for digest_prefix in sorted(matched_hashes):
        errors.append(f"Forbidden PII token hash prefix {digest_prefix} matched in {label}")

    for rule_name, pattern in LEAK_RULES:
        if pattern.search(text):
            errors.append(f"{rule_name} matched in {label}")

    if enforce_runtime_url_allowlist:
        for url in URL_RE.findall(text):
            if url not in ALLOWED_RUNTIME_URLS:
                errors.append(f"Unallowlisted runtime URL '{url}' found in {label}")


def audit_workspace_files(root: pathlib.Path, local_usernames: set[str], errors: list[str]) -> None:
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(root)
        if rel.parts[0] in {"dist", ".git", "node_modules"}:
            continue
        if path.name == ".DS_Store":
            errors.append(f"Forbidden stray file found: {rel}")
            continue
        size = path.stat().st_size
        if size >= MAX_GITHUB_FILE_BYTES:
            errors.append(f"File exceeds 50 MiB GitHub warning limit: {rel} ({size} bytes)")
        if path.suffix.lower() in TEXT_SUFFIXES and path.suffix.lower() != ".png":
            try:
                text = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            scan_text_for_leaks(rel.as_posix(), text, local_usernames, errors)


def audit_github_hygiene(root: pathlib.Path, local_usernames: set[str], errors: list[str]) -> None:
    gitignore_path = root / ".gitignore"
    if not gitignore_path.is_file():
        errors.append("Missing required .gitignore file for GitHub repository hygiene")
    else:
        ignore_text = gitignore_path.read_text(encoding="utf-8")
        for required_entry in ("/dist/", "/node_modules/", ".DS_Store", ".env"):
            if required_entry not in ignore_text:
                errors.append(f".gitignore missing required entry '{required_entry}'")

    if not (root / ".git").is_dir():
        return

    ls_proc = subprocess.run(
        ["git", "-C", str(root), "ls-files"],
        capture_output=True,
        text=True,
        check=False,
    )
    if ls_proc.returncode != 0:
        errors.append(f"git ls-files failed: {ls_proc.stderr.strip()}")
    else:
        for rel in ls_proc.stdout.splitlines():
            p = pathlib.Path(rel)
            if rel.startswith(("dist/", "node_modules/", ".venv/")):
                errors.append(f"Build/dependency artifact tracked in Git: {rel}")
            if p.name == ".DS_Store" or p.name == ".env" or p.name.startswith(".env."):
                errors.append(f"Forbidden local/secret file tracked in Git: {rel}")
            if rel.endswith((".zip", ".crx", ".pem", ".key")):
                errors.append(f"Forbidden archive or key tracked in Git: {rel}")

    meta_proc = subprocess.run(
        ["git", "-C", str(root), "log", "--all", "--format=%an%x09%ae%x09%cn%x09%ce"],
        capture_output=True,
        text=True,
        check=False,
    )
    if meta_proc.returncode == 0:
        for line in meta_proc.stdout.splitlines():
            parts = line.split("\t")
            if len(parts) != 4:
                continue
            an, ae, cn, ce = (part.strip() for part in parts)
            if an != EXPECTED_GIT_AUTHOR or cn != EXPECTED_GIT_AUTHOR:
                errors.append(f"Unexpected Git commit author/committer name (expected '{EXPECTED_GIT_AUTHOR}')")
            if ae != EXPECTED_GIT_EMAIL or ce != EXPECTED_GIT_EMAIL:
                errors.append(f"Unexpected Git commit email (expected '{EXPECTED_GIT_EMAIL}')")

    hist_proc = subprocess.run(
        ["git", "-C", str(root), "log", "--all", "--format=%an <%ae> | %cn <%ce> | %B", "-p"],
        capture_output=True,
        text=True,
        errors="replace",
        check=False,
    )
    if hist_proc.returncode == 0 and hist_proc.stdout:
        scan_text_for_leaks("git-history", hist_proc.stdout, local_usernames, errors)

    tag_proc = subprocess.run(
        [
            "git",
            "-C",
            str(root),
            "for-each-ref",
            "refs/tags",
            "--format=%(taggername)%x09%(taggeremail)%x09%(contents)",
        ],
        capture_output=True,
        text=True,
        errors="replace",
        check=False,
    )
    if tag_proc.returncode == 0 and tag_proc.stdout.strip():
        for line in tag_proc.stdout.splitlines():
            parts = line.split("\t", 2)
            if len(parts) >= 2:
                tagger_name = parts[0].strip()
                tagger_email = parts[1].strip().strip("<>")
                if tagger_name and tagger_name != EXPECTED_GIT_AUTHOR:
                    errors.append(f"Unexpected Git tagger name (expected '{EXPECTED_GIT_AUTHOR}')")
                if tagger_email and tagger_email != EXPECTED_GIT_EMAIL:
                    errors.append(f"Unexpected Git tagger email (expected '{EXPECTED_GIT_EMAIL}')")
        scan_text_for_leaks("git-tags", tag_proc.stdout, local_usernames, errors)


def build_and_verify_zip(
    root: pathlib.Path,
    version: str,
    local_usernames: set[str],
    errors: list[str],
) -> tuple[pathlib.Path | None, str]:
    dist_dir = root / "dist"
    dist_dir.mkdir(parents=True, exist_ok=True)
    zip_path = dist_dir / f"outrohome-{version}.zip"

    for rel in RUNTIME_FILES:
        if not (root / rel).is_file():
            errors.append(f"Missing runtime file for package: {rel}")
    if errors:
        return None, ""

    with zipfile.ZipFile(zip_path, "w") as zf:
        for rel in RUNTIME_FILES:
            info = zipfile.ZipInfo(filename=rel, date_time=DETERMINISTIC_ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, (root / rel).read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)

    zip_bytes = zip_path.read_bytes()
    zip_size = len(zip_bytes)
    if zip_size <= 0 or zip_size >= MAX_CWS_ZIP_BYTES:
        errors.append(f"Zip size {zip_size} outside valid CWS range")

    sha256_hex = hashlib.sha256(zip_bytes).hexdigest()
    checksum_path = dist_dir / "SHA256SUMS.txt"
    checksum_path.write_text(f"{sha256_hex}  {zip_path.name}\n", encoding="utf-8")

    with zipfile.ZipFile(zip_path, "r") as zf:
        bad_member = zf.testzip()
        if bad_member is not None:
            errors.append(f"Corrupted zip entry: {bad_member}")
        names = tuple(zf.namelist())
        if set(names) != set(RUNTIME_FILES) or len(names) != len(RUNTIME_FILES):
            errors.append(f"Zip entries mismatch: got {names!r}")
        for info in zf.infolist():
            if info.date_time != DETERMINISTIC_ZIP_TIME:
                errors.append(f"Zip entry {info.filename} leaked non-deterministic timestamp {info.date_time}")
            if not info.filename.endswith(".png"):
                content = zf.read(info.filename).decode("utf-8")
                scan_text_for_leaks(
                    f"zip:{info.filename}",
                    content,
                    local_usernames,
                    errors,
                    enforce_runtime_url_allowlist=True,
                )

    return zip_path, sha256_hex


def main() -> int:
    root = pathlib.Path(__file__).resolve().parent.parent
    local_usernames = collect_local_usernames()
    errors: list[str] = []

    manifest = audit_manifest(root, errors)
    audit_png_icons(root, errors)
    audit_attribution(root, errors)
    audit_workspace_files(root, local_usernames, errors)
    audit_github_hygiene(root, local_usernames, errors)

    version = str(manifest.get("version") or "0.1.0")
    zip_path, sha256_hex = build_and_verify_zip(root, version, local_usernames, errors)

    if errors:
        print("AUDIT FAILED:")
        for err in errors:
            print(f"  - {err}")
        return 1

    zip_size = zip_path.stat().st_size if zip_path else 0
    print("ALL ZERO-PII, COMPLIANCE, CSP, ATTRIBUTION, PNG, MANIFEST, GIT-HISTORY, AND URL-ALLOWLIST CHECKS PASSED.")
    print(f"Package: {zip_path.relative_to(root)} ({zip_size} bytes, {len(RUNTIME_FILES)} files)")
    print(f"SHA-256: {sha256_hex} (written to dist/SHA256SUMS.txt)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
