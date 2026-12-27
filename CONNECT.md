# Digitalogic Connect

Digitalogic Connect is a RustDesk fork for attended support on Digitalogic devices. The client preserves the RustDesk protocol and AGPL source. This checkout tracks RustDesk 1.5.5. The `master` branch follows upstream and `connect/stable` carries the Digitalogic changes.

## Connect a device

- Use the device ID for the normal authenticated route. RustDesk asks the ID server for the peer and prefers a direct path when both devices can reach each other. The connection indicator distinguishes an on-LAN route, direct peer and relay, and reports encryption separately.
- A numeric IP address or `hostname:port` goes directly to that endpoint. With **Allow direct hostname connections** enabled, `desktop.office.local` uses TCP 21118, and `host:DESKTOP` explicitly requests a one-label hostname. A plain one-label target still means a RustDesk ID.
- Direct address sessions use RustDesk's direct-access mode. It can be unencrypted. Keep it on a trusted LAN or an encrypted private network. The controlled device must explicitly enable direct access.
- On Windows, Linux and Android, **Discover Connect devices with mDNS and DNS-SD** and **Discover Connect devices with SSDP** are opt-in. The DNS-SD service is `_dlogic-connect._tcp.local.`. Discovery learns IPv4 addresses on the local subnet. A discovery hint does not authenticate a device. Choose **Connect directly over LAN** on a discovered device to bypass the rendezvous server. Connect by its ID for the authenticated path.
- Built-in RustDesk broadcast, advertisement visibility and accepting incoming sessions have separate settings. Multicast advertisement requires **Deny LAN discovery** to be cleared and direct access to be enabled.

## Build and update

Use the **Digitalogic Connect builds** workflow. Its artifacts are candidates. Validate the Windows executable, Android package identity and signer, or Linux bundle on the target OS before listing the file in the release manifest. The ordinary RustDesk automatic update channel is disabled for this fork.

The two custom fonts can be staged using `python ops/connect/stage-fonts.py --yekan-bakh /path/to/font.ttf --intra /path/to/font.ttf --license-notice /path/to/notice.txt`. Without supplied licensed font files the client uses platform fonts. Do not remove the shipped RustDesk AGPL notices.

For private Persian builds, inspect the variable font's `wght` axis before staging. A file can load successfully while drawing hairline body text. The verified Yekan Bakh VF face used the 1–1000 range with a 445 default. Preserve the licensed original. Use a permitted private copy with a readable default or apply explicit weights. Stage the face before packaging and signing. The optional Persian-digit face `ConnectYekanBakhFaNumVF.ttf` takes precedence for Persian when supplied. Check it independently.

Inspect the built package's Flutter asset manifest and actual font bytes, then compare the running workspace and settings at normal and large text sizes in both themes. Test labels, descriptions, values, navigation and disabled switches. A translated screenshot alone does not demonstrate font coverage. Keep the public fallback builds and the private branded builds clearly identified.

To apply the Connect patch series on the documented base in a new branch, run `git am --3way path/to/digitalogic-connect.mbox`. Alternatively, fetch `connect/stable` from the fork. For new upstream releases, create a candidate from the exact upstream tag, replay the patches, and rerun candidate tests before updating `connect/stable`. The upstream tracking workflow moves only the mirror branch and reports the latest stable tag.

## Server and release distribution

`ops/connect/install-server.sh` installs checksum-pinned RustDesk Server OSS with a persistent Ed25519 key. Its allowlist is scoped to the Connect ports. Use `id.connect.digitalogic.ir` for rendezvous and `relay.connect.digitalogic.ir` for relay. Back up the server state before an upgrade and maintain the authorized client networks in the dedicated nftables sets. The relay has no web client endpoint exposed.

The public bilingual download page and checksum-verifying scripts are at [downloads.connect.digitalogic.ir](https://downloads.connect.digitalogic.ir/). The release manifest is published only after the referenced files are present.
