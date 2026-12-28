import { getModules } from '@valenced/modules/finders'
import { withName } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import { compact, type Row, type GenerateArgs } from './layout'

interface RowManager {
    prototype: { generate(args: GenerateArgs): Row }
}

export default plugin({
    start({ cleanup }) {
        cleanup(getModules(withName<RowManager>('RowManager'), ({ prototype }) => {
            if (typeof prototype?.generate !== 'function') return
            cleanup(instead(prototype, 'generate', function (args, original) {
                const row = original.apply(this, args)
                return compact(row, args[0])
            }))
        }))
    },
})
