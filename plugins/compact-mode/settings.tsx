import Page from '@valenced/components/Page'
import { Design } from '@valenced/discord/design'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import { ScrollView } from 'react-native'
import { defaults, type DMSpacing, type Settings } from './layout'

const { TableRadioGroup, TableRadioRow, TableRowGroup, TableSwitchRow } = Design

const SettingsComponent: PluginSettingsComponent<{ jsonStorage: Settings }> = ({
    api: { jsonStorage: storage },
}) => {
    const settings = { ...defaults, ...storage.use() }
    const toggle = (key: Exclude<keyof Settings, 'dmSpacing'>, label: string, subLabel?: string) => (
        <TableSwitchRow label={label} subLabel={subLabel} value={settings[key]}
            onValueChange={value => storage.set({ [key]: value })} />
    )
    return (
        <Page>
            <ScrollView>
                <TableRowGroup title="Direct messages">
                    {toggle('hideDMAvatars', 'Hide DM profile pictures', 'Hide avatars in the conversation list, including group DMs. Reload to apply.')}
                </TableRowGroup>
                <TableRadioGroup<DMSpacing>
                    title="DM list spacing"
                    defaultValue={settings.dmSpacing}
                    onChange={dmSpacing => storage.set({ dmSpacing })}
                >
                    <TableRadioRow label="Discord default" value="default" />
                    <TableRadioRow label="Cozy" value="cozy" />
                    <TableRadioRow label="Compact" value="compact" />
                    <TableRadioRow label="Tight" value="tight" />
                </TableRadioGroup>
                <TableRowGroup title="Timestamp">
                    {toggle('showTime', 'Show time')}
                    {settings.showTime && <>
                        {toggle('small', 'Smaller time', '75% of message text on Android.')}
                        {toggle('gray', 'Gray time', 'Adjusts to light and dark text on Android.')}
                        {toggle('clockOnly', 'Time only', 'Hide date labels when a message time is available.')}
                        {settings.clockOnly && toggle('military', '24-hour clock')}
                    </>}
                </TableRowGroup>
                <TableRowGroup title="Message layout">
                    {toggle('media', 'Compact media posts', 'Hide the sender avatar on pictures and files without captions.')}
                    {toggle('replies', 'Compact replies', 'Keep the quoted preview above the compact author line.')}
                    {toggle('bold', 'Bold author names')}
                    {toggle('colon', 'Colon after author')}
                    {toggle('tight', 'Tighter spacing', 'Use one space between the time, name and message.')}
                </TableRowGroup>
            </ScrollView>
        </Page>
    )
}
export default SettingsComponent
