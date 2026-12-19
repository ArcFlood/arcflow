// A step button's press, apart from register.tsx so a test can drive it with a stand-in engine.
import type { EngineInterface } from 'claude-code'

import { commandFor, fillFor, sendFor } from './steps.ts'
import type { Step } from './steps.ts'

type Engine = Pick<EngineInterface, 'prompt' | 'command' | 'ui'>

// The step a press armed and the box it left. Only a press of that step on that same box sends, so a first
// press never sends, whatever the draft holds. A reload forgets it: the next press arms again.
let armed: { step: Step; text: string } | undefined

// A step's button: the first press puts its command in the prompt box, after any draft, and arms the step; a
// second press sends the box. The button keeps the keyboard after a click, so Enter is that second press.
// The app puts the plugin's name before a toast.
export async function press($: Engine, step: Step): Promise<void> {
  const draft = (await $.prompt.read()).text
  // Trailing space aside: the app may trim the box after a fill.
  const isArmed = armed?.step === step && armed.text.trimEnd() === draft.trimEnd()
  armed = undefined
  if (!isArmed) {
    const fill = fillFor(step, draft)
    const filled = fill === undefined ? { isFilled: true, text: draft } : await $.prompt.fill(fill)
    if (!filled.isFilled) return void $.ui.toast('could not reach the prompt box')
    // /ship refuses a run whose origin is a plugin, so ship never arms: the person sends it from the box.
    // Only a box led by /ship runs it: after a draft, Enter would send it all as a message.
    if (step === 'ship') return void $.ui.toast(/^\s*\/ship(\s|$)/.test(filled.text) ? 'click the prompt box, then press Enter to send /ship' : '/ship runs only at the start of the prompt box: move it there, then press Enter')
    armed = { step, text: filled.text }
    return void $.ui.toast(`press ${step} again to send`)
  }

  const send = sendFor(draft)
  // A step runs only its own command, bare or as `agent-skills:` or `x:x`: never /clear, another step, or
  // another plugin's command of the same name.
  const own = commandFor(step)
  if ('command' in send && !send.command.split(':').every((part, i, all) => part === own || (part === 'agent-skills' && i < all.length - 1))) {
    return void $.ui.toast(`press Enter in the prompt box to send /${send.command}`)
  }
  // Cleared first, as a typed send clears it. A box that will not clear sends nothing: else the draft stays,
  // and the next press sends it again.
  if (!(await $.prompt.fill({ text: '', mode: 'replace' })).isFilled) return void $.ui.toast('could not reach the prompt box')
  try {
    if ('command' in send) await $.command.run(send)
    // A dropped prompt resolves, not rejects.
    else if ((await $.prompt.submit({ text: send.text, asUser: true, consent: `Pressed the band's ${step} button` })).drop !== undefined) throw new Error('dropped')
  } catch {
    // Toast first: it still shows if the restore fails. A queued command fails late, so keep anything typed since.
    $.ui.toast('command' in send ? `could not run /${send.command}` : 'could not send your message')
    const now = (await $.prompt.read()).text
    await $.prompt.fill({ text: now.trim() === '' ? draft : `${draft}\n${now}`, mode: 'replace' })
  }
}
