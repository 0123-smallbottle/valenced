export interface GenerateArgs {
    isFirst?: boolean
    message?: { type: number }
}

export interface Row {
    type: number
    renderContentOnly?: boolean
    messageFrame?: unknown
    message?: {
        username?: string
        timestamp?: string | null
        content?: unknown[]
        referencedMessage?: unknown
        executedCommand?: unknown
        tagText?: string
        opTagText?: string
        isFirstForumPostMessage?: boolean
        threadStarterMessageHeader?: string
    }
}

const text = (content: string) => ({ type: 'text', content })

export function compact(row: Row, args: GenerateArgs): Row {
    const m = row?.message
    // Keep native headers where they carry additional context or trust badges.
    if (row?.type !== 1 || args?.message?.type !== 0 || !m ||
        row.renderContentOnly || row.messageFrame || m.referencedMessage ||
        m.executedCommand || m.tagText || m.opTagText || m.isFirstForumPostMessage ||
        m.threadStarterMessageHeader || !Array.isArray(m.content) || !m.content.length)
        return row

    // Native chat treats a missing timestamp as continuation of a message group.
    // Align existing continuations without repeating the author's name.
    if (m.timestamp == null)
        return args.isFirst === false ? { ...row, renderContentOnly: true } : row

    if (typeof m.timestamp !== 'string' || !m.timestamp.trim() ||
        typeof m.username !== 'string' || !m.username.trim()) return row

    // Only change the generated view model. Keep the original rich text nodes.
    return {
        ...row,
        renderContentOnly: true,
        message: {
            ...m,
            timestamp: null,
            content: [
                text(m.timestamp + '  '),
                { type: 'strong', content: [text(m.username)] },
                text('  '),
                ...m.content,
            ],
        },
    }
}
