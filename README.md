# Compact Mode for Valenced

A Discord mobile plugin that moves the timestamp and bold author name onto the first line of chat messages. Consecutive messages stay grouped. Version 1.1.0 also compacts photo-only messages and replies, retaining the original media and quoted preview. System messages and tagged app messages keep their native layout.

## Update and customize

Open **Settings → Valenced → Plugins → gear → Check for updates**, apply the Compact Mode update and restart Discord. If you installed from a file, use the updated ZIP below.

In version 1.2.1, open **Compact Mode → Direct messages → Hide DM profile pictures** and reload Discord. This optional switch starts off. It targets avatars in the conversation list, including group DMs. The plugin targets the Messages tab’s shared MessagesItemChannelAvatar component. This also hides the presence indicator drawn on the picture. Turn it off and reload to restore the default list.

Open **Compact Mode** settings from the plugin list. The timestamp appears on the left. On Android it defaults to 75% size and adapts its gray to the text brightness. You can hide it, change the clock format, restore Discord’s date labels, adjust author weight, add a colon, tighten spacing, and switch compact replies and media posts on or off. Reload when prompted to redraw cached messages.

## Install

1. Open Discord with [Valenced](https://github.com/Valenced/valenced) installed. Go to **Settings → Valenced → Plugins** and tap the gear.
2. Paste the following into **Repository URL** and tap **Add repository**.

   ```text
   https://raw.githubusercontent.com/0123-smallbottle/valenced/main/index.json
   ```
3. Return to **Plugins**, tap **+**, search for **Compact Mode**, install it and enable it. Reopen your channel or restart Discord to redraw existing messages.

For a manual install, [download the ZIP](https://raw.githubusercontent.com/0123-smallbottle/valenced/main/pool/smallbottle.compact-mode@1.2.1.zip) without extracting it. Go to **Plugins → gear → Advanced → Install from file** and select the ZIP.

## Compatibility

Experimental. Tested with simulated message rows, not on a phone. The plugin relies on Discord's native handling of timestamps and content-only rows. Layout and avatar visibility may vary across versions and platforms. The inline name is text, so it may lack the usual profile shortcut. Disable the plugin and restart Discord to restore the original layout.

## Development

Use Bun, Node.js 24 and JDK 17. Set `JAVA_HOME`, `ANDROID_HOME` (platform 36, build tools 36.0.0), `KOTLIN_JAR` (kotlin-stdlib 2.4.10) and `XPOSED_JAR` (Xposed API 82). The two Java interfaces to Valenced in native/api are compile-only signatures. Only smallbottle.compact classes enter the DEX.

To build, run `bun install --frozen-lockfile`, `bun run build`, then `bun run test`. The tests load the bundled script from the ZIP and check the index checksum and patch behavior. Bump the manifest version before publishing an update.

Test the timestamp boundaries and color selection separately with:

```sh
javac -d build/test native/src/Timestamp.java tests/TimestampTest.java
java -ea -cp build/test smallbottle.compact.TimestampTest
```
