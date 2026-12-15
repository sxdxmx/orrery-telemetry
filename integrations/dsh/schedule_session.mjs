// The `sessionController` that dsh's schedule service delivers reminders
// through. The TUI composition has no Web Session controller, so a reminder
// goes to the live Agent of its Session; like the Web controller, a Session
// owned by subagent routing is refused.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export const name = 'orrery-schedule-session';

const ATTACH_WAIT_MS = 15000;

function ownedBySubagent(agents, agent) {
  const header = agent.session.header;
  if (header.origin === 'subagent') return true;
  const parent = header.parentSession === undefined ? undefined : agents.get(header.parentSession);
  return parent !== undefined && agents.isOwnedBy(agent.id, parent);
}

export function controllerClass(Service, wait = ATTACH_WAIT_MS) {
  return class ScheduleSessionController extends Service {
    static inject = ['agents'];

    constructor(ctx) {
      super(ctx, 'sessionController');
    }

    async resolveAgent(sessionId) {
      const agents = this.ctx.agents;
      // A resumed TUI attaches its Session shortly after the Host starts,
      // when overdue reminders are first driven.
      const deadline = Date.now() + wait;
      let agent = agents.get(sessionId);
      while (agent === undefined && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 250));
        agent = agents.get(sessionId);
      }
      if (agent === undefined) return {error: new Error(`session "${sessionId}" is not open in this dsh`)};
      if (ownedBySubagent(agents, agent)) return {error: new Error(`session "${sessionId}" is owned by subagent routing`)};
      return {agent};
    }
  };
}

export async function apply(ctx, config) {
  if (!path.isAbsolute(config.runtime)) throw new Error('ORRERY_SCHEDULE_CONFIG_INVALID');
  const {Service} = await import(pathToFileURL(path.join(config.runtime, 'node_modules/@deepseek-ai/cordis/lib/index.js')));
  await ctx.plugin(controllerClass(Service));
}
