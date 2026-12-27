import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  apply,
  GUIDANCE_ORDER,
  GUIDANCE_SECTION,
  inject,
  name,
  PLAIN_STATEMENT_GUIDANCE,
} from '../index.js'

const root = new URL('../', import.meta.url)
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

test('manifest declares one dependency-free host bundle for this DSH version', () => {
  const pkg = readJson('package.json')
  assert.equal(pkg.name, name)
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, 'index.js')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./guidance'], './lib/guidance.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.icon, './icon.svg')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.engines.dsh, '^0.4.0-rc.1')
  assert.equal(pkg.dependencies, undefined)
  for (const item of ['index.js', 'lib', 'cordis.patch.yml', 'icon.svg', 'README.md']) {
    assert.ok(pkg.files.includes(item), `missing from package files: ${item}`)
  }
})

test('bundle patch inserts only the new plugin', () => {
  const patch = readFileSync(new URL('cordis.patch.yml', root), 'utf8')
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /^\s+- id: dsh-report-expression-revision$/m)
  assert.match(patch, /^\s+name: dsh-report-expression-revision$/m)
  assert.equal(patch.match(/^\s+- id:/gm)?.length, 1)
  assert.doesNotMatch(patch, /dsh-plain-statements|dsh-outcome-writing|dsh-humanizer:/)
})

test('localizations, icon, and readme are usable', () => {
  for (const locale of ['zh', 'en']) {
    const { meta } = readJson(`locale/${locale}.json`)
    assert.ok(meta.title.length > 0)
    assert.ok(meta.description.length > 0)
  }
  const zh = readJson('locale/zh.json')
  assert.equal(zh.meta.title, 'dsh-报告的表达与修正')
  assert.equal(readJson('locale/en.json').meta.title, 'dsh-报告的表达与修正')
  assert.match(zh.meta.description, /设问/)
  const icon = readFileSync(new URL('icon.svg', root), 'utf8')
  assert.match(icon, /^<svg\b[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/)
  assert.doesNotMatch(icon, /<(?:style|script|text|image|foreignObject)\b/i)
  assert.doesNotMatch(icon, /\bon\w+\s*=/i)
  assert.equal((icon.match(/<path\b/g) ?? []).length, 3)
  assert.equal((icon.match(/<circle\b/g) ?? []).length, 1)
  const readme = readFileSync(new URL('README.md', root), 'utf8')
  assert.match(readme, /^# dsh-报告的表达与修正/m)
  assert.match(readme, /拒绝设问腔/)
  assert.match(readme, /内部标识为 `dsh-report-expression-revision`/)
  assert.match(readme, /旧包名 `dsh-plain-statements` 已停用/)
})

test('apply registers exactly one late systemPrompt section and returns nothing else', () => {
  const calls = []
  const unexpected = () => {
    throw new Error('the plugin must not access other services')
  }
  const fakeContext = {
    get tools() {
      unexpected()
    },
    get skills() {
      unexpected()
    },
    systemPrompt: {
      section(section) {
        calls.push(section)
        return () => {}
      },
    },
  }
  assert.deepEqual(inject, ['systemPrompt'])
  assert.equal(apply(fakeContext), undefined)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].name, GUIDANCE_SECTION)
  assert.equal(calls[0].order, GUIDANCE_ORDER)
  assert.equal(calls[0].text, PLAIN_STATEMENT_GUIDANCE)
  assert.equal(calls[0].complete, undefined)
  assert.ok(GUIDANCE_ORDER > 9800, 'must follow dsh-humanizer late guidance')
})

test('guidance keeps every requirement explicit, has no questions, and stays compact', () => {
  const text = PLAIN_STATEMENT_GUIDANCE
  assert.ok(text.startsWith('## dsh-报告的表达与修正\n'))
  assert.ok(text.length > 800)
  assert.ok(text.length < 1800)
  assert.doesNotMatch(text, /[?？]/)
  for (const required of [
    '以正面陈述为主体',
    '解释、总结和汇报中尽量不用设问句',
    '怎么做”“怎么记”“为什么重要',
    '标题只负责定位',
    '不接冒号解释、口号或押韵总结',
    '标注只在必要时使用',
    '不要每页、每段都加标签',
    '网络黑话、营销隐喻、俏皮话或押韵口号',
    '学习成果要写具体，但不硬套句式',
    '例题、案例、练习、课件制作和其他任务',
    '少改已经清楚的内容',
    '不把这份准则当成输出模板或改稿说明',
  ]) {
    assert.ok(text.includes(required), `missing guidance requirement: ${required}`)
  }
})
