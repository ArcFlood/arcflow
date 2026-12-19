import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { BANNER, bannerSvg } from './banner.ts'

test('the band has no color strips above or below the steps', () => {
  const banner = bannerSvg()
  assert.match(banner, /^<svg [^>]*height="36">/)
  assert.doesNotMatch(banner, /data-stripe/)
})

test('the committed banner matches svg.ts: run node band/banner.ts if this fails', () => {
  assert.equal(readFileSync(BANNER, 'utf8'), bannerSvg())
})
