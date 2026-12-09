#!/usr/bin/env python3
"""Verify and import only the approved logo image files from a local ZIP."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import zipfile

DIGEST = '718cd0ebe17efb2630cdc59435c2db593fe6713f66d10e5f85123803cb318496'
COUNTS = [9,20,6,9,9,1,1,1,1,1,16,1,1,1,1,1,1,1,1,1,1]
EXPECTED = sorted(f'logos/images/s{i:02d}-{suffix}.webp'
                  for i,n in enumerate(COUNTS,1)
                  for suffix in ['source', *(f'{j:02d}' for j in range(1,n+1))])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive', type=Path)
    p.add_argument('--apply', action='store_true', help='write missing assets; default is verify-only')
    args = p.parse_args()
    root = Path(subprocess.check_output(['git','rev-parse','--show-toplevel'], text=True).strip())
    branch = subprocess.check_output(['git','branch','--show-current'], cwd=root, text=True).strip()
    if branch != 'community-logo-gallery':
        raise SystemExit('Refusing to import outside community-logo-gallery branch')
    if len(EXPECTED) != 105:
        raise SystemExit('Invalid approved inventory')
    data = {}
    with zipfile.ZipFile(args.archive) as z:
        infos = [i for i in z.infolist() if i.filename.startswith('logos/images/')]
        if sorted(i.filename for i in infos) != EXPECTED:
            raise SystemExit('ZIP image inventory mismatch')
        for i in infos:
            if not 12 <= i.file_size <= 1024*1024:
                raise SystemExit(f'Invalid image size: {i.filename}')
            b = z.read(i)
            if b[:4] != b'RIFF' or b[8:12] != b'WEBP' or int.from_bytes(b[4:8],'little')+8 != len(b):
                raise SystemExit(f'Invalid WebP: {i.filename}')
            data[i.filename] = b
    sha = hashlib.sha256(''.join(f'{n} {hashlib.sha256(data[n]).hexdigest()}\n' for n in EXPECTED).encode()).hexdigest()
    if sha != DIGEST:
        raise SystemExit('Approved gallery digest mismatch')
    missing = []
    for name in EXPECTED:
        target = root / name
        for part in (root/'logos',root/'logos/images',target):
            if part.is_symlink():
                raise SystemExit(f'Refusing symlink: {part}')
        if target.exists():
            if not target.is_file() or target.read_bytes() != data[name]:
                raise SystemExit(f'Refusing to overwrite different file: {name}')
        else:
            missing.append(name)
    if args.apply:
        (root/'logos/images').mkdir(parents=True, exist_ok=True)
        for name in missing:
            with (root/name).open('xb') as out:
                out.write(data[name])
    print(f'GALLERY_IMPORT_OK files={len(data)} missing={len(missing)} written={len(missing) if args.apply else 0} digest={sha}')
    print('No Git commit or push performed. Review and commit the images separately.')


if __name__ == '__main__':
    main()
