/**
 * Two tries for one answer. Most answers come in one to three seconds, but on 23 Dec 2026 about one in five got stuck.
 * ask(0) goes first. If nothing has come after `again` ms, or it is refused at once (no free quota), ask(1) follows.
 * Whichever answers first is used; after `limit` ms, give up.
 */
export const hurry = (ask, again = 2300, limit = 6500) => new Promise((ok, no) => {
  let sent = 0, open = 0, over = false, t1 = 0, t2 = 0;
  const end = (f) => (v) => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); f(v); };
  const good = end(ok), bad = end(no);
  const send = () => {
    clearTimeout(t1); if (over || sent > 1) return;
    open++; ask(sent++).then(good, (err) => { open--; if (sent < 2) send(); else if (!open) bad(err); });
  };
  t2 = setTimeout(() => bad(new Error('no answer in time')), limit);
  send();
  t1 = setTimeout(send, again);
});
