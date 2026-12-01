#!/usr/bin/env python3
"""Stamp the MomBot version.revision.update manifest and classic startup script."""
import argparse
import json
import os
from pathlib import Path
import tempfile

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / 'source/mombot-version.json'
STARTUP = ROOT / 'source/mombot.ts'

def parse(value):
    parts = value.split('.')
    if len(parts) != 3 or any(not p.isascii() or not p.isdigit() or str(int(p)) != p or int(p) > 2147483647 for p in parts):
        raise ValueError('Expected three nonnegative integers: version.revision.update')
    return tuple(map(int, parts))

def atomic(path, content):
    descriptor, temporary = tempfile.mkstemp(prefix='.' + path.name + '-', dir=path.parent)
    try:
        with os.fdopen(descriptor, 'w') as output:
            output.write(content)
        os.chmod(temporary, path.stat().st_mode & 0o777 if path.exists() else 0o644)
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)

def stamp(source, version):
    major, revision, update = parse(version)
    replacements = {'$bot~major_version': str(major), '$bot~minor_version': f'{revision}.{update}'}
    lines = source.splitlines(keepends=True)
    for variable, value in replacements.items():
        hits = [i for i, line in enumerate(lines) if line.strip().lower().startswith('setvar ' + variable + ' ')]
        if len(hits) != 1:
            raise ValueError('Expected one version declaration: ' + variable)
        lines[hits[0]] = f'setvar {variable} "{value}"\n'
    return ''.join(lines)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--set', metavar='VERSION', help='Set a release line explicitly')
    action.add_argument('--bump', action='store_true', help='Reserve the next published update number')
    action.add_argument('--check', action='store_true', help='Verify startup and manifest agree without writing')
    action.add_argument('--stamp', action='store_true', help='Stamp startup from manifest without incrementing')
    args = parser.parse_args()
    try:
        manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {'schemaVersion': 1, 'name': 'mombot', 'version': '5.0.2'}
        if manifest.get('schemaVersion') != 1 or manifest.get('name') != 'mombot':
            raise ValueError('Unsupported MomBot version manifest')
        current = manifest['version']; major, revision, update = parse(current)
        version = args.set or (f'{major}.{revision}.{update + 1}' if args.bump else current)
        parse(version)
        source = STARTUP.read_text()
        output = stamp(source, version)
        if args.check:
            if source != output or not MANIFEST.exists():
                raise ValueError('Startup version and manifest disagree; run version.py --stamp')
        elif args.set or args.bump or args.stamp:
            manifest['version'] = version
            # A failed stamp/check must not change either file.
            atomic(STARTUP, output)
            atomic(MANIFEST, json.dumps(manifest, indent=2) + '\n')
        print(version)
    except (ValueError, KeyError, TypeError, OSError) as error:
        parser.exit(1, str(error) + '\n')

if __name__ == '__main__':
    main()
