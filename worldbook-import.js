/* Read native books and SillyTavern JSON without discarding original entry fields. */
(() => {
  const clone = value => JSON.parse(JSON.stringify(value));
  function warnings(entry) {
    const issues = [];
    if (entry.position !== undefined) issues.push('SillyTavern insertion position (IF uses fixed-first order)');
    for (const name of ['vectorized','sticky','cooldown','delay','group','useGroupScoring','matchPersonaDescription',
      'matchCharacterDescription','matchCharacterPersonality','matchCharacterDepthPrompt','matchScenario','matchCreatorNotes']) {
      if (entry[name]) issues.push(name);
    }
    if (entry.probability !== undefined && entry.probability !== 100 && entry.useProbability !== false) issues.push('Probability');
    if (entry.triggers?.length) issues.push('Generation triggers');
    if (entry.delayUntilRecursion || entry.automationId) issues.push('Recursion or automation');
    if (entry.characterFilter?.names?.length || entry.characterFilter?.tags?.length) issues.push('Character filter');
    if ((entry.key || []).concat(entry.keysecondary || []).some(key => /^\/.+\/[a-z]*$/i.test(key))) issues.push('Regex keyword');
    if (/@@|\{\{(?!char\}\}|user\}\})/.test(entry.content || '')) issues.push('Decorators or macros');
    return issues;
  }
  function normalize(entry, index) {
    if (!entry || typeof entry !== 'object' || typeof entry.content !== 'string' || entry.content.length > 60000) throw Error('An entry has invalid content (maximum 60,000 characters).');
    const original = entry;
    entry = {...entry.extensions,...entry};
    const keys = entry.key ?? entry.keys ?? [];
    const secondary = entry.keysecondary ?? entry.secondary_keys ?? [];
    if (!Array.isArray(keys) || !Array.isArray(secondary) || [...keys,...secondary].some(key => typeof key !== 'string')) throw Error('Entry keywords must be text lists.');
    const raw = {...entry, key:keys, keysecondary:secondary, position:entry.position === 'before_char' ? 0 : entry.position === 'after_char' ? 1 : entry.position};
    return {id:crypto.randomUUID(), title:String(entry.comment || entry.name || 'Entry ' + (index+1)).slice(0,120),
      content:entry.content, keys, secondary:entry.selective === false ? [] : secondary, logic:Number(entry.selectiveLogic ?? entry.extensions?.selectiveLogic ?? 0),
      mode:entry.constant ? 'always' : 'keywords', enabled:entry.disable !== true && entry.enabled !== false,
      order:Number(entry.order ?? entry.insertion_order ?? 100), scanDepth:Number(entry.scanDepth ?? entry.extensions?.scan_depth ?? 2),
      caseSensitive:entry.caseSensitive === true, wholeWords:entry.matchWholeWords === true,
      issues:warnings(raw), source:clone(original)};
  }
  function book(name, entries, source, kind = 'world') {
    const values = Array.isArray(entries) ? entries : Object.values(entries || {});
    if (!values.length || values.length > 500) throw Error('A book needs 1–500 entries.');
    return {name:String(name || 'Imported book').slice(0,120), kind, scope:'selected', contactIds:[], enabled:true,
      entries:values.map(normalize), source:clone(source)};
  }
  function parse(value, filename = 'Imported book') {
    if (!value || typeof value !== 'object') throw Error('Choose a worldbook or character-card JSON.');
    if (value.format === 'if-worldbooks-v1' && Array.isArray(value.books)) {
      if (!value.books.length || value.books.length > 100) throw Error('Choose 1–100 prompt books.');
      return value.books.map(item => {
        if (typeof item.name !== 'string' || !item.name.trim() || !['world','character'].includes(item.kind)
          || !Array.isArray(item.entries) || !item.entries.length || item.entries.length > 500
          || item.entries.some(entry => typeof entry.content !== 'string' || entry.content.length > 60000
            || !['always','keywords'].includes(entry.mode) || !Array.isArray(entry.keys) || entry.keys.some(key => typeof key !== 'string')
            || (entry.secondary !== undefined && (!Array.isArray(entry.secondary) || entry.secondary.some(key => typeof key !== 'string')))
            || (entry.issues !== undefined && (!Array.isArray(entry.issues) || entry.issues.some(issue => typeof issue !== 'string'))))) throw Error('Invalid IF prompt book.');
        return {...clone(item), id:undefined, scope:'selected', contactIds:[], entries:item.entries.map(entry => ({...entry, id:crypto.randomUUID(),
          secondary:entry.secondary || [], issues:Array.isArray(entry.issues) ? entry.issues : []}))};
      });
    }
    const character = value.data?.name ? value.data : value.name && typeof value.description === 'string' ? value : null;
    if (character) {
      const text = [character.system_prompt, character.description, character.personality, character.scenario,
        character.mes_example ? 'Example dialogue:\n' + character.mes_example : ''].filter(Boolean).join('\n\n');
      const books = text ? [book(character.name, [{content:text, constant:true}], value, 'character')] : [];
      if (books.length && character.post_history_instructions) {
        books[0].entries.push(normalize({comment:'Post-history instructions', content:character.post_history_instructions, constant:true, position:4},1));
      }
      if (character.character_book) books.push(book(character.character_book.name || character.name + ' · World', character.character_book.entries, character.character_book));
      if (!books.length) throw Error('This character card has no prompt text or worldbook.');
      return books;
    }
    if (value.entries) return [book(value.name || filename.replace(/\.json$/i,''), value.entries, value)];
    throw Error('Expected SillyTavern worldbook JSON, character-card JSON, or an IF library export.');
  }
  function exportBook(book) { return JSON.stringify({format:'if-worldbooks-v1', books:[book]}, null, 2); }
  window.IFWorldbookImport = {parse, exportBook, warnings};
})();
