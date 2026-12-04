const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');

function fixture() {
  let stored = {exactAllowed: true, notificationsAllowed: true};
  let allowed = true;
  let ready = true;
  let schedules = 0;
  const answers = [];
  const context = vm.createContext({Event, Date, document: {dispatchEvent() {}},
    IFContactsStore: {get: id => id === 'a' || id === 'b' ? {id, name: id} : null},
    IFCallClient: {check() { if (!ready) throw Error('Configure Voice first.'); }, begin: (...args) => answers.push(args)},
    IFToolSettings: {settings: () => ({calls: allowed})},
    IFAndroidCallInvitation: {
      state: () => JSON.stringify(stored),
      call(json) {
        if (['scheduled', 'ringing'].includes(stored.status)) return JSON.stringify({error: 'An incoming call is already pending.'});
        stored = {...JSON.parse(json), id: 'immediate', at: Date.now(), status: 'ringing', expires: Date.now() + 60000,
          exactAllowed: false};
        return JSON.stringify(stored);
      },
      schedule(json) {
        if (['scheduled', 'ringing'].includes(stored.status)) return JSON.stringify({error: 'Cancel the existing appointment first.'});
        schedules++;
        stored = {...JSON.parse(json), id: 'appointment', status: 'scheduled'};
        return JSON.stringify(stored);
      },
      cancel(id, contactId) {
        assert.equal(id, stored.id);
        assert.equal(contactId, stored.contactId);
        stored = {...stored, status: 'cancelled'};
        return JSON.stringify(stored);
      }
    }});
  context.window = context;
  vm.runInContext(fs.readFileSync(`${__dirname}/scheduled-calls.js`, 'utf8'), context);
  return {client: context.IFScheduledCalls, answers, count: () => schedules,
    permission: value => { allowed = value; }, voice: value => { ready = value; },
    ring: () => { stored = {...stored, status: 'ringing', expires: Date.now() + 60000}; },
    expire: () => { stored.expires = Date.now() - 1; }};
}

test('Phone and companion tool share one appointment with source and owner boundaries', () => {
  const {client, count} = fixture();
  const turn = {profile: {id: 'a'}, conversationId: 'a'};
  const at = new Date(Date.now() + 60000).toISOString();
  const value = client.tool({action: 'schedule', at, reason: 'Agreed check-in'}, turn);
  assert.equal(value.source, 'a');
  assert.equal(value.contactId, 'a');
  assert.equal(client.owns('a'), true);
  assert.throws(() => client.schedule('b', Date.now() + 60000, 'Other'), /Cancel the existing/);
  assert.equal(client.tool({action: 'status'}, {profile: {id: 'b'}}).status, 'another_companion_reserved');
  assert.throws(() => client.cancel('b'), /another companion/);
  assert.equal(count(), 1);
  assert.equal(client.cancel('a').status, 'cancelled');
  assert.equal(client.owns('a'), false);
});

test('revoked tool permission, group chats, missing Voice and ambiguous times cannot schedule', () => {
  const {client, permission, voice, count} = fixture();
  const turn = {profile: {id: 'a'}, conversationId: 'a'};
  permission(false);
  assert.throws(() => client.tool({action: 'status'}, turn), /permission was removed/);
  permission(true);
  assert.throws(() => client.tool({action: 'status'}, {...turn, group: true}), /private conversation/);
  assert.throws(() => client.tool({action: 'schedule', at: '2030-01-01T10:00', reason: 'Call'}, turn), /UTC offset/);
  voice(false);
  assert.throws(() => client.schedule('a', Date.now() + 60000, 'Call'), /Configure Voice/);
  assert.equal(count(), 0);
});

test('only explicit answer starts the existing call client, with the exact invitation ID', () => {
  const {client, ring, expire, answers} = fixture();
  client.schedule('a', Date.now() + 60000, 'Agreed call');
  assert.equal(answers.length, 0);
  ring();
  client.sync();
  assert.equal(answers.length, 0);
  client.answer();
  assert.deepEqual(answers, [['a', 'appointment']]);
  expire();
  assert.throws(() => client.answer(), /expired/);
  assert.equal(answers.length, 1);
});

test('one authorized call tool requests immediate ringing without a time or exact-alarm grant', () => {
  const {client, answers, permission} = fixture();
  const turn = {profile: {id: 'a'}, conversationId: 'a'};
  const value = client.tool({action: 'call'}, turn);
  assert.equal(value.status, 'ringing');
  assert.equal(value.contactId, 'a');
  assert.equal(value.source, 'a');
  assert.equal(value.exactAllowed, false);
  assert.equal(answers.length, 0);
  assert.throws(() => client.tool({action: 'call'}, turn), /already pending/);
  permission(false);
  assert.throws(() => client.tool({action: 'call'}, turn), /permission was removed/);
});
