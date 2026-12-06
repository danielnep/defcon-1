const revisionPattern = /^[a-f0-9]{40}$/;

export function createRevisionCheck({revision, read, canReload, reload}) {
  let checking = false, reloading = false;
  return async function check() {
    if (!revisionPattern.test(revision) || checking || reloading) return;
    checking = true;
    try {
      const latest = (await read()).trim();
      if (latest !== revision && revisionPattern.test(latest) && canReload()) {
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
    reload: () => location.reload(),
  });
  setInterval(check, intervalMs);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
  void check();
}
