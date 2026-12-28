export interface GenerateArgs {
    isFirst?: boolean
    message?: { type: number; id?: string }
}

export interface Row {
    type: number
    renderContentOnly?: boolean
    messageFrame?: unknown
    message?: {
        rawMilliseconds?: number
        username?: string
        timestamp?: string | null
        content?: unknown[] | null
        attachments?: unknown[]
        embeds?: unknown[]
        stickers?: unknown[]
        referencedMessage?: unknown
        executedCommand?: unknown
        tagText?: string
        opTagText?: string
        isFirstForumPostMessage?: boolean
        threadStarterMessageHeader?: string
    }
}

const text = (content: string) => ({ type: 'text', content })

export type DMSpacing = 'default' | 'cozy' | 'compact' | 'tight'

export const defaults = {
    dmSpacing: 'compact' as DMSpacing,
    hideDMAvatars: false,
    showTime: true, small: true, gray: true, clockOnly: true,
    media: true, replies: true, military: true, bold: true, colon: false, tight: false,
}
export type Settings = typeof defaults

function timestamp(label: string, millis: number | undefined, options: Settings) {
    if (options.clockOnly && millis && Number.isFinite(millis)) {
        const date = new Date(millis)
        if (!isNaN(date.getTime())) {
            const h = date.getHours()
            const minutes = String(date.getMinutes()).padStart(2, '0')
            label = options.military
                ? String(h).padStart(2, '0') + ':' + minutes
                : (h % 12 || 12) + ':' + minutes + (h < 12 ? ' AM' : ' PM')
        }
    }
    // Invisible delimiters for Android's SpannableStringBuilder hook.
    const flags = (options.small ? 1 : 0) | (options.gray ? 2 : 0)
    return flags && label.length <= 96
        ? '\u2063' + String.fromCharCode(0xfe00 + flags) + label + '\u2063'
        : label
}

export function compact(row: Row, args: GenerateArgs, options: Settings): Row {
    const m = row?.message
    const type = args?.message?.type
    const reply = type === 19 || !!m?.referencedMessage
    // Keep native headers where they carry additional context or trust badges.
    if (row?.type !== 1 || (type !== 0 && type !== 19) || !m ||
        row.renderContentOnly || row.messageFrame || (reply && !options.replies) ||
        m.executedCommand || m.tagText || m.opTagText || m.isFirstForumPostMessage ||
        m.threadStarterMessageHeader || (m.content != null && !Array.isArray(m.content)))
        return row

    const content = m.content ?? []
    const hasMedia = [m.attachments, m.embeds, m.stickers].some(items => Array.isArray(items) && items.length)
    if (!content.length && (!hasMedia || !options.media))
        return row

    // Native chat treats a missing timestamp as continuation of a message group.
    // Align existing continuations without repeating the author's name.
    if (m.timestamp == null)
        return args.isFirst === false ? { ...row, renderContentOnly: true } : row

    if (typeof m.timestamp !== 'string' || !m.timestamp.trim() ||
        typeof m.username !== 'string' || !m.username.trim()) return row

    // Use the message creation time when Discord only provides a localized date label.
    const id = args.message?.id
    const millis = m.rawMilliseconds ?? (id && /^\d{17,20}$/.test(id)
        ? Math.floor(Number(id) / 4194304) + 1420070400000 : undefined)
    const gap = options.tight ? ' ' : '  '
    const author = text(m.username)
    // Only change the generated view model. Keep the original rich text nodes.
    return {
        ...row,
        renderContentOnly: true,
        message: {
            ...m,
            timestamp: null,
            content: [
                ...(options.showTime ? [text(timestamp(m.timestamp, millis, options) + gap)] : []),
                options.bold ? { type: 'strong', content: [author] } : author,
                ...(content.length ? [text((options.colon ? ':' : '') + gap), ...content] : []),
            ],
        },
    }
}
