#!/usr/bin/env python3
"""Isolated regression checks for MomBot release numbering; never touches live scripts."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

with tempfile.TemporaryDirectory(prefix='mombot-version-test-') as temporary:
    root = Path(temporary)
    source = root / 'source'; source.mkdir()
    original = Path(__file__).resolve().parent
    shutil.copy2(original / 'version.py', root / 'version.py')
    shutil.copy2(original / 'source/mombot.ts', source / 'mombot.ts')
    shutil.copy2(original / 'source/mombot-version.json', source / 'mombot-version.json')
    checks = 0
    def run(*args, okay=True):
        global checks
        result = subprocess.run([sys.executable, str(root / 'version.py'), *args], capture_output=True, text=True)
        assert (result.returncode == 0) == okay, result.stderr
        checks += 1
        return result.stdout.strip()
    assert run('--set', '5.0.2') == '5.0.2'
    assert run('--check') == '5.0.2'
    assert run('--bump') == '5.0.3'
    assert run('--bump') == '5.0.4'
    before = (source / 'mombot.ts').read_text()
    assert 'setvar $bot~minor_version "0.4"' in before
    assert '"scripts/mombot5_0.1.cfg"' in before
    assert run('--stamp') == '5.0.4'
    assert run() == '5.0.4'
    assert (source / 'mombot.ts').read_text() == before
    for bad in ('5.0', '5.0.2.1', '05.0.2', '5.-1.2', '5.0.beta', '５.0.2', '5.0.2147483648'):
        run('--set', bad, okay=False)
        assert (source / 'mombot.ts').read_text() == before
        assert json.loads((source / 'mombot-version.json').read_text())['version'] == '5.0.4'
    (source / 'mombot.ts').write_text(before.replace('setvar $bot~minor_version "0.4"', 'setvar $bot~minor_version "0.0"'))
    run('--check', okay=False)
    assert run('--stamp') == '5.0.4'
    assert run('--check') == '5.0.4'
    assert run('--set', '6.2.9') == '6.2.9'
    assert run('--bump') == '6.2.10'
    manifest = (source / 'mombot-version.json').read_bytes()
    (source / 'mombot.ts').write_text('halt\n')
    run('--bump', okay=False)
    assert (source / 'mombot-version.json').read_bytes() == manifest
    print(f'PASS: {checks} isolated release-version, bump, mismatch and validation checks.')
