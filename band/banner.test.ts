import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { BANNER, bannerSvg } from './banner.ts'

test('the committed banner matches svg.ts: run node band/banner.ts if this fails', () => {
  assert.equal(readFileSync(BANNER, 'utf8'), bannerSvg())
})
