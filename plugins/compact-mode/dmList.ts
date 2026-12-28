import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import type { DMSpacing } from './layout'
import { after, instead } from '@valenced/patcher'
import { createElement, type FunctionComponent } from 'react'

// The Fast, Flash and Legend lists share this memoized avatar. Its siblings
// render the unread indicator and message preview, so leave the row intact.
const avatarPath = 'modules/main_tabs_v2/native/tabs/messages/items/channel/MessagesItemChannelAvatar.tsx'
type Avatar = FunctionComponent<Record<string, unknown>>
type AvatarModule = { default: { type: Avatar } }

const sizesPath = 'modules/main_tabs_v2/native/tabs/messages/items/MessagesItemChannel.tsx'
interface Sizes {
    height: number
    padding: number
    label: number
    labelSecondary: number
    avatar: number
}
type RowModule = { getMessagesItemChannelSizes(scale: number): Sizes }

const padding = { cozy: 12, compact: 8, tight: 5 }

// Discord adds padding and a one-point divider to the taller of the two
// text lines together or the avatar. Keep the full content and divider.
function resize(sizes: Sizes, spacing: DMSpacing): Sizes {
    if (spacing === 'default' || !sizes) return sizes
    const target = padding[spacing]
    const content = Math.max(sizes.avatar, sizes.label + sizes.labelSecondary)
    const reduction = Math.min(sizes.padding - target, sizes.height - content - target - 1)
    if (!Number.isFinite(reduction) || reduction <= 0) return sizes
    return { ...sizes, height: sizes.height - reduction, padding: sizes.padding - reduction }
}

export function patchDMList(
    cleanup: (undo: () => void) => void,
    useHidden: () => boolean,
    getSpacing: () => DMSpacing,
) {
    // The same measurement drives list offsets, placeholders and visible rows.
    cleanup(getModuleWithImportedPath<RowModule>(sizesPath, mod => {
        if (typeof mod.getMessagesItemChannelSizes !== 'function') return
        cleanup(after(mod, 'getMessagesItemChannelSizes', sizes => resize(sizes, getSpacing())))
    }))
    cleanup(getModuleWithImportedPath<AvatarModule>(avatarPath, mod => {
        const avatar = mod.default
        if (typeof avatar?.type !== 'function') return
        cleanup(instead(avatar, 'type', ([props], original) => {
            // Mount the original separately so toggling never changes the hook order.
            return useHidden() ? null : createElement(original, props)
        }))
    }))
}
