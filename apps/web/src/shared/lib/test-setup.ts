import "@testing-library/jest-dom/vitest";

// JSDOM has a dialog element but no top layer. Focus trapping is tested in real browsers.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
  };
}
