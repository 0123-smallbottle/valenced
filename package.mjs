import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { zipSync } from 'fflate'

const dir = 'plugins/compact-mode'
const manifest = readFileSync(dir + '/manifest.json')
const { id, version } = JSON.parse(manifest)
mkdirSync('pool', { recursive: true })
writeFileSync(`pool/${id}@${version}.zip`, zipSync({
    'manifest.json': manifest,
    'plugin.jar': readFileSync(dir + '/build/native/plugin.jar'),
    'index.js': readFileSync(dir + '/build/js/index.js'),
}, { mtime: new Date(2020, 0, 1) }))
