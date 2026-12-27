# Digi Connect download catalog

Keep the distribution root separate from the release tooling. Serve the contents of web/ over HTTPS with the existing icon, CLI scripts and downloads directory. The regular site and the downloads host use the same root. Search canonical URLs use connect.digitalogic.ir. Preserve the existing Apache policy and external font allowlist.

## Release procedure

1. Test the actual clients. Review signing, permissions, server identity, languages and route security. The [mobile checks](mobile/README.md) include a read-only APK verifier.
2. Run `node --test ops/connect/test-*.cjs ops/connect/test-delivery.mjs ops/connect/mobile/verify-apks.test.cjs`. Preview the publication with `node ops/connect/render-pages.cjs PATH_TO_MANIFEST STAGED_WEB_DIR`. The output directory must already exist.
3. Deploy versioned assets before HTML. Keep a private rollback copy of the previous web files and manifest. Use the existing release publisher with the reviewed files, immutable version and full source commit. The publisher switches the manifest after staging the files. The browser independently fetches the current manifest and checks the chosen package before offering a verified save.
4. The systemd path unit watches downloads/manifest.json. Its network-isolated service also runs at boot. It rechecks release identity and every package by size and SHA-256, then replaces changed HTML and discovery files by rename. It leaves the existing catalog in place on validation failure. The browser can still see the published manifest independently, so restore the reviewed manifest promptly if publication verification fails.
5. Check `systemctl status digitalogic-connect-catalog.path`, the latest service result, and `node /opt/digitalogic-connect/catalog/refresh-release.cjs /var/www/sites/digitalogic-connect --check`. Compare both public hostnames, both languages, mobile widths, source without JavaScript and a real verified save. A successful download does not establish a working session.

## Host configuration

Install Node.js 22 or newer and deploy the reviewed render-pages.cjs, refresh-release.cjs and web/ templates and modules to /opt/digitalogic-connect/catalog, owned by root. Keep the public web root root-owned with no untrusted writers. Install the two digitalogic-connect-catalog units under /etc/systemd/system, verify them, reload the unit definitions, enable the oneshot for boot and enable and start its path unit. Run the service once and confirm it verifies the expected number of packages. Use the same template revision for the public site and service. No Apache restart or new network listener is required.

To roll back, stop and disable the path unit, disable the oneshot, restore the previous templates, web files and approved manifest, and repeat the public checks. Preserve all immutable release directories. The ID, access and relay services are independent of this publication step.
