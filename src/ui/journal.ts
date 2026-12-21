import type { Adventure } from '../adventure/adventure'
import type { stationPanel } from './station'
import { action, node } from './adventure-elements'
import './journal.css'

const paths = {
    book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
    trip:'M12 8V21M7 12H17M3 13Q3 19 12 21Q21 19 21 13M1 15L3 12L6 15M18 15L21 12L23 15M15 5A3 3 0 1 1 9 5A3 3 0 1 1 15 5',
    files:'M5 3H14L20 9V21H5ZM14 3V9H20M9 13H16M9 17H14',
    outings:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M16.5 7.5L14 14L7.5 16.5L10 10Z',
    secrets:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
    bonus:'M9 18H15M10 22H14M9 15C9 12 5 12 5 8A7 7 0 0 1 19 8C19 12 15 12 15 15ZM12 15V9M10 8L12 10L14 8',
    map:'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22',
    radio:'M8 21L12 10L16 21M10 17H14M6 16Q1 10 6 4M18 16Q23 10 18 4M9 13Q6 10 9 7M15 13Q18 10 15 7',
    menu:'M3 5H21M3 12H21M3 19H21',
    back:'M20 12H4M11 5L4 12L11 19'
}

export function icon(name:keyof typeof paths) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    svg.classList.add('journal-icon')
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',paths[name])
    svg.append(path)
    return svg
}

export function progressLine(label:string,value:number,max:number) {
    const line = node('div','','journal-progress')
    const bar = node('progress')
    bar.max = max
    bar.value = value
    bar.setAttribute('aria-label',label)
    line.append(node('b',`${value} av ${max} ${label}`),node('span',`${Math.round(value/max*100)} %`),bar)
    return line
}

export function journeyRow(name:string,status:string,run?:()=>void) {
    const row = run ? action('',run,'journey-row') : node('div','','journey-row done')
    row.append(node('b',name),node('span',status))
    if (run) row.append(node('i','›'))
    return row
}

type Pages = Record<'Resan'|'Fynd'|'Utflykter'|'Hemligheter'|'AI-bonus'|'Sjökort'|'Radio',()=>void>
type Section = keyof Pages

export function journal(dialog:HTMLDialogElement,game:Adventure,bonus:ReturnType<typeof stationPanel>,pages:Pages,close:()=>void) {
    let section:Section|undefined
    let scroll = 0, focusIndex = -1
    let restore:Section|undefined
    let expanded:number[] = []
    const selectors = 'button,summary'
    const content = ()=>dialog.querySelector<HTMLElement>('.journal-body')
    function reset() {
        section = restore = undefined
        scroll = 0
        focusIndex = -1
        expanded = []
    }
    function enteringDetail() {
        const body = content()
        if (!dialog.open || !section) return reset()
        if (!body) return
        scroll = body.scrollTop
        focusIndex = [...body.querySelectorAll(selectors)].indexOf(document.activeElement!)
        expanded = [...body.querySelectorAll('details')].flatMap((d,i)=>d.open ? [i] : [])
        restore = section
    }
    function back() {
        if (!restore) return false
        pages[restore]()
        return true
    }
    function backButton() {
        if (!restore) return
        const button = action(restore==='Fynd' ? 'Mina fynd' : restore,back,'journal-back')
        button.setAttribute('aria-label','Tillbaka till '+button.textContent)
        button.prepend(icon('back'))
        return button
    }
    function render(current:Section,title:string,items:HTMLElement[],returning=false) {
        const resume = dialog.open && current===restore
        if (!resume) reset()
        section = current
        restore = undefined
        dialog.className = 'journal'
        const top = node('div','','journal-top')
        const leave = action('×',close,'leave')
        leave.setAttribute('aria-label','Stäng loggboken')
        const menu = node('nav','','journal-menu')
        menu.id = 'journal-menu'
        menu.setAttribute('aria-label','Loggbokens sidor')
        const toggle = action('Meny',()=>setMenu(!dialog.classList.contains('menu-open')),'journal-toggle')
        toggle.prepend(icon('menu'))
        toggle.setAttribute('aria-controls',menu.id)
        toggle.setAttribute('aria-expanded','false')
        function setMenu(open:boolean) {
            dialog.classList.toggle('menu-open',open)
            toggle.setAttribute('aria-expanded',String(open))
            toggle.replaceChildren(icon(open ? 'back' : 'menu'),open ? 'Tillbaka' : 'Meny')
            if (open) menu.querySelector<HTMLButtonElement>('[aria-current]')?.focus()
            else toggle.focus()
        }
        const name = node('b','Loggbok')
        name.prepend(icon('book'))
        top.append(name,node('span',returning ? 'Välkommen tillbaka' : 'Den försvunna ritningen'),toggle,leave)
        function link(key:Section,symbol:keyof typeof paths,count?:string) {
            const b = action('',()=>{
                if (dialog.classList.contains('menu-open')) setMenu(false)
                pages[key]()
            },'journal-link')
            b.append(icon(symbol),node('span',key==='Fynd' ? 'Mina fynd' : key))
            if (key===current) b.setAttribute('aria-current','page')
            if (count) b.append(node('b',count))
            if (key==='Radio' && game.waitingForCall) b.disabled = true
            menu.append(b)
        }
        const secrets = [game.bottleFound,game.goldFound,game.keyFound,game.coffeeFound,game.chairFound].filter(Boolean).length
        menu.append(node('small','Äventyret'))
        link('Resan','trip')
        link('Fynd','files',`${game.evidence}/5`)
        menu.append(node('small','Utforska'))
        link('Utflykter','outings',`${game.side.bonus/100}/5`)
        link('Hemligheter','secrets',`${secrets}/5`)
        link('AI-bonus','bonus',`${bonus.markers.completed.size}/5`)
        menu.append(node('hr'))
        link('Sjökort','map')
        link('Radio','radio',game.incomingCall ? 'Nytt' : game.unreadCount ? `${game.unreadCount} ${game.unreadCount===1 ? 'nytt' : 'nya'}` : '')
        const body = node('div','','journal-body')
        const heading = node('h1',title)
        heading.id = 'adventure-title'
        heading.tabIndex = -1
        body.append(heading,...items)
        if (game.warning) body.append(node('p',game.warning,'warning'))
        const scores = node('div','','journal-scores')
        for (const [label,value] of [['Äventyr',game.points],['Utflykter',game.side.bonus],['AI-bonus',bonus.score]] as const) {
            const score = node('span',label)
            score.append(node('b',value.toLocaleString('sv-SE')+' p'))
            scores.append(score)
        }
        dialog.replaceChildren(top,menu,body,scores)
        if (!dialog.open) dialog.showModal()
        if (resume) {
            body.querySelectorAll('details').forEach((d,i)=>{d.open=expanded.includes(i)})
            body.scrollTop = scroll
        }
        const focused = resume ? body.querySelectorAll<HTMLElement>(selectors)[focusIndex] : undefined
        const target = focused ?? heading
        target.focus({preventScroll:true})
    }
    return {render,enteringDetail,backButton,back,reset}
}
