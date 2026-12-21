import type { adventurePanel } from './adventure'
import { diagnostics } from './diagnostics'
import { landingControls } from './landing-controls'
import type { Landing } from '../player/landing'
import { maxSpeed } from '../player/motion'
import { walkTouch } from './walk-touch'
import { touchControls } from './touch'
import { navigation } from './navigation'
import type { Station } from '../education/buoy'
import type { Island } from '../world/island'
import type { CollisionMap } from '../world/collision'

export function hud(stations: Station[], islands: Island[], map: CollisionMap,
    trip:Landing | undefined, canvas:HTMLCanvasElement, book:ReturnType<typeof adventurePanel>) {
    const speed = document.querySelector('#speed')!
    const arc = document.querySelector('#arc')!
    const stats = diagnostics()
    const dialog = document.querySelector<HTMLDialogElement>('#pause-menu')!
    const keys = new Set<string>()
    const nav = navigation(map,islands,stations,book.bonus.markers,keys,book.goals,trip,book.bonus)
    nav.onRadio(book.radio)
    book.connect(nav)
    nav.onReview(book.review)
    nav.onTrips(book.outings.journal)
    const course = book.bonus
    const info = document.querySelector<HTMLDialogElement>('#island-info')!
    const dialogs = [dialog,nav.dialog,info,course.dialog,book.dialog]
    const paused = () => dialogs.some(d=>d.open)
    const touch = touchControls(paused)
    const walk = trip && walkTouch(canvas,()=>trip.mode==='walking' && !paused(),trip.look)
    const drive = {
        stick:walk?.stick,
        has:(code:string)=>keys.has(code) || (trip?.mode==='walking'
            ? code==='ShiftLeft' && !!walk?.running : touch.keys.has(code))
    }
    function clear() {
        keys.clear()
        touch.clear()
        walk?.clear()
    }
    const format = new Intl.NumberFormat('sv-SE',{minimumFractionDigits:1,maximumFractionDigits:1})
    let lastKnots = NaN

    function pause() {
        if (document.body.classList.contains('opening')) return
        keys.clear()
        if (!paused()) dialog.showModal()
    }
    const dock = trip && landingControls(trip,canvas,clear,paused,pause,info,book.open,
        ()=>book.keyFound ? 'E · Visa souvenir' : book.disturbed ? 'E · Ta nyckeln' : 'E · Titta på måsen',
        ()=> 'E · Prata med AI-BOB',book.outings)
    document.querySelector('#pause')!.addEventListener('click',pause)
    document.querySelector('#resume')!.addEventListener('click',()=>dialog.close())
    document.addEventListener('visibilitychange',clear)
    window.addEventListener('blur',pause)
    window.addEventListener('keydown',event=>{
        if (document.body.classList.contains('opening')) {
            if (event.repeat) event.preventDefault()
            return
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return
        if (book.dialog.open) {
            if (nav.dialog.open && !event.repeat && event.code==='KeyM') nav.toggleMap()
            return
        }
        if (!event.repeat && !paused()) {
            if (event.code==='KeyL') return book.log()
            if (event.code==='KeyR') return book.radio()
        }
        if (!event.repeat && !dialog.open && !course.dialog.open && !info.open) {
            if (event.code === 'KeyM') return nav.toggleMap()
            if (event.code === 'KeyG') return nav.toggleGuide()
        }
        if (paused()) return
        if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault()
        if (event.repeat) return
        if (event.code === 'Escape') {
            event.preventDefault()
            pause()
        } else if (event.code === 'KeyP') stats.toggle()
        else if (event.code === 'KeyE') {
            if (!dock?.interact()) book.buoy.open()
        }
        else keys.add(event.code)
    })
    window.addEventListener('keyup',event=>keys.delete(event.code))

    function update(value:number) {
        dock?.update()
        const knots = value * 3600 / 1852
        if (knots === lastKnots) return
        lastKnots = knots
        const label = format.format(knots)
        if (speed.textContent !== label) {
            speed.textContent = label
            arc.setAttribute('stroke-dasharray',Math.abs(value)/maxSpeed*220+' 300')
        }
    }
    return { keys:drive, pauseMenu:dialog, paused, nav, update, stats, dock, dialogs, clear }
}
