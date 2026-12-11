const revisionPattern = /^[a-f0-9]{40}$/;

export function createRevisionCheck({revision, read, canReload, reload, ready = async () => true, claim = () => true}) {
  let checking = false, reloading = false;
  return async function check() {
    if (!revisionPattern.test(revision) || checking || reloading) return;
    checking = true;
    try {
      const latest = (await read()).trim();
      if (latest !== revision && revisionPattern.test(latest) && canReload() && await ready(latest) && canReload() && claim(latest)) {
        reloading = true;
        reload();
      }
    } catch {
      // Offline or failed version request: leave the current game untouched.
    } finally {
      checking = false;
    }
  };
}

export function watchWebRevision({revision, canReload, intervalMs = 10000}) {
  if (!revisionPattern.test(revision)) return;
  const check = createRevisionCheck({
    revision,
    async read() {
      const response = await fetch('./revision.txt', {cache: 'no-store', signal: AbortSignal.timeout(5000)});
      return response.ok ? response.text() : '';
    },
    canReload: () => !document.hidden && canReload(),
    // The version endpoint bypasses the service worker, but navigation does not.
    // Wait until the worker actually serves the target HTML before reloading.
    async ready(latest) {
      const response = await fetch('./index.html', {cache: 'no-store', signal: AbortSignal.timeout(5000)});
      if (!response.ok) return false;
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      return html.querySelector('meta[name=defcon-revision]')?.content === latest;
    },
    // Persist the claim across reloads. If storage is unavailable, fail closed.
    claim(latest) {
      try {
        const key = 'defcon1-reload-target';
        if (sessionStorage.getItem(key) === latest) return false;
        sessionStorage.setItem(key, latest);
        return sessionStorage.getItem(key) === latest;
      } catch { return false; }
    },
    reload: () => location.reload(),
  });
  setInterval(check, intervalMs);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
  void check();
}
