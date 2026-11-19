/* Adapt the existing Hub sticker protocol to one device-local reply. */
(() => {
  let definition;
  async function createTurn() {
    const available = await window.IFStickers.list();
    if (!available.stickers.length) return null;
    if (!definition) {
      const response = await fetch('assets/sticker-tool.json');
      if (!response.ok) throw Error('The bundled sticker tool is unavailable.');
      definition = (await response.json()).tool;
    }
    const selected = [];
    const tool = JSON.parse(JSON.stringify(definition));
    return {
      tools: [tool],
      stickers: selected,
      async execute(name, args) {
        try {
          if (name !== 'stickers' || !args || typeof args !== 'object' || Array.isArray(args)
              || Object.keys(args).some(key => !['action', 'query', 'offset', 'sticker_id'].includes(key))) throw Error('Unknown tool or sticker arguments.');
          if ((args.action || 'list') === 'list') {
            if ('sticker_id' in args) throw Error('Use sticker_id only with send.');
            return {ok: true, data: await window.IFStickers.list(args.query, args.offset)};
          }
          if (args.action !== 'send' || Object.keys(args).some(key => !['action', 'sticker_id'].includes(key))) throw Error('Choose list or send with a sticker ID.');
          const sticker = await window.IFStickers.get(args.sticker_id);
          if (!selected.some(item => item.id === sticker.id)) {
            if (selected.length >= 8) throw Error('This reply already has eight stickers.');
            selected.push(sticker);
          }
          return {ok: true, data: {state: 'attached_to_reply', sticker}};
        } catch (error) { return {ok: false, error: error.message || 'Sticker operation failed.'}; }
      },
    };
  }
  window.IFChatTools = {createTurn};
})();
