function start(d) {
  if (d && d.prog) { S.prog = d.prog; S.wrong = d.wrong || {}; S.slips = d.slips || []; } else load();
  route();
}
window.claude?.hot?.snapshot(() => snap());
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
