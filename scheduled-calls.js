/* One native appointment is shared by Phone and the current companion's authorized tool. */
(() => {
  let current = {};
  function bridge() {
    if (!window.IFAndroidCallInvitation) throw Error('Scheduled calls require the updated Android app.');
    return window.IFAndroidCallInvitation;
  }
  function result(json) {
    const value = JSON.parse(json);
    if (value.error) throw Error(value.error);
    return value;
  }
  function sync() {
    if (!window.IFAndroidCallInvitation) return current;
    const next = result(bridge().state());
    const changed = JSON.stringify(next) !== JSON.stringify(current);
    current = next;
    if (changed) document.dispatchEvent(new Event('if-call-invitation'));
    return {...current};
  }
  function schedule(contactId, at, reason, source = 'phone') {
    const profile = window.IFContactsStore.get(contactId);
    if (!profile) throw Error('Choose a saved companion.');
    window.IFCallClient.check(contactId);
    if (!Number.isSafeInteger(at) || at - Date.now() < 5000 || at - Date.now() > 30 * 86400000) throw Error('Choose a time from 5 seconds to 30 days ahead.');
    if (typeof reason !== 'string' || !reason.trim() || reason.length > 500) throw Error('Give this call a reason of up to 500 characters.');
    result(bridge().schedule(JSON.stringify({contactId, name: profile.name, at, reason: reason.trim(), source})));
    return sync();
  }
  function cancel(contactId) {
    const state = sync();
    if (state.contactId !== contactId) throw Error('This appointment belongs to another companion.');
    result(bridge().cancel(state.id, contactId));
    return sync();
  }
  function answer() {
    const state = sync();
    if (state.status !== 'ringing' || state.expires <= Date.now()) throw Error('This call has expired. You can call back instead.');
    window.IFCallClient.begin(state.contactId, state.id);
  }
  function tool(args, turn) {
    if (turn.group) throw Error('Arrange companion calls in a private conversation.');
    const profile = window.IFContactsStore.get(turn.profile.id);
    if (!profile || !window.IFToolSettings.settings(profile).calls) throw Error('Call scheduling permission was removed.');
    if (args.action === 'call') {
      window.IFCallClient.check(profile.id);
      if (typeof bridge().call !== 'function') throw Error('Calling now requires the updated Android app.');
      const value = result(bridge().call(JSON.stringify({contactId: profile.id, name: profile.name,
        reason: args.reason || 'Companion call', source: turn.conversationId})));
      sync();
      return value;
    }
    if (args.action === 'schedule') {
      if (typeof args.at !== 'string' || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(args.at)) throw Error('Use an ISO date and time with a UTC offset.');
      return schedule(profile.id, Date.parse(args.at), args.reason, turn.conversationId);
    }
    if (args.action === 'cancel') return cancel(profile.id);
    const state = sync();
    return state.contactId === profile.id ? state : {status: ['scheduled', 'ringing'].includes(state.status) ? 'another_companion_reserved' : 'none'};
  }
  function owns(id) {
    const state = sync();
    return state.contactId === id && ['scheduled', 'ringing'].includes(state.status);
  }
  window.IFScheduledCalls = {sync, schedule, cancel, answer, tool, owns, state: () => ({...current}),
    permissions: () => bridge().permissions()};
})();
