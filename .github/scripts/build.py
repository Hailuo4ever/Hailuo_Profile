"""Validate the static homepage and stage its GitHub Actions artifact."""

import argparse
import json
import re
import shutil
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
PAGES = ("index.html", "404.html")
FILES = (*PAGES, "robots.txt", "favicon.svg")
FOLDERS = ("assets", "css", "js")


def public_files(path):
    if path.is_symlink() or (hasattr(path, "is_junction") and path.is_junction()):
        raise ValueError(f"Unexpected link: {path}")
    if path.name.startswith(".") or "\\" in path.name or path.suffix.lower() in {".pem", ".key", ".map"}:
        raise ValueError(f"Unexpected public path: {path}")
    if path.is_dir():
        for child in sorted(path.iterdir()):
            yield from public_files(child)
    elif path.is_file():
        with path.open("rb") as stream:
            header = stream.read(64)
        if not header or header.startswith(b"version https://git-lfs.github.com/spec/v1"):
            raise ValueError(f"Empty file or unresolved Git LFS pointer: {path}")
        yield path
    else:
        raise ValueError(f"Expected a regular file: {path}")


class PageAssets(HTMLParser):
    def __init__(self, page, paths):
        super().__init__()
        self.page = page
        self.paths = paths

    def handle_starttag(self, tag, attrs):
        for attribute, value in attrs:
            if not value or not (attribute in {"src", "poster", "data-src"}
                                 or attribute.startswith("data-src-")
                                 or (tag == "link" and attribute == "href")):
                continue
            ensure_asset(self.page, value, self.paths)


def ensure_asset(page, value, paths):
    url = urlsplit(urljoin("/" + page, value))
    if not url.scheme and not url.netloc and unquote(url.path).lstrip("/") not in paths:
        raise ValueError(f"Missing asset in {page}: {value}")


def stage(root, sha, output):
    if not re.fullmatch("[0-9a-f]{40}", sha):
        raise ValueError("Expected a full Git commit SHA")
    for name in FILES:
        if not (root / name).is_file():
            raise ValueError(f"Missing profile file: {name}")
    for name in FOLDERS:
        if not (root / name).is_dir():
            raise ValueError(f"Missing profile directory: {name}")
    paths = {file.relative_to(root).as_posix(): file
             for name in FILES + FOLDERS for file in public_files(root / name)}
    for page in PAGES:
        html = paths[page].read_text(encoding="utf-8")
        if "</body>" not in html:
            raise ValueError(f"Missing </body> required for the ICP footer in {page}")
        parser = PageAssets(page, paths)
        parser.feed(html)
        parser.close()
    for name, path in paths.items():
        if path.suffix == ".css":
            for value in re.findall(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", path.read_text(encoding="utf-8")):
                ensure_asset(name, value.strip(), paths)

    # A fresh directory keeps stale files from previous builds out of the archive.
    output.mkdir(parents=True, exist_ok=False)
    for name, path in paths.items():
        dest = output / "profile" / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, dest)
    metadata = {"schema": 1, "site": "profile", "sha": sha}
    (output / "site.json").write_text(json.dumps(metadata) + "\n", encoding="utf-8")
    print(f"Staged {len(paths)} profile files for {sha}")


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("sha")
    args.add_argument("output", type=Path)
    options = args.parse_args()
    stage(ROOT, options.sha, options.output)
