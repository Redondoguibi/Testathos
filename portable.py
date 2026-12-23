"""Bundle the local game, licenses and fonts in a single offline HTML file."""
from base64 import b64encode
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text()
css = (root / "style.css").read_text()
css = css.replace("capa.webp", "data:image/webp;base64," + b64encode((root / "capa.webp").read_bytes()).decode())
for font in (root / "vendor").glob("*.woff2"):
    url = "data:font/woff2;base64," + b64encode(font.read_bytes()).decode()
    css = css.replace("vendor/" + font.name, url)
html = html.replace('<link rel="stylesheet" href="style.css" />', f"<style>{css}</style>")
for name in ("vendor/three.min.js","soundscape.js","immersion.js", "effects.js","dungeons.js","landmarks.js","frontier.js","realms.js","atlas.js","tales.js", "crossroads.js", "menu.js"):
    source = (root / name).read_text().replace("</script>", "<\\/script>")
    html = html.replace(f'<script src="{name}"></script>', f"<script>{source}</script>")
for name in ("LICENSE", "cinzel.txt", "inter.txt"):
    html += "\n<!--\n" + (root / "vendor" / name).read_text() + "\n-->\n"
game = (root / "game.js").read_text().replace("</script>", "<\\/script>")
html = html.replace("</body>", f'<script id="bundle" type="text/plain">{game}</script></body>')
assert "vendor/" not in html and "style.css" not in html
Path(sys.argv[1] if len(sys.argv) > 1 else "Eldora.html").write_text(html)
