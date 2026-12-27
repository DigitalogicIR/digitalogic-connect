// Shared by Digi Connect and the Digitalogic app. Only compare with validated release metadata.
export async function compareFile(file, bytes, sha256) {
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > 536870912 ||
      !/^[a-f0-9]{64}$/.test(sha256)) throw new Error("Unsupported metadata");
  if (file.size !== bytes) return false;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  return Array.from(digest, n => n.toString(16).padStart(2, "0")).join("") === sha256;
}

export function mountCheck(root, bytes, sha256) {
  const fa = /^fa(?:-|$)/i.test(document.documentElement.lang);
  const tr = (local, en) => fa ? local : en;
  const hash = root.querySelector("code");
  const input = document.createElement("input");
  input.type = "file";
  const label = root.querySelector("label");
  input.setAttribute("aria-label",label.textContent.trim());
  // The download and delta flows have no picker. This local comparison is opt-in.
  root.ontoggle = () => { if (root.open && !input.isConnected) label.append(input); };
  const status = root.querySelector("output");
  const copy = root.querySelector("button");
  hash.textContent = sha256;
  status.textContent = "";
  delete status.dataset.match;
  input.value = "";
  input.disabled = false;
  let revision = 0;
  copy.onclick = async () => {
    const current = ++revision;
    delete status.dataset.match;
    try {
      await navigator.clipboard.writeText(sha256);
      if (current === revision) status.textContent = tr("هش کپی شد.", "Checksum copied.");
    } catch {
      const selection = getSelection();
      selection.selectAllChildren(hash);
      if (current === revision) status.textContent = tr("متن انتخاب شد. آن را کپی کنید.", "Copy the selected text.");
    }
  };
  if (!globalThis.crypto?.subtle || !globalThis.Blob?.prototype.arrayBuffer || bytes > 536870912) {
    input.disabled = true;
    status.textContent = tr("هش را به‌صورت دستی مقایسه کنید.", "Compare the checksum manually.");
  }
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const current = ++revision;
    delete status.dataset.match;
    status.textContent = tr("در حال بررسی فایل…", "Checking file…");
    try {
      const same = await compareFile(file, bytes, sha256);
      if (current !== revision) return;
      status.textContent = same ? tr("فایل با این نسخه یکسان است.", "File matches this release.") :
        tr("فایل با این نسخه یکسان نیست. نسخه و معماری را بررسی کنید.", "File differs. Check the version and architecture.");
      status.dataset.match = String(same);
    } catch {
      if (current === revision) status.textContent = tr("بررسی انجام نشد. هش را دستی مقایسه کنید.", "Unable to check. Compare the checksum manually.");
    } finally { if (current === revision) input.value = ""; }
  };
  root.hidden = false;
  return () => { ++revision; input.value = ""; input.remove(); root.ontoggle = null; input.onchange = null; copy.onclick = null; };
}
