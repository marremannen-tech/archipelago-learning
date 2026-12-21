import { passageTheme } from './passage'
import { titleTheme } from './theme'
import { rate, samples } from './samples.ts'

onmessage = ({data:withTheme}:MessageEvent<boolean|'passage'>)=>{
    if (withTheme==='passage') {
        const track = passageTheme(rate)
        postMessage(track,{transfer:[track.buffer]})
        return
    }
    const bank = samples()
    const theme = withTheme ? titleTheme(rate) : undefined
    const transfer = Object.values(bank).map(data=>data.buffer)
    if (theme) transfer.push(theme.buffer)
    postMessage({bank,theme},{transfer})
}
