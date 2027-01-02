"""只打包入口和入口实际引用的运行文件，解压到新目录复核。"""
import re
import tempfile
import zipfile
from pathlib import Path

root = Path('dist')
index = root / 'index.html'
html = index.read_text(encoding='utf-8')
refs = re.findall(r'(?:src|href)="([^"]+)"', html)
files = {'index.html'}
for ref in refs:
    if ref.startswith('data:'):
        continue
    if not re.fullmatch(r'\./assets/[\w.-]+\.(js|css)', ref):
        raise ValueError(f'不支持的入口路径 {ref}')
    files.add(ref[2:])
# 背景由 Vite 在入口脚本中按相对路径寻址，保留白名单和全目录一致性校验。
scripts = [root / name for name in files if name.endswith('.js')]
images = set()
for script in scripts:
    images.update(re.findall(r'station-night-[\w-]+\.png', script.read_text(encoding='utf-8')))
if len(images) != 1:
    raise ValueError('缺少首页背景或引用不唯一')
files.update('assets/' + image for image in images)
if len(files) < 3 or files != {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}:
    raise ValueError('构建文件与当前单入口资源清单不一致')
target = Path('release/wakuang-mvp-h5.zip')
target.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED) as package:
    for name in sorted(files):
        file = root / name
        if file.resolve() != file.absolute():
            raise ValueError('不允许符号链接')
        package.writestr(zipfile.ZipInfo(name), file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(target) as package:
    if package.testzip() or set(package.namelist()) != files:
        raise ValueError('压缩包校验失败')
    package.extractall(tmp)
    for name in files:
        if (Path(tmp) / name).read_bytes() != (root / name).read_bytes():
            raise ValueError(name)
print(target, target.stat().st_size, sorted(files))
