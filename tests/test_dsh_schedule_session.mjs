// The schedule service's Session controller in the TUI: live Agents only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {controllerClass} from '../integrations/dsh/schedule_session.mjs';

class FakeService {
  constructor(ctx, name) {
    this.ctx = ctx;
    this.name = name;
  }
}

function agentsWith(entries, owned = new Set()) {
  return {get: id => entries[id], isOwnedBy: (id, parent) => owned.has(`${id}<${parent.id}`)};
}

function controller(agents, wait = 0) {
  const Controller = controllerClass(FakeService, wait);
  return new Controller({agents});
}

test('registers as the sessionController the schedule service injects', () => {
  const Controller = controllerClass(FakeService, 0);
  assert.deepEqual(Controller.inject, ['agents']);
  assert.equal(new Controller({agents: agentsWith({})}).name, 'sessionController');
});

test('resolves the live Agent of an ordinary Session', async () => {
  const agent = {id: 'a1', session: {header: {}}};
  assert.deepEqual(await controller(agentsWith({s1: agent})).resolveAgent('s1'), {agent});
});

test('waits for a resumed Session to attach', async () => {
  const entries = {};
  const pending = controller(agentsWith(entries), 2000).resolveAgent('s1');
  const agent = {id: 'a1', session: {header: {}}};
  setTimeout(() => { entries.s1 = agent; }, 300);
  assert.deepEqual(await pending, {agent});
});

test('refuses a Session that is not open, and subagent Sessions', async () => {
  assert.match((await controller(agentsWith({})).resolveAgent('gone')).error.message, /not open/);
  const child = {id: 'c1', session: {header: {origin: 'subagent'}}};
  assert.match((await controller(agentsWith({c: child})).resolveAgent('c')).error.message, /subagent/);
  const parent = {id: 'p1', session: {header: {}}};
  const delegated = {id: 'c2', session: {header: {parentSession: 'p'}}};
  const agents = agentsWith({p: parent, d: delegated}, new Set(['c2<p1']));
  assert.match((await controller(agents).resolveAgent('d')).error.message, /subagent/);
});
