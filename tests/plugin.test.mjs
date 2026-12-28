import test from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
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
const jsx = (type, props) => ({ type, props })
const runtime = { jsx, jsxs: jsx }
const avatarModule = { default: React.memo(function MessagesItemChannelAvatar({ channel }) {
    return channel.type === 3 ? 'group picture ' : 'picture '
}) }
const originalAvatar = avatarModule.default.type
const sizesModule = {
    getMessagesItemChannelSizes(scale) {
        const label = 20 * scale
        const labelSecondary = 16 * scale
        return Object.freeze({ label, labelSecondary, avatar: 32, padding: 16,
            height: Math.max(32, label + labelSecondary) + 17 })
    },
}
const originalSizes = sizesModule.getMessagesItemChannelSizes
let pending
let lazy = false
function getModuleWithImportedPath(path, callback) {
    if (path === 'modules/main_tabs_v2/native/tabs/messages/items/MessagesItemChannel.tsx') {
        callback(sizesModule)
        return () => {}
    }
    assert.equal(path, 'modules/main_tabs_v2/native/tabs/messages/items/channel/MessagesItemChannelAvatar.tsx')
    if (lazy) pending = callback
    else callback(avatarModule)
    return () => { pending = undefined }
}
const bundle = runInNewContext(strFromU8(files['index.js']), {
    plugin: p => p,
    valenced: {
        react: { React, ReactJSXRuntime: runtime, ReactNative: { ScrollView: 'scroll' } },
        components: { Page: 'page' },
        discord: { utils: { modules: { finders: { getModuleWithImportedPath } } }, design: { Design: { TableRadioGroup: 'radioGroup', TableRadioRow: 'radio', TableRowGroup: 'group', TableSwitchRow: 'switch' } } },
        jsonStorage: { JsonStorageUpdateMode: { Load: 0 } },
        modules: { finders: {
            filters: { withName: name => name },
            getModules(name, callback) {
                assert.equal(name, 'RowManager')
                callback(RowManager)
                return () => {}
            },
        } },
        patcher: {
            after(obj, key, patch) {
                const prev = obj[key]
                obj[key] = (...args) => patch(prev(...args))
                return () => { obj[key] = prev }
            },
            instead(obj, key, patch) {
                const prev = obj[key]
                obj[key] = function (...args) { return patch.call(this, args, prev) }
                return () => { obj[key] = prev }
            },
        },
    },
})
let notify
let reloads = 0
const storage = {
    cache: { ...bundle.default.jsonStorage.default },
    subscribe(fn) { notify = fn; return () => {} },
    use() { return this.cache },
    set(values) { Object.assign(this.cache, values); notify(values, 1) },
}
bundle.default.start({ cleanup: fn => cleanups.push(fn), jsonStorage: storage,
    plugin: { requireReload() { reloads++ } } })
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
    assert.equal(nodes[0].content.trim(), '\u2063\ufe0312:34\u2063')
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
    for (const override of [{ tagText: 'APP' }, { executedCommand: {} },
        { content: [] }, { username: null }, { timestamp: null }, { content: 'raw' }]) {
        const item = { type: 1, message: { ...message, ...override } }
        assert.equal(generate(item), item)
    }
    assert.equal(generate(row, 7), row)
    assert.equal(generate(undefined), undefined)
})
test('Android plugin contains executable DEX and no compile-only API classes', () => {
    const dex = unzipSync(files['plugin.jar'])['classes.dex']
    const data = Buffer.from(dex)
    assert.equal(data.toString('ascii', 0, 3), 'dex')
    assert.ok(data.includes('Lsmallbottle/compact/CompactMode;'))
    const classes = data.readUInt32LE(96)
    for (let i = 0; i < classes; i++) {
        const type = data.readUInt32LE(data.readUInt32LE(100) + i * 32)
        const name = data.readUInt32LE(data.readUInt32LE(68) + type * 4)
        const offset = data.readUInt32LE(data.readUInt32LE(60) + name * 4)
        assert.ok(data.toString('utf8', offset + 1, offset + 22).startsWith('Lsmallbottle/compact/'))
    }
})
test('server photos, captioned images, replies and image replies preserve their payloads', () => {
    const attachments = [{ filename: 'photo.jpg' }]
    const referencedMessage = { message: { username: 'Kai', content: [mention] } }
    for (const content of [undefined, null, [], [mention]]) {
        for (const reply of [true, false]) {
            const item = { type: 1, message: { ...message, content, guildId: '55',
                attachments, referencedMessage: reply ? referencedMessage : undefined } }
            const result = generate(item, reply ? 19 : 0)
            assert.equal(result.renderContentOnly, true)
            assert.equal(result.message.timestamp, null)
            assert.equal(result.message.attachments, attachments)
            assert.equal(result.message.referencedMessage, item.message.referencedMessage)
            assert.equal(result.message.content[1].content[0].content, 'Lee')
            if (content?.length) assert.equal(result.message.content.at(-1), mention)
        }
    }
    const quote = { type: 1, message: { ...message, referencedMessage } }
    assert.equal(generate(quote, 19).message.referencedMessage, referencedMessage)
    assert.equal(generate(quote, 19).renderContentOnly, true)
})
test('settings switches update layout and request reload only after changes', () => {
    notify({}, 0)
    assert.equal(reloads, 0)
    const controls = {}
    function visit(node) {
        if (Array.isArray(node)) return node.forEach(visit)
        if (!node?.props) return
        if (node.type === 'switch') controls[node.props.label] = node.props.onValueChange
        visit(node.props.children)
    }
    visit(bundle.default.SettingsComponent({ api: { jsonStorage: storage } }))
    assert.equal(Object.keys(controls).length, 11)
    assert.equal(storage.cache.hideDMAvatars, false)
    controls['Hide DM profile pictures'](true)
    assert.equal(storage.cache.hideDMAvatars, true)
    const timed = { type: 1, message: { ...message, rawMilliseconds: new Date(2025, 0, 2, 13, 4).getTime() } }
    controls['Smaller time'](false)
    controls['Gray time'](false)
    assert.equal(generate(timed).message.content[0].content.trim(), '13:04')
    controls['24-hour clock'](false)
    assert.equal(generate(timed).message.content[0].content.trim(), '1:04 PM')
    controls['Time only'](false)
    assert.equal(generate(timed).message.content[0].content.trim(), '12:34')
    controls['Show time'](false)
    controls['Bold author names'](false)
    controls['Colon after author'](true)
    controls['Tighter spacing'](true)
    const nodes = generate(row).message.content
    assert.equal(nodes[0].content, 'Lee')
    assert.equal(nodes[1].content, ': ')
    controls['Compact replies'](false)
    controls['Compact media posts'](false)
    assert.equal(generate(row, 19), row)
    const photo = { type: 1, message: { ...message, attachments: [{}], content: [] } }
    assert.equal(generate(photo), photo)
    assert.equal(reloads, 11)
})
test('DM spacing presets preserve the avatar, both text lines and the divider', () => {
    const page = bundle.default.SettingsComponent({ api: { jsonStorage: storage } })
    const group = page.props.children.props.children.find(node => node.props.title === 'DM list spacing')
    assert.equal(group.props.defaultValue, 'compact')
    const options = group.props.children.map(option => option.props.value)
    assert.equal(options.join(','), 'default,cozy,compact,tight')
    for (const value of options) {
        group.props.onChange(value)
        assert.equal(storage.cache.dmSpacing, value)
        const padding = { default: 16, cozy: 12, compact: 8, tight: 5 }[value]
        for (const scale of [0.75, 1, 1.5, 2]) {
            for (const hidden of [true, false]) {
                storage.cache.hideDMAvatars = hidden
                const sizes = sizesModule.getMessagesItemChannelSizes(scale)
                assert.equal(sizes.padding, padding)
                assert.equal(sizes.height, Math.max(32, 36 * scale) + padding + 1)
                assert.equal(sizes.label, 20 * scale)
                assert.equal(sizes.labelSecondary, 16 * scale)
                assert.equal(sizes.avatar, 32)
            }
        }
    }
    delete storage.cache.dmSpacing
    assert.equal(sizesModule.getMessagesItemChannelSizes(1).padding, 8)
})
test('disabling removes the patch', () => {
    cleanups.reverse().forEach(fn => fn())
    assert.equal(RowManager.prototype.generate, original)
    assert.equal(sizesModule.getMessagesItemChannelSizes, originalSizes)
    assert.equal(generate(row), row)
})

test('Messages tab hides the shared memoized avatar for both DM types, including lazy loads', () => {
    const h = React.createElement
    function MessagesItemChannelBase({ channel }) {
        return h('div', null, '2 unread • ',
            h(avatarModule.default, { channel, hasUnreadMessages: true, muted: false }),
            'Lee • Hello')
    }
    const render = type => renderToStaticMarkup(h(MessagesItemChannelBase, { channel: { type } }))
    assert.equal(avatarModule.default.type, originalAvatar)
    for (const delayed of [false, true]) {
        const undo = []
        lazy = delayed
        const settings = { ...storage, cache: { hideDMAvatars: false } }
        bundle.default.start({ cleanup: (...fns) => undo.push(...fns), jsonStorage: settings,
            plugin: { requireReload() {} } })
        if (delayed) pending(avatarModule)
        assert.equal(render(1), '<div>2 unread • picture Lee • Hello</div>')
        settings.cache.hideDMAvatars = true
        for (const type of [1, 3]) assert.equal(render(type), '<div>2 unread • Lee • Hello</div>')
        assert.equal(renderToStaticMarkup(h(originalAvatar, {channel: {type: 1}})), 'picture ')
        settings.cache.hideDMAvatars = false
        assert.equal(render(3), '<div>2 unread • group picture Lee • Hello</div>')
        undo.reverse().forEach(fn => fn())
        assert.equal(avatarModule.default.type, originalAvatar)
        assert.equal(pending, undefined)
    }
})
