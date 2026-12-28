import { after } from '@valenced/patcher'
import { ReactJSXRuntime } from '@valenced/react'
import { createContext, createElement, useContext, type ReactElement } from 'react'

// DM rows can render the avatar several components below the list item.
// Context follows those children without changing Discord's shared user data.
const InDMList = createContext(false)

function DMAvatar({ original }: { original: ReactElement }) {
    return useContext(InDMList) ? null : original
}

interface Component {
    displayName?: string
    name?: string
    type?: Component
    render?: Component
}

const list = /^(?:Redesign|Mobile|Recent|Favorite|Pinned|Animated)*(?:DMs?|DirectMessages?|PrivateChannels?|DMChannel|GroupDM)(?:s?List(?:Item|Row|Entry|Cell|Content)?|Row|Item|Cell|ListItemRow|ChannelRow|ChannelListItem|ChannelListRow)$/i
const avatar = /^(?:Animated|Masked|User|Channel|DM|GroupDM|PrivateChannel|DMChannel|DirectMessage|GuildMember|Smart|Typing|Status|Decorated|Default|Profile)*Avatar(?:WithStatus|WithPresence|WithDecoration|Stack|Icon|Container|Wrapper)?$/i

function classify(type: Component): 'list' | 'avatar' | 'channel' | 'other' {
    for (let depth = 0; type && depth < 4; depth++) {
        const name = type.displayName || type.name
        if (name && list.test(name)) return 'list'
        if (name && /^(PrivateChannel|DMChannel|DirectMessage|GroupDM|ChannelRow|ChannelListItem|ChannelListRow|ConversationRow|ConversationListItem|MessagesListItem)$/.test(name)) return 'channel'
        if (name && avatar.test(name)) return 'avatar'
        const inner = type.type ?? type.render
        if (!inner) break
        type = inner
    }
    return 'other'
}

export function patchDMList() {
    const kinds = new WeakMap<object, ReturnType<typeof classify>>()
    function wrap(element: ReactElement) {
        const type = element?.type
        if (!type || (typeof type !== 'function' && typeof type !== 'object')) return element
        let kind: ReturnType<typeof classify> | undefined = kinds.get(type)
        if (!kind) {
            kind = classify(type as Component)
            kinds.set(type, kind)
        }
        if (kind === 'channel') {
            const props = element.props as { channel?: { type?: number } }
            const channel = props?.channel?.type
            if (channel !== 1 && channel !== 3) return element
        }
        if (kind === 'list' || kind === 'channel') {
            return createElement(InDMList.Provider, { key: element.key, value: true }, element)
        }
        if (kind === 'avatar')
            return createElement(DMAvatar, { key: element.key, original: element })
        return element
    }
    return [after(ReactJSXRuntime, 'jsx', wrap), after(ReactJSXRuntime, 'jsxs', wrap)]
}
