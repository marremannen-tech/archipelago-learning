import './touch.css'

export function touchControls(paused:()=>boolean) {
    const held = new Map<number, HTMLButtonElement>()
    const keys = new Set<string>()
    function sync() {
        keys.clear()
        for (const button of held.values()) keys.add(button.dataset.drive!)
        if (keys.has('ShiftLeft')) keys.add('KeyW')
    }
    function release({pointerId}:PointerEvent) {
        const button = held.get(pointerId)
        if (!button) return
        held.delete(pointerId)
        if (![...held.values()].includes(button)) button.classList.remove('held')
        sync()
    }
    function clear() {
        for (const button of held.values()) button.classList.remove('held')
        held.clear()
        keys.clear()
    }
    document.querySelectorAll<HTMLButtonElement>('#helm button').forEach(button=>{
        button.addEventListener('pointerdown',event=>{
            if (paused() || event.button !== 0) return
            event.preventDefault()
            button.setPointerCapture(event.pointerId)
            held.set(event.pointerId,button)
            button.classList.add('held')
            sync()
        })
        button.addEventListener('pointerup',release)
        button.addEventListener('pointercancel',release)
        button.addEventListener('lostpointercapture',release)
        button.addEventListener('contextmenu',event=>event.preventDefault())
    })
    window.addEventListener('blur',clear)
    document.addEventListener('visibilitychange',clear)
    document.addEventListener('focusin',()=>{ if (paused()) clear() })
    return { keys, clear }
}
