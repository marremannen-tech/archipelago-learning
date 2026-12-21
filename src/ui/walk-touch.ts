export function walkTouch(canvas:HTMLCanvasElement, active:()=>boolean, look:(dx:number,dy:number)=>void) {
    const pad = document.querySelector<HTMLButtonElement>('#stick')!
    const thumb = pad.querySelector('i')!
    const run = document.querySelector<HTMLButtonElement>('#run')!
    const stick = {right:0,forward:0}
    let walking:number | undefined, running:number | undefined, viewing:number | undefined
    let x=0, y=0, reach=1, lastX=0, lastY=0

    function move(dx:number,dy:number) {
        const length = Math.hypot(dx,dy)
        const scale = length<reach*.12 ? 0 : 1/Math.max(length,reach)
        stick.right = dx*scale
        stick.forward = -dy*scale
        thumb.style.transform = `translate(${reach*stick.right}px,${-reach*stick.forward}px)`
    }
    function clear(id?:number) {
        if (id===undefined || walking===id) {
            walking = undefined
            move(0,0)
        }
        if (id===undefined || running===id) {
            running = undefined
            run.classList.remove('held')
        }
        if (id===undefined || viewing===id) viewing = undefined
    }
    const targets:HTMLElement[] = [pad,run,canvas]
    for (const target of targets) {
        target.addEventListener('pointerdown',(e:PointerEvent)=>{
            if (!active() || e.button!==0) return
            if (target===canvas) {
                if (e.pointerType!=='touch' || viewing!==undefined) return
                viewing=e.pointerId
                lastX=e.clientX
                lastY=e.clientY
            } else if (target===pad) {
                if (walking!==undefined) return
                walking=e.pointerId
                const box=pad.getBoundingClientRect()
                x=box.left+box.width/2
                y=box.top+box.height/2
                reach=box.width*.32
                move(e.clientX-x,e.clientY-y)
            } else {
                if (running!==undefined) return
                running=e.pointerId
                run.classList.add('held')
            }
            e.preventDefault()
            target.setPointerCapture(e.pointerId)
        })
        target.addEventListener('pointermove',(e:PointerEvent)=>{
            if (!active()) return
            if (walking===e.pointerId) move(e.clientX-x,e.clientY-y)
            if (viewing===e.pointerId) {
                look((e.clientX-lastX)*2.5,(e.clientY-lastY)*2.5)
                lastX=e.clientX
                lastY=e.clientY
            }
        })
        for (const event of ['pointerup','pointercancel','lostpointercapture'] as const) {
            target.addEventListener(event,(e:PointerEvent)=>clear(e.pointerId))
        }
    }
    window.addEventListener('resize',()=>clear())
    return {stick,clear,get running(){return running!==undefined}}
}
