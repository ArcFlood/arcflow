// The plugin's type contract. `claude plugin validate` refuses imports here, so steps.ts imports from this file.
export type Step = 'spec' | 'plan' | 'build' | 'test' | 'review' | 'simplify' | 'checklist' | 'open pr'

// `done` holds the current step and every earlier step that has started, in lifecycle order.
export type State = { current?: Step; done: Step[] }

declare module 'claude-code' {
  interface PluginState {
    arcflow: { band: State }
  }
}
