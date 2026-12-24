"""Genera app/src/main/assets/index.html a partir de la app web y el módulo Android."""
import pathlib, subprocess, sys
subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent / "build_i18n.py")], check=True)
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "web/Race_Engineer_25.html").read_text(encoding="utf-8")
import base64
mus = "window.RE25_MUSIC=\"" + base64.b64encode((root / "web/media/music.mp3").read_bytes()).decode() + "\";"
js = mus + "</script><script>" + (root / "web/edges_builtin.js").read_text(encoding="utf-8") + "</script><script>" + (root / "web/android.js").read_text(encoding="utf-8") + "</script><script>" + (root / "web/analysis.js").read_text(encoding="utf-8") + "</script><script>" + (root / "web/i18n_en.js").read_text(encoding="utf-8") + "</script><script>" + (root / "web/i18n.js").read_text(encoding="utf-8") + "</script><script>" + (root / "web/fx.js").read_text(encoding="utf-8")
for a, b in [("const dl=", "let dl="), ("const hud=", "let hud=")]:
    assert html.count(a) == 1, a
    html = html.replace(a, b)
i = html.rindex("</body>") if "</body>" in html else len(html)
html = html[:i] + "<script>" + js + "</script>" + html[i:]
out = root / "app/src/main/assets/index.html"
out.write_text(html, encoding="utf-8")
print("ok", out, len(html))
