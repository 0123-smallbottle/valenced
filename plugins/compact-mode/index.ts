import { patchDMList } from './dmList'
import { JsonStorageUpdateMode } from '@valenced/json-storage'
import { getModules } from '@valenced/modules/finders'
import { withName } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import SettingsComponent from './settings'
import { compact, defaults, type Settings, type Row, type GenerateArgs } from './layout'

interface RowManager {
    prototype: { generate(args: GenerateArgs): Row }
}

export default plugin<{ jsonStorage: Settings }>({
    SettingsComponent,
    jsonStorage: { load: true, default: defaults },
    start({ cleanup, jsonStorage, plugin }) {
        patchDMList(
            cleanup,
            () => jsonStorage.use()?.hideDMAvatars === true,
            () => jsonStorage.cache?.dmSpacing ?? defaults.dmSpacing,
        )
        cleanup(jsonStorage.subscribe((_, mode) => {
            if (mode !== JsonStorageUpdateMode.Load) plugin.requireReload()
        }))
        cleanup(getModules(withName<RowManager>('RowManager'), ({ prototype }) => {
            if (typeof prototype?.generate !== 'function') return
            cleanup(instead(prototype, 'generate', function (args, original) {
                const row = original.apply(this, args)
                return compact(row, args[0], { ...defaults, ...jsonStorage.cache })
            }))
        }))
    },
})
