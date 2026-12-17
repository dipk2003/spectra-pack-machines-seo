"""Correct the published brochure's confirmed address and uncertain catalogue units.

Requires PyMuPDF. Run from the repository root against the original catalogue.
No machine rating, certification, price or performance claim is inferred.
"""
from pathlib import Path
import hashlib
import json
import re
import fitz

path = Path('public/catalog/spectra-pack-machines-catalog.pdf')
original_sha = 'f99bcf61606756b2e7187873899073c7de16ba8621fc51c60da36c16b9b2f4a5'
if hashlib.sha256(path.read_bytes()).hexdigest() != original_sha:
    raise SystemExit('Expected original brochure bytes; refusing to revise a different file.')

doc = fitz.open(path)
navy = (34 / 255, 36 / 255, 68 / 255)
factory = ('Factory - Royal I.T. Industrial Estate, Ground Floor, Gala No-11, Saaghpada, '
           'Chinchoti, Kaman, Vasai East, Palghar, Maharashtra - 401208, India')
changes = []
for index, page in enumerate(doc):
    replacements = []
    for block in page.get_text('dict')['blocks']:
        for line in block.get('lines', []):
            text = ''.join(span['text'] for span in line['spans'])
            if 'Devdal' in text:
                rect = fitz.Rect(line['bbox'])
                replacements.append((rect, factory, 'factory address'))
            elif re.search(r'VOLTAGE.*\bKV\b', text, re.I):
                replacements.append((fitz.Rect(line['bbox']), 'Supply voltage: confirm approved drawing', 'unverified voltage unit'))
            elif 'Sealing Speed - 100 m/min' in text:
                replacements.append((fitz.Rect(line['bbox']), 'Sealing speed: confirm for this model', 'unverified sealing speed'))
    for rect, _, _ in replacements:
        page.add_redact_annot(rect, fill=False)
    if replacements:
        # Preserve photographs, backgrounds, linework and all unrelated text.
        page.apply_redactions(images=0, graphics=0)
    for rect, text, kind in replacements:
        if kind == 'factory address':
            box = fitz.Rect(161, 112.8, 592.5, 130.5) if index == 0 else fitz.Rect(37.3, 456.4, 575.5, 482)
            size = 7 if index == 0 else 9
            remaining = page.insert_textbox(box, text, fontsize=size, fontname='hebo', color=navy, lineheight=1.05)
            if remaining < 0:
                raise ValueError(f'Address overflow on page {index + 1}')
            page.insert_link({'kind': fitz.LINK_URI, 'from': box, 'uri': 'https://www.google.com/maps?cid=3042397258996185785'})
        else:
            size = 10 if kind == 'unverified sealing speed' else 9.2
            page.insert_text((rect.x0, rect.y1 - 2.5), text, fontsize=size, fontname='hebo', color=navy)
        changes.append({'page': index + 1, 'correction': kind})

# Let brochure readers open the exact existing model details and current quotations.
models = {
    1: [('SPAWSST-201', 'automatic-web-sealer-with-shrink-tunnel-bottles'),
        ('SPSAWST-203', 'semi-automatic-web-sealer-with-shrink-tunnel-bottles')],
    2: [('SPAWST-202', 'automatic-web-sealer-with-shrink-tunnel-box'),
        ('SPSAWST-', 'semi-automatic-web-sealer-with-shrink-tunnel')],
}
for index, links in models.items():
    for token, slug in links:
        matches = doc[index].search_for(token)
        if not matches:
            raise ValueError(f'Model not found: {token}')
        for rect in matches:
            doc[index].insert_link({'kind': fitz.LINK_URI, 'from': rect, 'uri': f'https://spectrapackmachines.com/products/{slug}'})

metadata = dict(doc.metadata)
metadata.update(title='Packaging Machine Catalogue | Spectra Pack Machines',
                author='Spectra Pack Machines',
                subject='Catalogue revised 17 December 2026: Chinchoti factory directions and configuration confirmation',
                keywords='Spectra Pack Machines, web sealer, shrink tunnel, Chinchoti, Vasai',
                modDate="D:20261217000000+05'30'")
doc.set_metadata(metadata)
output = path.with_suffix('.revised.pdf')
doc.save(output, garbage=4, deflate=True)
doc.close()
revised = fitz.open(output)
text = '\n'.join(page.get_text() for page in revised)
assert len(revised) == 9
assert 'Devdal' not in text and 'Sr No 69/21' not in text
assert text.count('Chinchoti') == 2
assert not re.search(r'VOLTAGE.*\bKV\b', text, re.I)
assert 'Sealing Speed - 100 m/min' not in text
assert 'VOLTAGE- 3 Phase 440 V' in text
assert len(changes) == 6
revised.close()
output.replace(path)
print(json.dumps({'pages': 9, 'corrections': changes, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'bytes': path.stat().st_size}))
