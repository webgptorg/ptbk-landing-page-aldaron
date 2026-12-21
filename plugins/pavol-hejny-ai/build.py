"""Run python3 plugins/pavol-hejny-ai/build.py from the repository root."""
import hashlib
import json
from pathlib import Path
import re
import struct
import zipfile

src = Path(__file__).resolve().parent
repo = src.parents[1]
skill = 'skills/consult-pavol/SKILL.md'
icon = 'assets/pavol-hejny.png'
files = {p: (src / p).read_bytes() for p in ['plugin.json', 'mcp.json', 'README.md', skill]}
files[icon] = (repo / 'public/people/pavol-hejny-transparent-square.png').read_bytes()
p = json.loads(files['plugin.json'])
m = json.loads(files['mcp.json'])['mcpServers']['pavol-avatar']
ui = p['extensions']['com.openai']['interface']
assert p['name'] == src.name and re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', p['version'])
assert ui['developerName'] == 'AI Web s.r.o.'
assert m['url'] == 'https://www.pavolhejny.com/api/pavol-avatar/mcp'
assert m['extensions']['com.openai']['auth']['type'] == 'mixed'
assert not m.get('headers')
assert files[skill].startswith(b'---\nname: consult-pavol\n')
assert all(word in files[skill] for word in [b'Lite', b'Free', b'Full', b'consult_pavol'])
assert all(ui[k] == './' + icon for k in ('logo', 'logoDark', 'composerIcon', 'composerIconDark'))
w, h = struct.unpack('>II', files[icon][16:24])
assert files[icon].startswith(b'\x89PNG\r\n\x1a\n') and 48 <= w == h <= 4096
assert all(b'chatgpt.com/plugins/plugins_' not in data for data in files.values())
out = repo / 'dist' / (src.name + '-' + p['version'] + '.zip')
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, 'w') as archive:
    for name, data in sorted(files.items()):
        entry = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, data)
with zipfile.ZipFile(out) as archive:
    assert archive.testzip() is None and set(archive.namelist()) == set(files)
print(hashlib.sha256(out.read_bytes()).hexdigest(), out.name)
