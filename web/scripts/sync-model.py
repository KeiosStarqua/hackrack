"""Refresh the web publication from the three sibling SolidCraft exports."""
import hashlib
import json
import struct
import xml.etree.ElementTree as ET
import shutil
import zipfile
from pathlib import Path

web = Path(__file__).resolve().parents[1]
source = web.parent / 'hackrack.sc'
with zipfile.ZipFile(source) as archive:
    doc = json.loads(archive.read('document.json'))

metadata = {
    'units': doc['units'],
    'parameters': {p['name']: p['expr'] for p in doc['params'] if not p['model']},
    'bodies': [name for f in doc['features'] for name in f.get('body_names', [])],
    'files': {},
}
for extension in ['stl', 'step', '3mf', 'sc']:
    path = source.with_suffix('.' + extension)
    if path.exists():
        shutil.copyfile(path, web / 'public' / path.name)
        metadata['files'][extension] = {'url': '/' + path.name, 'bytes': path.stat().st_size}

(web / 'src/data/hackrack.json').write_text(json.dumps(metadata, indent=2) + '\n')

# The 3MF export preserves body identity, unlike STL. Validate the entire triangle
# stream before publishing ranges so mismatched revisions can never be combined.

slug = 'hackathon-medal-rack'
project = web.parent / slug
exports = project / 'output'
files = {ext: exports / ext / f'{slug}.{ext}' for ext in ('stl', 'step', '3mf')}
files['sc'] = project / 'models' / f'{slug}.sc'
with zipfile.ZipFile(files['sc']) as archive:
    doc = json.loads(archive.read('document.json'))
with zipfile.ZipFile(files['3mf']) as archive:
    package = ET.fromstring(archive.read('3D/3dmodel.model'))
report = json.loads((exports / 'reports/measure.json').read_text())
stl = files['stl'].read_bytes()
offset = 84
groups = []
for obj, body in zip(package.findall('.//{*}object'), report['bodies'], strict=True):
    name = obj.attrib['name']
    assert name == body['name']
    vertices = [[float(v.attrib[k]) for k in 'xyz'] for v in obj.findall('.//{*}vertex')]
    triangles = obj.findall('.//{*}triangle')
    for tri in triangles:
        coords = struct.unpack_from('<9f', stl, offset + 12)
        points = [x for k in ('v1','v2','v3') for x in vertices[int(tri.attrib[k])]]
        if max(abs(a-b) for a, b in zip(coords, points)) > .0001:
            raise ValueError('STL triangle order differs from 3MF')
        offset += 50
    groups.append({
        'name': name, 'triangles': len(triangles), 'closed': body['closed'],
        'volume': body['volume_mm3'], 'faces': body['faces'],
        'color': package.findall('.//{*}base')[int(obj.attrib['pindex'])].attrib['displaycolor'],
    })
assert offset == len(stl)
metadata = {
    'units': doc['units'],
    'parameters': {p['name']: p['expr'] for p in doc['params'] if not p['model']},
    'bodies': [g['name'] for g in groups],
    'groups': groups,
    'revision': hashlib.sha256(stl).hexdigest()[:8],
    'files': {},
}
for ext, path in files.items():
    shutil.copyfile(path, web / 'public' / path.name)
    metadata['files'][ext] = {'url': '/' + path.name, 'bytes': path.stat().st_size}

(web / 'src/data/rack.json').write_text(json.dumps(metadata, indent=2) + '\n')
