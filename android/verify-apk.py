"""Check that the APK contains exactly the staged runtime assets, byte for byte."""
from pathlib import Path
import hashlib
import json
import re
import zipfile

root = Path(__file__).resolve().parents[1]
import sys

audience = sys.argv[1] if len(sys.argv) > 1 else 'personal'
assert audience in ('personal', 'general'), 'Choose personal or general'
staged = root / f'.tmp/android/{audience}/web-assets-68'
apk = root / f'.tmp/android/IF-0.9.6-{audience}-test.apk'
expected = {path.relative_to(staged).as_posix(): path for path in staged.rglob('*') if path.is_file()}
assert expected, 'No runtime assets were staged'
with zipfile.ZipFile(apk) as package:
    actual = {name.removeprefix('assets/') for name in package.namelist() if name.startswith('assets/') and not name.endswith('/')}
    assert actual == set(expected), 'APK asset list differs from the staged runtime files'
    for name, source in expected.items():
        assert package.read('assets/' + name) == source.read_bytes(), f'Outdated APK asset: {name}'
        if name == 'edition-config.js':
            flag = 'true' if audience == 'personal' else 'false'
            expected_config = f'/* Generated audience configuration. */\nwindow.IFEdition = {{personal: {flag}}};\n'
            assert source.read_text(encoding='utf-8') == expected_config, 'Wrong audience configuration'
        elif name == 'licenses/THIRD_PARTY_NOTICES.md':
            assert source.read_bytes() == (root / 'android/THIRD_PARTY_NOTICES.md').read_bytes(), 'Outdated third-party notices'
        elif name == 'examples/wuxiang-presets.json' and audience == 'personal':
            assert source.read_bytes() == (root / '.local/wuxiang-presets.json').read_bytes(), 'Wrong Personal preset source'
        else:
            assert source.read_bytes() == (root / name).read_bytes(), f'Staged asset differs from current source: {name}'
        assert name == 'licenses/THIRD_PARTY_NOTICES.md' or not name.endswith(('.md', '.py', '.ps1')), f'Non-runtime source packaged: {name}'
        assert not any(part.startswith('.') for part in Path(name).parts), f'Hidden data packaged: {name}'
    for name in ('index.html', 'edition-config.js', 'credential-store.js', 'our-profiles.js', 'group-composer.js', 'group-chat.js', 'sticker-catalog.js', 'sticker-picker.js', 'chat-context.js', 'chat-tools.js', 'chat-tool-protocol.js', 'assets/sticker-tool.json', 'avatar-images.js', 'profiles.css', 'quote-player.js',
                 'assets/profile/default-user.svg', 'assets/profile/default-companion.svg', 'assets/profile/public-cover.jpg', 'assets/album/silk-album.glb', 'assets/mint-room-soft-v6.png'):
        assert name in actual, f'Missing core asset: {name}'
    private = {'assets/profile/avatar-yueyue.png', 'assets/profile/avatar-yan.png', 'assets/profile/rose-light.jpg', 'assets/profile/forest-mist.jpg',
               'assets/playtogether/assets/living-room/seated-handhold.png', 'assets/playtogether/assets/living-room/yan-poses.png',
               'assets/playtogether/assets/living-room/yu-poses-v1.png', 'assets/playtogether/assets/living-room/yueyue-poses-upright.png',
               'assets/playtogether/assets/bedroom/yueyue-yan-cuddle-preview.png'}
    if audience == 'personal':
        assert private <= actual, 'Personal edition lost original visual assets'
    else:
        assert not private & actual, 'Personal visual assets leaked into general edition'
        personal_presets = root / '.local/wuxiang-presets.json'
        if personal_presets.is_file():
            private_preset_data = personal_presets.read_bytes()
            assert all(private_preset_data != package.read('assets/' + name) for name in actual), 'Personal presets leaked into general edition'
        forbidden_hashes = {hashlib.sha256((root / name).read_bytes()).digest() for name in private}
        assert not any(hashlib.sha256(package.read('assets/' + name)).digest() in forbidden_hashes for name in actual), 'Renamed private visual leaked'
    html = package.read('assets/index.html').decode('utf-8')
    assert 'examples/wuxiang-presets.json' in actual, 'Missing starter presets'
    if audience == 'general':
        starter = json.loads(package.read('assets/examples/wuxiang-presets.json'))
        assert len(starter['books']) == 6, 'General needs six blank starter templates'
        assert all(not entry['content'].strip() for book in starter['books'] for entry in book['entries']), 'General starter templates contain prompt text'
    assert 'netease-builtin.js' not in html, 'Runtime still loads a built-in credential file'
    assets = {name: package.read('assets/' + name) for name in actual}
    for name in ('music-store.js', 'music-network.js', 'music-netease.js', 'music-netease-local.js', 'music-external.js',
                 'home-paging.js', 'appearance.js', 'music-providers.js', 'music-lyrics.js', 'music-player.js', 'music-connections.js', 'music-view.js',
                 'music-app.js', 'music.css', 'assets/icons/apple-music.png'):
        assert name in actual, f'Missing music asset: {name}'
    secrets_file = root / '.local/netease-builtin.json'
    if secrets_file.exists():
        builtin_key = json.loads(secrets_file.read_text(encoding='utf-8'))['privateKey']
        assert builtin_key not in html, 'Plaintext private key leaked into html'
        for name, data in assets.items():
            if name.endswith(('.js', '.css', '.html')):
                assert builtin_key.encode('utf-8') not in data, f'Plaintext private key packed in {name}'
                assert builtin_key.split('\n')[0][:40].encode('utf-8') not in data, f'Private key fragment packed in {name}'
    dex_files = [package.read(name) for name in package.namelist() if re.fullmatch(r'classes\d*\.dex', name)]
    for name in ('call-client.js', 'call-replies.js', 'call-runtime.js', 'scheduled-calls.js', 'music-playback.js', 'voice-models.js'):
        assert name in actual and name in html, f'Missing call/music entry: {name}'
    assert b'data-phone-settings' in assets['calls.js'] and b'startCall();' in assets['calls.js'], 'Missing Phone feedback entry'
    assert b'data-call-start' not in assets['calls.js'], 'Old second Call button packaged'
    assert 'licenses/THIRD_PARTY_NOTICES.md' in actual, 'Missing bundled third-party notices'
    for native in ('CallService', 'CallSession', 'CallModelBridge', 'NativeCallBridge', 'CallWebRtcVad',
                   'CallRingerService', 'CallInvitation', 'CallInvitationBridge', 'MusicPlaybackBridge', 'MusicPlaybackService'):
        marker = f'Lcom/yueyue/ifphone/{native};'.encode()
        assert any(marker in dex for dex in dex_files), f'Missing native voice/music component: {native}'
    assert any(b'Lkotlin/jvm/internal/Intrinsics;' in dex for dex in dex_files), 'Missing Kotlin runtime for VAD'
    for abi in ('arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'):
        assert f'lib/{abi}/libvad_jni.so' in package.namelist(), f'Missing VAD native ABI: {abi}'
    for name in ('action-icons.js', 'worldbook-controls.js', 'worldbook-app.js', 'worldbook-view.js',
                 'worldbook-interface.js', 'worldbook-interface-frame.js', 'worldbook.css',
                 'assets/icons/wuxiang.svg', 'assets/icons/world-setting-rays.svg',
                 'examples/wuxiang-interface.html', 'examples/wuxiang-presets.json'):
        assert name in actual, f'Missing Wuxiang runtime asset: {name}'
    for marker in (b'Lcom/yueyue/ifphone/WuxiangInterface;', b'IFAndroidWuxiang', b'IFWuxiangPage'):
        assert any(marker in dex for dex in dex_files), f'Missing native Wuxiang bridge: {marker.decode()}'
    for marker in (b'Lcom/yueyue/ifphone/MusicTransport;', b'Lcom/yueyue/ifphone/NetEaseSignIn;', b'IFAndroidMusic', b'IFMusicNativeResult'):
        assert any(marker in dex for dex in dex_files), f'Missing native music bridge: {marker.decode()}'
    for name in ('conversation-import.js', 'share-import.js', 'chat-choices.js', 'chat-choices.css',
                 'chat-components.js', 'chat-rich-text.js', 'chat-response-view.js', 'keyboard-viewport.js'):
        assert name in actual and name in html, f'Missing chat/import entry-point dependency: {name}'
    for marker in (b'Lcom/yueyue/ifphone/ShareImport;', b'IFAndroidShareImport',
                   b'Lcom/yueyue/ifphone/KeyboardLayout;', b'Lcom/yueyue/ifphone/InlineComponents;',
                   b'Lcom/yueyue/ifphone/ReplyService;', b'Lcom/yueyue/ifphone/ReplyNotifications;'):
        assert any(marker in dex for dex in dex_files), f'Missing native import/keyboard support: {marker.decode()}'
    for name in ('session-memory.js', 'notebook-store.js', 'notebook.js', 'collection-store.js', 'collection-dialog.js', 'notebook-categories.js', 'background-replies.js', 'music-waveform.js'):
        assert name in actual and name in html, f'Missing Notes/background/music dependency: {name}'
    for name in ('collection-manager.js', 'collection-archive.js', 'notebook-transfer.js'):
        assert name in actual and name in html, f'Missing collection transfer dependency: {name}'
    notes_entry = assets['notebook.js'].decode('utf-8')
    assert 'Import and export My notes' in notes_entry, 'Missing Notes transfer entry'
    assert "IFActionIcons.render('import')}${window.IFActionIcons.render('export')" in notes_entry, 'Missing Notes transfer SVG pair'
    assert 'IFCollectionManager.icon' not in notes_entry, 'Notes still uses Subtract entry'
    assert any(b'exportCollection' in dex for dex in dex_files), 'Missing native collection save bridge'
    for reference in re.findall(r'(?:src|href)="([^"#:]+)"', html):
        assert reference in actual, f'Missing entry-point dependency: {reference}'
print(f'APK runtime assets verified: {len(expected)} files')
print(f'Size: {apk.stat().st_size} bytes')
print(f'SHA256: {hashlib.sha256(apk.read_bytes()).hexdigest()}')
