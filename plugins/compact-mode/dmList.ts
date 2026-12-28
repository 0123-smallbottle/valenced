import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import { instead } from '@valenced/patcher'
import { createElement, type FunctionComponent } from 'react'

// The Fast, Flash and Legend lists share this memoized avatar. Its siblings
// render the unread indicator and message preview, so leave the row intact.
const avatarPath = 'modules/main_tabs_v2/native/tabs/messages/items/channel/MessagesItemChannelAvatar.tsx'
type Avatar = FunctionComponent<Record<string, unknown>>
type AvatarModule = { default: { type: Avatar } }

export function patchDMList(
    cleanup: (undo: () => void) => void,
    useHidden: () => boolean,
) {
    cleanup(getModuleWithImportedPath<AvatarModule>(avatarPath, mod => {
        const avatar = mod.default
        if (typeof avatar?.type !== 'function') return
        cleanup(instead(avatar, 'type', ([props], original) => {
            // Mount the original separately so toggling never changes the hook order.
            return useHidden() ? null : createElement(original, props)
        }))
    }))
}
