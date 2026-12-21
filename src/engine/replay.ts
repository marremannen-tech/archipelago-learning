import type { Adventure } from '../adventure/adventure'

const key = 'archipelago-learning:adventure:den-forsvunna-ritningen:replay'
const sound = ()=>document.querySelector<HTMLInputElement>('#sound-enabled')!
const volume = ()=>document.querySelector<HTMLInputElement>('#volume')!
const quality = ()=>document.querySelector<HTMLSelectElement>('#quality')!

// Carry preferences across the internal reload, never across tabs.
export function restart(game:Adventure,music:boolean) {
    try {
        sessionStorage.setItem(key,JSON.stringify({sound:sound().checked,volume:volume().value,quality:quality().value,music}))
        if (game.restart()) {
            location.reload()
            return true
        }
        sessionStorage.removeItem(key)
    } catch { return false }
    return false
}

export function takeReplay() {
    try {
        const raw = sessionStorage.getItem(key)
        if (!raw) return
        sessionStorage.removeItem(key)
        const settings = JSON.parse(raw)
        if (typeof settings?.sound!=='boolean' || typeof settings.music!=='boolean') return
        sound().checked = settings.sound
        volume().value = settings.volume
        return {music:settings.music as boolean,quality:String(settings.quality)}
    } catch { return undefined }
}

export function playSession(game:Adventure,pause:HTMLDialogElement) {
    let playing = false, away = false
    let timer:number|undefined
    function sync() {
        const active = playing && !away && !document.hidden && !pause.open && !game.finale.finished
        game.checkpoint(active)
        if (active && timer===undefined) {
            timer = window.setInterval(sync,15000)
        } else if (!active && timer!==undefined) {
            clearInterval(timer)
            timer = undefined
        }
    }
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pagehide',()=>{ away = true; sync() })
    window.addEventListener('pageshow',()=>{ away = false; sync() })
    new MutationObserver(sync).observe(pause,{attributeFilter:['open']})
    return (active:boolean)=>{ playing = active; sync() }
}
