import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { unzipSync, strFromU8 } from 'fflate'

const index = JSON.parse(readFileSync('index.json'))
const entry = index.plugins['smallbottle.compact-mode']
const release = entry.versions[entry.channels.latest]
const zip = readFileSync('pool/' + release.url.split('/').pop())
const files = unzipSync(zip)
test('repository metadata matches the downloadable plugin', () => {
    assert.equal(createHash('sha256').update(zip).digest('hex'), release.sha256)
    assert.equal(zip.length, release.size)
    assert.equal(JSON.parse(strFromU8(files['manifest.json'])).version, entry.channels.latest)
})

class RowManager {
    generate(args) { return args.row }
}
const original = RowManager.prototype.generate
const cleanups = []
const bundle = runInNewContext(strFromU8(files['index.js']), {
    plugin: p => p,
    valenced: {
        modules: { finders: {
            filters: { withName: name => name },
            getModules(name, callback) {
                assert.equal(name, 'RowManager')
                callback(RowManager)
                return () => {}
            },
        } },
        patcher: {
            instead(obj, key, patch) {
                const prev = obj[key]
                obj[key] = function (...args) { return patch.call(this, args, prev) }
                return () => { obj[key] = prev }
            },
        },
    },
})
bundle.default.start({ cleanup: fn => cleanups.push(fn) })
const manager = new RowManager()
const generate = (row, type = 0, isFirst = true) =>
    manager.generate({ row, message: { type }, isFirst })
const mention = { type: 'mention', id: '123' }
const message = Object.freeze({ username: 'Lee', timestamp: '12:34', content: [mention] })
const row = Object.freeze({ type: 1, message })
test('inline header preserves rich content and original data', () => {
    const result = generate(row)
    assert.equal(result.renderContentOnly, true)
    assert.equal(result.message.timestamp, null)
    const nodes = result.message.content
    assert.equal(nodes[0].content.trim(), '12:34')
    assert.equal(nodes[1].content[0].content, 'Lee')
    assert.equal(nodes[3], mention)
    assert.equal(generate(result), result)
    assert.equal(message.content.length, 1)
})
test('follow-ups stay aligned without a repeated label', () => {
    const followup = { ...message, timestamp: null }
    const result = generate({ type: 1, message: followup }, 0, false)
    assert.equal(result.renderContentOnly, true)
    assert.equal(result.message, followup)
})
test('special rows and incomplete data pass through', () => {
    for (const override of [{ tagText: 'APP' }, { referencedMessage: {} },
        { content: [] }, { username: null }, { timestamp: null }, { content: 'raw' }]) {
        const item = { type: 1, message: { ...message, ...override } }
        assert.equal(generate(item), item)
    }
    assert.equal(generate(row, 19), row)
    assert.equal(generate(undefined), undefined)
})
test('disabling removes the patch', () => {
    cleanups.reverse().forEach(fn => fn())
    assert.equal(RowManager.prototype.generate, original)
    assert.equal(generate(row), row)
})
