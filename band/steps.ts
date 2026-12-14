// The arcflow lifecycle and which skill, command or file starts each step. Pure: no engine calls.

export const STEPS = ['spec', 'plan', 'build', 'test', 'review', 'simplify', 'checklist', 'ship'] as const
export type Step = (typeof STEPS)[number]

// `done` holds the current step and every earlier step that has started, in lifecycle order.
export type State = { current?: Step; done: Step[] }
export const EMPTY: State = { done: [] }

export type Trigger = { kind: 'skill' | 'command' | 'file'; value: string }

const SKILLS = new Map<string, Step>([
  ['spec-driven-development', 'spec'],
  ['planning-and-task-breakdown', 'plan'],
  ['incremental-implementation', 'build'],
  ['test-driven-development', 'test'],
  ['code-review-and-quality', 'review'],
  ['code-simplification', 'simplify'],
  ['shipping-and-launch', 'checklist'],
  ['ship-local', 'ship'],
])

const COMMANDS = new Map<string, Step>([
  ['spec', 'spec'],
  ['plan', 'plan'],
  ['build', 'build'],
  ['test', 'test'],
  ['review', 'review'],
  ['code-simplify', 'simplify'],
  ['ship-checklist', 'checklist'],
  ['ship', 'ship'],
  // What the engine resolves `/ship` to before `command.run`.
  ['ship-local', 'ship'],
])

export const COMMAND_NAMES = [...COMMANDS.keys()]

// The command that starts a step: what its button puts in the prompt box.
export const commandFor = (step: Step): string => COMMAND_NAMES.find(name => COMMANDS.get(name) === step)!

// What a step's button puts in the prompt box: the command alone in an empty box, else after the draft.
// Undefined when the draft already ends with it: nothing to add, and the press only arms the step (press.ts).
export function fillFor(step: Step, draft: string): { text: string; mode: 'replace' | 'append' } | undefined {
  const command = `/${commandFor(step)}`
  // Append to an empty box: replace would wipe anything typed between the read and the fill.
  if (draft === '') return { text: `${command} `, mode: 'append' }
  if (draft.trim() === '') return { text: `${command} `, mode: 'replace' }
  // A word of its own: `docs/plan` is a path, not the command. Names are [\w-] only, so safe in a RegExp.
  if (new RegExp(`(^|\\s)${command}$`).test(draft.trimEnd())) return undefined
  return { text: `${/\s$/.test(draft) ? '' : ' '}${command} `, mode: 'append' }
}

// How a repeat press sends the draft: a draft led by a command runs it, anything else goes as a message.
// A first word with a slash inside (`/Users/me`) is a path, not a command.
export function sendFor(draft: string): { command: string; args: string } | { text: string } {
  const text = draft.trim()
  const led = /^\/([\w-]+(?::[\w-]+)*)(?:\s+([\s\S]*))?$/.exec(text)
  return led ? { command: led[1]!, args: led[2] ?? '' } : { text }
}

// A plugin prefix (`x:x`, `agent-skills:x`) names the same skill or command as plain `x`.
const bare = (name: string) => name.split(':').pop() ?? name

// The skill or command a trigger names, whatever form it arrived in.
function named(t: Trigger): { skill?: string; command?: string | undefined } {
  if (t.kind === 'skill') return { skill: bare(t.value) }
  // The first word must be a command name and nothing else: a prompt that starts with a path is not a command.
  if (t.kind === 'command') return { command: /^\/?(?:[\w-]+:)*([\w-]+)$/.exec(t.value.trim().split(/\s/)[0] ?? '')?.[1] }
  // Only under a `.claude` folder: this repo's backup under claude/ holds the same file names.
  const skill = /\/\.claude\/skills\/([^/]+)\/SKILL\.md$/.exec(t.value)
  if (skill) return { skill: skill[1] }
  const command = /\/\.claude\/commands\/([^/]+)\.md$/.exec(t.value)
  return command ? { command: command[1] } : {}
}

// The state after a trigger. A trigger that is not part of the lifecycle changes nothing.
export function apply(state: State, trigger: Trigger): State {
  const { skill, command } = named(trigger)
  const step = skill !== undefined ? SKILLS.get(skill) : command !== undefined ? COMMANDS.get(command) : undefined
  if (step === undefined) return state
  // /build loads test-driven-development too: that is still the build step.
  if (skill === 'test-driven-development' && state.current === 'build') return state
  // Going back unchecks every later step: they must run again.
  const at = STEPS.indexOf(step)
  // A file read moves the band only to the current step or the next one: reading another step's file to check
  // something is not running it. Loads and commands go anywhere.
  if (trigger.kind === 'file' && state.current !== undefined && ![0, 1].includes(at - STEPS.indexOf(state.current))) return state
  return { current: step, done: STEPS.filter((s, i) => s === step || (i < at && state.done.includes(s))) }
}

// The trigger in a submitted prompt: a slash command the person sent. A channel, another session, a
// schedule or a plugin must not move the band. `sdk` is how the desktop app's own prompts arrive.
export const promptTrigger = (text: string, origin: string): Trigger | undefined =>
  ['composer', 'bridge', 'sdk'].includes(origin) && text.trim().startsWith('/') ? { kind: 'command', value: text.trim() } : undefined

// The trigger in a tool call: a skill loaded or a file read by the main loop. A subagent's calls
// (`agentId` set) are its own work, not a step of the session.
export function toolTrigger(call: { tool: string; skill?: unknown; file_path?: unknown; agentId?: string | undefined }): Trigger | undefined {
  if (call.agentId !== undefined) return undefined
  if (call.tool === 'Skill' && typeof call.skill === 'string') return { kind: 'skill', value: call.skill }
  if (call.tool === 'Read' && typeof call.file_path === 'string') return { kind: 'file', value: call.file_path }
  return undefined
}
