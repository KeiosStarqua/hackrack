"""Refresh the active HackRack model from the SolidCraft project."""
import datetime
import hashlib
import json
import os
import struct
import subprocess
import xml.etree.ElementTree as ET
import zipfile
import shutil
from pathlib import Path

web = Path(__file__).resolve().parents[1]
# Classic is archived under public/hackrack.* with its own metadata.
# The repository root now mirrors the active multi-body model.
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
validation = json.loads((exports / 'reports/validation_report.json').read_text())['summary']
if validation['failed']:
    raise ValueError(f"validation failed: {validation}")
revision = hashlib.sha256(stl).hexdigest()[:8]
version = os.environ.get('HACKRACK_VERSION', '').strip()
if not version:
    try:
        version = subprocess.check_output(
            ['git', 'describe', '--tags', '--always'],
            cwd=web.parent, text=True, stderr=subprocess.DEVNULL,
        ).strip()
    except (OSError, subprocess.CalledProcessError):
        version = revision
metadata = {
    'units': doc['units'],
    'parameters': {p['name']: p['expr'] for p in doc['params'] if not p['model']},
    'bodies': [g['name'] for g in groups],
    'groups': groups,
    'revision': revision,
    'version': version,
    'buildDate': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'validation': validation,
    'files': {},
}
for ext, path in files.items():
    shutil.copyfile(path, web / 'public' / path.name)
    metadata['files'][ext] = {'url': '/' + path.name, 'bytes': path.stat().st_size}

(web / 'src/data/rack.json').write_text(json.dumps(metadata, indent=2) + '\n')
