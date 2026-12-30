export function downloadText(text: string, name: string, mediaType: string) {
  const href = URL.createObjectURL(
    new Blob([text], { type: mediaType + ";charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
