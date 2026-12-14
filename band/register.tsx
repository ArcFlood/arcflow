// The arcflow band: shows which lifecycle step the session is on. Tracking and drawing only; the
// rules live in steps.ts and the look in svg.ts.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { COMMAND_NAMES, EMPTY, STEPS, apply, fillFor, promptTrigger, toolTrigger } from './steps.ts'
import type { State, Step, Trigger } from './steps.ts'
import { STRIP, TITLE_SIZE, kindOf, labelFor, stepSvg, stripSvg, titleSvg } from './svg.ts'

const band = atom({ plugin: 'arcflow', key: 'band' } as const, EMPTY)
const load = async ($: EngineInterface): Promise<State> => ({ ...EMPTY, ...(await read($, band)) })
const fire = ($: EngineInterface, trigger: Trigger) => update($, band, s => apply({ ...EMPTY, ...s }, trigger))

// A step's button: its command goes in the prompt box for the person to run. Never submits, and never
// writes over a draft (fill replaces the box). The app puts the plugin's name before the toast.
async function press($: EngineInterface, step: Step): Promise<void> {
  const text = fillFor(step, (await $.prompt.read()).text)
  if (text === undefined) return void $.ui.toast('clear the prompt box first')
  await $.prompt.fill({ text })
}

export const register: Register = on => {
  // A skill loaded with the Skill tool, or its file (or a command's file) read directly.
  on('tool.call', async ($, e, next) => {
    const trigger = toolTrigger(e)
    if (trigger === undefined) return next(e)
    const ran = await next(e)
    // The tool already ran: a tracking failure is no reason to leave this hook by its catch.
    if (ran.deny === undefined && !ran.isError) await fire($, trigger).catch(() => undefined)
    return ran
  }).catch(($, e, next) => next(e))

  // Only the lifecycle commands: a hook on every command relabels other plugins' command output.
  on('command.run', { command: COMMAND_NAMES }, async ($, e, next) => {
    if (typeof e.command === 'string') await fire($, { kind: 'command', value: e.command })
    return next(e)
  }).catch(($, e, next) => next(e))

  // A command the user typed, in case it reaches the model as a prompt and not as a command run.
  on('prompt.submit', async ($, e, next) => {
    const trigger = promptTrigger(e.text, e.origin.kind)
    if (trigger !== undefined) await fire($, trigger)
    return next(e)
  }).catch(($, e, next) => next(e))

  // /clear starts a new task: no step has started.
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') await update($, band, () => EMPTY)
    return next(e)
  }).catch(($, e, next) => next(e))

  // The band is one row per plugin: this answers arcflow's row only, and the app stacks the rows.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const state = await load($)

    if (e.surface === 'desktop') {
      const { Box, Button, Svg } = $.ui.resolve(e)
      const { source, alt } = titleSvg(state)
      // The stripes above and below the row: decorative, so no alt. Interactive, so they animate; sized, so
      // the frame an interactive Svg is drawn in takes the strip's height and no more.
      const strip = <Svg source={stripSvg()} alt="" width={STRIP.width} height={STRIP.height} isInteractive />
      return (
        // gap 0: a row of Buttons with no gap set gets the app's default space between them.
        // No background on the rows: they stretch past the last step, where there are no stripes.
        <Box flexDirection="column" gap={0} alignItems="center">
          {strip}
          <Box flexDirection="row" gap={0} justifyContent="center">
          {/* isInteractive: the desktop app plays an SVG's animation only then. */}
          <Svg source={source} alt={alt} width={TITLE_SIZE.width} height={TITLE_SIZE.height} isInteractive />
          {STEPS.map(step => {
            const kind = kindOf(state, step)
            const label = labelFor(step, kind)
            return (
              <Button key={step} plain label={label} onPress={() => press($, step).catch(() => undefined)}>
                {/* A still Svg: the app refuses the whole row for an interactive one inside a Button. */}
                <Svg source={stepSvg(step, kind)} alt={label} />
              </Button>
            )
          })}
          </Box>
          {strip}
        </Box>
      )
    }

    // A terminal has no SVG: plain text in the theme's colors. The marks say the state without bold or dim.
    const { Box, Text } = $.ui.resolve(e)
    const MARK = { current: '› ', done: '✓ ', dim: '' }
    return (
      <Box flexDirection="row" gap={1}>
        <Text dimColor>arcflow</Text>
        {STEPS.map(step => {
          const kind = kindOf(state, step)
          return (
            <Text bold={kind === 'current'} dimColor={kind === 'dim'}>
              {MARK[kind]}
              {step}
            </Text>
          )
        })}
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
