"""将共用 C# 导出的 JS、原始图片、字体与音轨内嵌。构建后禁止额外请求。"""
import base64, html as markup, json, zipfile
from pathlib import Path
root=Path('Assets/Resources')
def uri(p,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
images={p.stem:uri(p,'image/png') for p in sorted((root/'Art').glob('*.png'))}
assert len(images)==6
data='const images='+json.dumps(images)+',parts='+(root/'Parts.json').read_text()+';'
script=Path('Build/game.js').read_text()+data+Path('Preview/browser.js').read_text()
assert '</script' not in script.lower()
font=uri(root/'Silk.otf','font/otf')
music=uri(root/'Audio/Moon.mp3','audio/mpeg')
html="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>裁月 · 乌衣巷 | 浏览器原型 · Unity 尚未验证</title>
<style>@font-face{font-family:Silk;src:url(FONT)}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse,#152e42,#030916);height:100vh;height:100dvh;overflow:hidden;display:grid;place-items:center;grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,1fr);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
canvas{aspect-ratio:420/744;max-width:100%;max-height:100%;width:auto;height:auto;touch-action:none;user-select:none;box-shadow:0 0 60px #0009;cursor:pointer}
aside{position:fixed;left:10px;bottom:8px;color:#aab5c7;font:12px sans-serif}
@media(max-aspect-ratio:11/10){aside{display:none}}</style>
<canvas width="840" height="1488" aria-label="裁月。方向键移动，Shift 慢移，按住 X 拉线，P 暂停"></canvas>
<aside>浏览器原型 · Unity 尚未验证</aside><audio loop preload="auto" src="SONG"></audio>
<script>'use strict';
""".replace('FONT',font).replace('SONG',music)+script+'</script></html>'
dest=Path('Build/SilkEclipse.html')
license_text=markup.escape(Path("Documentation/FontLicense.txt").read_text()).replace("http:", "http&#58;")
dest.write_text(html.replace("</html>", '<template id="font-license">'+license_text+'</template></html>'))
print(dest,dest.stat().st_size)
with zipfile.ZipFile('Build/SilkEclipse-Unity.zip','w',zipfile.ZIP_DEFLATED) as z:
    for d in ['Assets','ProjectSettings','Packages','Documentation','Tools','Preview','README.md','global.json','.gitignore']:
        for p in ([Path(d)] if Path(d).is_file() else sorted(Path(d).rglob('*'))):
            if p.is_file() and not set(p.parts).intersection(['obj','bin','__pycache__']):
                z.write(p,'SilkEclipse/'+str(p))
