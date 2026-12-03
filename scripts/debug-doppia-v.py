from pathlib import Path
import re, subprocess
src = Path('giochi/doppia-v.html').read_text(encoding='utf-8')
out = Path('scripts/doppia-v-debug')
out.mkdir(parents=True, exist_ok=True)
scripts = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', src, re.I)
report = [f'html_chars={len(src)}', f'inline_scripts={len(scripts)}']
for i, js in enumerate(scripts):
    p = out / f'inline-{i}.js'
    p.write_text(js, encoding='utf-8')
    r = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
    report += [f'node_check_{i}={r.returncode}', r.stdout, r.stderr]
main = max(scripts, key=len) if scripts else ''
size = 12000
for i in range(0, len(main), size):
    (out / f'chunk-{i//size:02d}.txt').write_text(main[i:i+size], encoding='utf-8')
for i in range(0, len(src), size):
    (out / f'html-{i//size:02d}.txt').write_text(src[i:i+size], encoding='utf-8')
report.append('three_apis=' + ','.join(sorted(set(re.findall(r'THREE\.([A-Za-z0-9_]+)', main)))))
(out / 'report.txt').write_text('\n'.join(report), encoding='utf-8')
