import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPageStore } from './page-store.ts'

test('a page is asked for once, also while it is still loading', async () => {
  const asked: string[] = []
  const page = createPageStore((address) => {
    asked.push(address)
    return Promise.resolve(`html of ${address}`)
  })
  const both = await Promise.all([page('/docs/install'), page('/docs/install')])
  assert.deepEqual(both, ['html of /docs/install', 'html of /docs/install'])
  await page('/docs/install')
  await page('/docs/changelog?area=github')
  assert.deepEqual(asked, ['/docs/install', '/docs/changelog?area=github'])
})

test('an old page is asked for again', async () => {
  let time = 0
  let asked = 0
  const page = createPageStore(
    () => {
      asked += 1
      return Promise.resolve('html')
    },
    () => time
  )
  await page('/docs')
  time = 4 * 60 * 1000
  await page('/docs')
  assert.equal(asked, 1)
  time = 5 * 60 * 1000
  await page('/docs')
  assert.equal(asked, 2)
})

test('a page that could not be loaded is not kept', async () => {
  const answers = [Promise.reject(new Error('offline')), Promise.resolve(undefined)]
  const page = createPageStore(() => answers.shift() ?? Promise.resolve('html'))
  assert.equal(await page('/docs'), undefined)
  assert.equal(await page('/docs'), undefined)
  assert.equal(await page('/docs'), 'html')
})
