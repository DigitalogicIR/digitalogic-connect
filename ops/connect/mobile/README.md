# Digi Connect mobile release checklist

## Android preview 6

The 2026-12-27 audit compared the retained APKs to the [public manifest](https://connect.digitalogic.ir/downloads/manifest.json) for `1.5.5-connect.preview.6`, commit `b8c730919c818ce80ab47a9de89d7609488c97fe`. The manifest SHA-256 was `537663a1158e71a2436ac27a9015c55b96f5cf1729b0c3827dfef48ed1afe844`. The public pointer can change.

| APK suffix | Native ABI | Bytes | Size, digest and library names | Prior device evidence |
| --- | --- | ---: | --- | --- |
| aarch64 | arm64-v8a | 28,545,303 | Match | Signature, label and ABI checks only |
| armv7 | armeabi-v7a | 27,091,231 | Match | Signature, label and ABI checks only |
| x86_64 | x86_64 | 28,082,443 | Match | Android 13 emulator reached the home screen |

Device evidence comes from the preview 6 release notes. The audit repeated package inspection only. The Android [packaging workflow](../../../.github/workflows/connect-android-package.yml) builds candidates with debug signing. Independently validate the final release signer. The manifest contains no iOS package.

All three APKs omit `ConnectYekanBakhVF.ttf` and `ConnectIntra.ttf`. The [Flutter loader](../../../flutter/lib/common.dart#L647-L690) therefore keeps the base theme. The [app](../../../flutter/lib/main.dart#L501-L516) wires English and Persian locales with light and dark themes. Web font loading gives no evidence about native rendering.

## Reproduce the package checks

Use Node.js 20+ and Info-ZIP `unzip` with `-Z1` on PATH. Supply a trusted local manifest and a directory containing the corresponding three APKs. Run from the repository root.

```sh
node ops/connect/mobile/verify-apks.test.cjs
node ops/connect/mobile/verify-apks.cjs --report-fonts manifest.json packages
node ops/connect/mobile/verify-apks.cjs manifest.json packages
```

The check streams each APK for size and SHA-256, then inspects archive names without installing or extracting files. It expects one split per ABI, Android manifest, DEX, Flutter asset manifest and the correct paths for `libapp.so`, `libflutter.so` and `librustdesk.so`. Each output line records one package. The default check also requires both font paths. Preview 6 returns exit 1. Use `--report-fonts` to inventory historical builds with fallback fonts. Preview 6 returns exit 0 in this mode. Neither mode validates font contents, rendered glyphs, executable headers, signer identity or session behavior.

## Open work for the next mobile release

- [ ] Stage approved native fonts and required notices in the private packaging step with the existing [font staging helper](../stage-fonts.py). Keep licensed files outside public source and logs. Run the default check on each final release set and confirm Flutter can load both assets.
- [ ] Use `apksigner verify --verbose --print-certs` on each final APK and compare against the approved release certificate. Inspect the compiled manifest with `aapt2 dump badging`. Verify [package](../../../flutter/android/app/build.gradle#L110-L114) `ir.digitalogic.connect`, app label, version, minimum SDK 22, target SDK 36 and correct ABI. Test an upgrade from the prior signed build.
- [ ] On matching ARM64 and ARMv7 hardware and an x86_64 emulator, test installation, cold launch and reconnect. Record OS, ABI, build digest and result per device. At narrow widths and 200% text scale, inspect Persian RTL, English LTR, language persistence, both themes, keyboard and screen reader access. Check ID order, consent dialogs, settings and error recovery. Use redacted screenshots.
- [ ] Test discovery opt-in, permission denial and revocation, refusal, session termination and background recovery with an isolated consented peer. Confirm route labels and any unencrypted LAN warning before accepting. Verify ID, direct and relay paths separately.
- [ ] Verify the [About screen](../../../flutter/lib/mobile/pages/settings_page.dart) and conditional [update button](../../../flutter/lib/mobile/pages/connection_page.dart) on a device. Preview 6 linked to upstream. The newer source selects the Persian or English Connect portal while preserving upstream attribution and privacy links. Keep the upstream update channel disabled. Test installed and absent app handoff separately. The [manifest](../../../flutter/android/app/src/main/AndroidManifest.xml#L79-L84) declares the custom `digitalogicconnect` scheme only. Do not promise verified HTTPS App Links without domain association and device verification.
- [ ] Keep iOS availability separate until an actual signed build, distribution path and device checks exist.
