"""Check that the APK contains exactly the staged runtime assets, byte for byte."""
from pathlib import Path
import hashlib
import re
import zipfile

root = Path(__file__).resolve().parents[1]
staged = root / '.tmp/android/web-assets'
apk = root / '.tmp/android/IF-0.4.1-test.apk'
expected = {path.relative_to(staged).as_posix(): path for path in staged.rglob('*') if path.is_file()}
assert expected, 'No runtime assets were staged'
with zipfile.ZipFile(apk) as package:
    actual = {name.removeprefix('assets/') for name in package.namelist() if name.startswith('assets/') and not name.endswith('/')}
    assert actual == set(expected), 'APK asset list differs from the staged runtime files'
    for name, source in expected.items():
        assert package.read('assets/' + name) == source.read_bytes(), f'Outdated APK asset: {name}'
        assert source.read_bytes() == (root / name).read_bytes(), f'Staged asset differs from current source: {name}'
        assert not name.endswith(('.md', '.py', '.ps1')), f'Non-runtime source packaged: {name}'
        assert not any(part.startswith('.') for part in Path(name).parts), f'Hidden data packaged: {name}'
    for name in ('index.html', 'our-profiles.js', 'group-composer.js', 'group-chat.js', 'sticker-catalog.js', 'sticker-picker.js', 'chat-tools.js', 'chat-tool-protocol.js', 'assets/sticker-tool.json', 'avatar-images.js', 'profiles.css', 'quote-player.js', 'assets/profile/avatar-yueyue.png',
                 'assets/profile/avatar-yan.png', 'assets/album/silk-album.glb', 'assets/mint-room-soft-v6.png'):
        assert name in actual, f'Missing core asset: {name}'
    html = package.read('assets/index.html').decode('utf-8')
    for reference in re.findall(r'(?:src|href)="([^"#:]+)"', html):
        assert reference in actual, f'Missing entry-point dependency: {reference}'
print(f'APK runtime assets verified: {len(expected)} files')
print(f'Size: {apk.stat().st_size} bytes')
print(f'SHA256: {hashlib.sha256(apk.read_bytes()).hexdigest()}')
