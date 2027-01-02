"""核验交付包与 Unity 静态引用。编辑器导入及运行另由 unity.sh 检查。"""
import json
import re
import struct
import zipfile
from pathlib import Path

def guid(path):
    data = Path(str(path) + ".meta").read_text()
    return re.search(r"^guid: ([a-f0-9]{32})$", data, re.M)[1]

assets = [p for p in Path("Assets").rglob("*") if p.suffix != ".meta"]
assert len(set(map(guid, assets))) == len(assets), "有重复的资源 GUID"
for p in assets:
    if p.suffix in (".asmdef", ".json"):
        json.loads(p.read_text())
boot = Path("Assets/Scenes/Boot.unity")
assert guid("Assets/Scripts/View/SilkHost.cs") in boot.read_text()
assert guid(boot) in Path("ProjectSettings/EditorBuildSettings.asset").read_text()
root = Path("Assets/Resources")
for key, dimensions in [
    ("Battle", (1254, 1254)), ("Opening_2x3", (1350, 1165)), ("Defeat_1x2", (1254, 1254))
]:
    data = (root / "Art" / (key + ".png")).read_bytes()
    assert struct.unpack(">II", data[16:24]) == dimensions, key
for part in json.loads((root / "Parts.json").read_text())["pieces"]:
    assert part["x"] in (0, 627)
    assert len(part["p"]) % 2 == 0 and len(part["p"]) >= 6
    assert all(0 <= n <= 627 for n in part["p"])
html = Path("Build/SilkEclipse.html").read_text()
assert "http://" not in html and "https://" not in html
assert html.count("data:image/png;base64,") == 6 and "data:audio/mpeg;base64," in html
with zipfile.ZipFile("Build/SilkEclipse-Unity.zip") as archive:
    assert archive.testzip() is None
    for p in [*Path("Assets").rglob("*"), Path("Tools/Rules/Rules.csproj"),
              Path("ProjectSettings/ProjectVersion.txt"), Path("README.md"), Path("global.json"), Path("Packages/manifest.json")]:
        if not p.is_dir():
            assert archive.read("SilkEclipse/" + str(p)) == p.read_bytes(), p
    assert all(not {"Library", "bin", "obj", "Build", ".git"}.intersection(Path(f).parts)
               for f in archive.namelist())
print("静态核验通过，资源与目录共", len(assets), "项，入口、分图、离线内嵌及源码 ZIP 正常")
