import type { Landing } from '../player/landing'

export function landingControls(trip:Landing,canvas:HTMLCanvasElement,clear:()=>void,
    paused:()=>boolean,pause:()=>void,info:HTMLDialogElement,
    openAdventure?:(id:'window'|'case-a'|'case-b'|'archive-05'|'chair-05'|'laundry-04'|'coffee-04'|'service-03'|'gull-03'|'sorting-02'|'gold-02'|'robot'|'board-01'|'mailbox-01')=>void, gullLabel?:()=>string,robotLabel?:()=>string,
    outings?:{prompt:(action:string)=>string,interact:()=>void}) {
    const button = document.querySelector<HTMLButtonElement>('#dock')!
    const help = document.querySelector('#look-help')!
    const name = document.querySelector('#island-name')!
    const movement = document.querySelector('#walk-move')!
    const locked = ()=>document.pointerLockElement===canvas
    let drag:number | undefined
    let moved = false
    const release = ()=>{
        drag = undefined
        if (locked()) document.exitPointerLock()
    }
    function inspect(note:{title:string,text:string},archive=false) {
        clear()
        info.classList.toggle('archive-note',archive)
        info.querySelector('small')!.textContent = trip.dock.name
        info.querySelector('h1')!.textContent = note.title
        info.querySelector('p')!.textContent = note.text
        info.showModal()
    }
    function interact() {
        if (paused()) return false
        const action = trip.prompt()
        if (outings?.prompt(action)) {
            clear()
            release()
            outings.interact()
            return true
        }
        if (openAdventure && (action==='window' || action==='case-a' || action==='case-b' || action==='archive-05' || action==='chair-05' || action==='laundry-04' || action==='coffee-04' ||
            action==='service-03' || action==='gull-03' || action==='sorting-02' || action==='gold-02' || action==='robot' ||
            action==='board-01' || action==='mailbox-01')) {
            clear()
            release()
            openAdventure(action)
            if (action==='gull-03') { previous=''; update() }
            return true
        }
        const obj = trip.dock.object
        if ((action==='robot' || action==='sign') && obj && obj.kind!=='bench') {
            inspect(obj)
            return true
        }
        if (!trip.interact()) return false
        clear()
        if (trip.mode!=='walking') release()
        update()
        return true
    }
    button.addEventListener('click',interact)
    canvas.addEventListener('pointerdown',e=>{
        if (e.pointerType==='touch') { moved=true; return }
        if (trip.mode!=='walking' || paused() || locked() || e.button!==0) return
        drag = e.pointerId
        moved = false
        canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove',e=>{
        if (e.pointerId!==drag || locked() || paused() || !(e.buttons&1)) return
        if (e.movementX || e.movementY) moved = true
        trip.look(e.movementX,e.movementY)
    })
    canvas.addEventListener('lostpointercapture',()=>{ drag = undefined })
    canvas.addEventListener('click',async ()=>{
        if (trip.mode!=='walking' || paused() || locked() || moved) return
        try { await canvas.requestPointerLock() } catch { /* Arrow keys remain available. */ }
    })
    document.addEventListener('mousemove',e=>{
        if (locked() && !paused()) trip.look(e.movementX,e.movementY)
    })
    document.addEventListener('pointerlockchange',()=>{
        help.textContent = locked() ? 'Mus · Titta runt   Esc · Paus' :
            'Klicka för musvy, dra eller använd piltangenterna'
        if (locked()) {
            if (paused() || trip.mode!=='walking') release()
        } else if (!paused() && trip.mode==='walking') pause()
    })
    let previous = '', mode = '', previousRobot = '', previousSide = ''
    function update() {
        if (mode!==trip.mode) {
            clear()
            mode = trip.mode
            name.textContent = trip.dock.name
            document.body.classList.toggle('walking',mode==='walking')
        }
        const note = !paused() && trip.takeArchive()
        if (note) inspect(note,true)
        const action = trip.prompt()
        const robot = action==='robot' ? robotLabel?.() ?? 'E · Prata med roboten' : ''
        const side = outings?.prompt(action) ?? ''
        if (action===previous && previousRobot===robot && previousSide===side) return
        previousSide = side
        previousRobot = robot
        previous = action
        movement.textContent = action==='board' ? 'Gå mot bryggans mitt' : 'Gå'
        button.hidden = (!action && !side) || action==='sliding'
        document.body.classList.toggle('sitting',action==='stand')
        button.disabled = action==='busy' || action==='slow' || action==='turning' || action==='stepBack' || action==='stepBackDrawer'
        const labels = {
            cabinet:'E · Undersök arkivskåpet', sliding:'', stepBackDrawer:'Backa ett steg från skåpet',
            openDoor:'E · Öppna dörren', closeDoor:'E · Stäng dörren',
            stepBack:'Backa ett steg från dörren', turning:'Dörren rör sig …',
            window:'E · Titta mot fyren', 'case-a':'E · Öppna skåp A', 'case-b':'E · Öppna skåp B',
            'archive-05':'E · Öppna surfplattan', 'chair-05':'E · Ta en paus',
            'laundry-04':'E · Läs bokningstavlan', 'coffee-04':'E · Läs lappen vid kaffekoppen',
            'service-03':'E · Läs arbetsordern', 'gull-03':gullLabel?.() ?? '',
            'sorting-02':'E · Undersök sorteringsbordet', 'gold-02':'E · Titta på guldroboten',
            'board-01':'E · Läs anslag', 'mailbox-01':'E · Öppna brevlådan',
            bench:'E · Sätt dig', stand:'E · Res dig', robot, sign:'E · Läs skylten',
            board:'E · Gå ombord', dock:'E · Lägg till vid '+trip.dock.name,
            busy:'Lägger till …', slow:'Sakta ner till '+trip.dock.maxKnots+' knop'
        }
        button.textContent = side ? 'E · '+side : action ? labels[action] : ''
    }
    return {interact,update,release}
}
