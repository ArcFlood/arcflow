import type { State } from './steps.ts'

declare module 'claude-code' {
  interface PluginState {
    arcflow: { band: State }
  }
}
