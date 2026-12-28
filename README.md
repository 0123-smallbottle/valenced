# Compact Mode for Valenced

A Discord mobile plugin that moves the timestamp and bold author name onto the first line of ordinary text messages. Consecutive messages stay grouped. Replies, system messages, tagged app messages and attachment-only posts keep their native layout.

## Install

1. Open Discord with [Valenced](https://github.com/Valenced/valenced) installed. Go to **Settings → Valenced → Plugins** and tap the gear.
2. Paste the following into **Repository URL** and tap **Add repository**.

   ```text
   https://raw.githubusercontent.com/0123-smallbottle/valenced/main/index.json
   ```
3. Return to **Plugins**, tap **+**, search for **Compact Mode**, install it and enable it. Reopen your channel or restart Discord to redraw existing messages.

For a manual install, [download the ZIP](https://raw.githubusercontent.com/0123-smallbottle/valenced/main/pool/smallbottle.compact-mode@1.0.0.zip) without extracting it. Go to **Plugins → gear → Advanced → Install from file** and select the ZIP.

## Compatibility

Experimental. Tested with simulated message rows, not on a phone. The plugin relies on Discord's native handling of timestamps and content-only rows. Layout and avatar visibility may vary across versions and platforms. The inline name is text, so it may lack the usual profile shortcut. Disable the plugin and restart Discord to restore the original layout.

## Development

With Bun and Node.js 24 installed, run `bun install --frozen-lockfile`, `bun run build`, then `bun run test`. The tests load the bundled script from the ZIP and check the index checksum and patch behavior. Bump the manifest version before publishing an update.
