/** 인트로 커튼 종료를 다른 컴포넌트(Hero 등)가 기다릴 수 있게 하는 작은 이벤트 버스. */
let done = false;

export function markIntroDone() {
  if (done) return;
  done = true;
  window.dispatchEvent(new Event("intro:done"));
}

export function onIntroDone(cb: () => void) {
  if (done) {
    cb();
    return () => {};
  }
  const finish = () => {
    cleanup();
    cb();
  };
  // A missing or interrupted curtain must not leave the hero inert.
  const timer = window.setTimeout(markIntroDone, 3000);
  const cleanup = () => {
    window.clearTimeout(timer);
    window.removeEventListener("intro:done", finish);
  };
  window.addEventListener("intro:done", finish, { once: true });
  return cleanup;
}
