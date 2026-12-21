export function frameLoop(paused:()=>boolean, draw:(dt:number, ms:number)=>void, interrupt:()=>void) {
    let pending: number | undefined
    let last: number | undefined
    let dirty = true

    function schedule() {
        if (pending === undefined && !document.hidden && (dirty || !paused())) {
            pending = requestAnimationFrame(frame)
        }
    }

    function frame(now:number) {
        pending = undefined
        if (document.hidden || (paused() && !dirty)) return
        const ms = last === undefined || paused() ? 0 : Math.max(0,now-last)
        last = paused() ? undefined : now
        dirty = false
        draw(Math.min(.05,ms/1000),ms)
        schedule()
    }

    function sync() {
        if (pending !== undefined) cancelAnimationFrame(pending)
        pending = last = undefined
        interrupt()
        schedule()
    }

    function invalidate() {
        dirty = true
        schedule()
    }

    document.addEventListener('visibilitychange',sync)
    schedule()
    return { sync, invalidate }
}
