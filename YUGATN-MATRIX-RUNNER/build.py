"""Build offline bundles for direct opening and GitHub Pages deployment."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "style.css").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{css}\n</style>")


def inline_script(match: re.Match[str]) -> str:
    filename = match.group(1)
    source = (ROOT / filename).read_text(encoding="utf-8")
    return f"<script>\n/* --- {filename} --- */\n{source}\n</script>"


html = re.sub(r'<script src="([^"]+)"></script>', inline_script, html)
(ROOT / "matrix-runner.html").write_text(html, encoding="utf-8")

# A GitHub Pages-ready folder: this single index.html has no external dependencies.
pages = ROOT / "github-pages"
pages.mkdir(exist_ok=True)
(pages / "index.html").write_text(html, encoding="utf-8")
print("Built matrix-runner.html and github-pages/index.html")
