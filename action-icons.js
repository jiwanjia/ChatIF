/* Shared pencil and file-transfer glyphs, originally used by Music playlists. */
(() => {
  const icons = {
  "pencil": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 20l4.2-1L18.6 8.6a2.2 2.2 0 0 0-3.1-3.1L5.1 15.9 4 20z\"/><path d=\"M13.7 6.3l3.1 3.1\"/></svg>",
  "export": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 4v9\"/><path d=\"M8.6 9.8L12 13.2l3.4-3.4\"/><path d=\"M5 15.6v2.2c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-2.2\"/></svg>",
  "import": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 13.2V4.2\"/><path d=\"M8.6 7.6L12 4.2l3.4 3.4\"/><path d=\"M5 15.6v2.2c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2v-2.2\"/></svg>"
};
  window.IFActionIcons = {render:name => icons[name] || ''};
})();
