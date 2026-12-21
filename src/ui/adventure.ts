import { icon, journal, journeyRow, progressLine } from './journal'
import { collections } from './collections'
import { radioHistory, radioView } from './radio'
import { stationPanel } from './station'
import { excursionPanel } from './excursions'
import type { Landing } from '../player/landing'
import { finalePanel } from './finale'
import { archivePanel } from './archive'
import { lookoutPanel } from './lookout'
import { laundryPanel } from './laundry'
import { servicePanel } from './service'
import { sortingPanel } from './sorting'
import { action, node, paper } from './adventure-elements'
import type { Station } from '../education/buoy'
import type { adventureGoals } from '../adventure/goals'
import type { navigation } from './navigation'
import type { Adventure } from '../adventure/adventure'
import './adventure.css'

export function adventurePanel(game:Adventure,setBoard:(corrected:boolean)=>void,
    goals:ReturnType<typeof adventureGoals>,syncTable:(sorted:ReadonlySet<string>)=>void,trip:Landing,restart:()=>boolean) {
    let nav:ReturnType<typeof navigation>
    const {data} = game
    const {photo,recycling:room,service:work,laundry:wash,archive:files} = data
    let disturbed = game.keyFound
    const dialog = node('dialog')
    dialog.id = 'adventure'
    dialog.setAttribute('aria-labelledby','adventure-title')
    const close = ()=>{ ledger.reset(); dialog.close() }
    dialog.addEventListener('keydown',event=>{
        if (event.repeat && event.key==='Enter') event.preventDefault()
        if (event.key==='Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (dialog.classList.contains('menu-open')) dialog.querySelector<HTMLButtonElement>('.journal-toggle')?.click()
            else if (!ledger.back()) close()
        }
    })
    const book = document.querySelector<HTMLButtonElement>('#logbook')!
    book.onclick = ()=>log()
    book.append(icon('book'),node('span','Loggbok'),node('kbd','L'))
    const bonus = stationPanel(game.bonus,()=>nav?.changed())
    const outings = excursionPanel(goals,trip,()=>nav,show,(section,title,items)=>ledger.render(section,title,items),close)
    const sorting = sortingPanel(game,show,syncTable,findings,close)
    const service = servicePanel(game,show,findings,close)
    const laundry = laundryPanel(game,show,findings,discoveries,close)
    const finale = finalePanel(game,show,close,()=>log(),guide,()=>{
        game.side.follow()
        nav.reveal()
        close()
        nav.toggleMap()
    },showRadio,showInPerson,restart)
    const archive = archivePanel(game,show,findings,close,finale.actions)
    const lookout = lookoutPanel(game,show,close)
    const ledger = journal(dialog,game,bonus,{
        Resan:()=>log(), Fynd:findings, Hemligheter:discoveries, Utflykter:outings.journal,
        'AI-bonus':aiPage, Sjökort:()=>nav.toggleMap(), Radio:radio
    },close)
    const gallery = collections(game,openItem,id=>{
        const maps:Record<string,()=>void> = {photo:nav.photoMap,sketch:nav.sketchMap,card:nav.cardMap,register:nav.registerMap,inventory:nav.inventoryMap}
        maps[id]()
    })
    const receiver = action('',radio)
    receiver.id = 'receiver'
    receiver.setAttribute('aria-keyshortcuts','R')
    receiver.setAttribute('aria-live','polite')
    const portrait = node('img')
    portrait.src = './adventures/den-forsvunna-ritningen/ai-bob.svg'
    portrait.alt = ''
    const radioText = node('span')
    receiver.append(portrait,icon('radio'),radioText,node('kbd','R'))
    const waiting = 'Kör in i viken. AI-BOB hör snart av sig.'
    const firstHint = ()=>game.waitingForCall ? waiting : game.incomingCall ? data.intro : 'Öppna radion med R eller tryck på Radio för att prata med AI-BOB.'
    const firstAction = ()=>game.waitingForCall ? action('Fortsätt utforska',close) : action(game.incomingCall ? 'Svara AI-BOB' : 'Anropa AI-BOB',radio)
    function notify() {
        const count = game.unreadCount
        const call = game.incomingCall
        receiver.hidden = game.waitingForCall
        portrait.hidden = !call && !count
        receiver.classList.toggle('unread',!portrait.hidden)
        radioText.textContent = call ? 'AI-BOB anropar · Svara' : count ? `AI-BOB · ${count} ${count===1 ? 'nytt' : 'nya'}` : 'Radio'
        receiver.title = call ? 'Svara AI-BOB (R)' : count ? 'Nytt radiomeddelande från AI-BOB (R)' : 'Öppna komradion (R)'
    }
    function radio() {
        if (game.waitingForCall) return
        if (!game.unlocked) return talk(false)
        if (game.finale.lighthouseSeen && !game.finale.finished && !game.side.selected && !game.unreadCount) return finale.review()
        radioHistory(game,showRadio,close,guide,contact,outings,finale,notify)
    }
    function showRadio(label:string,title:string,...items:HTMLElement[]) {
        show(label,title,...items)
        radioView(dialog,false)
    }
    function showInPerson(label:string,title:string,...items:HTMLElement[]) {
        show(label,title,...items)
        radioView(dialog,true)
    }
    notify()
    const tools = node('div')
    tools.id = 'voyage-tools'
    tools.append(book,receiver)
    document.body.append(dialog,tools)
    setBoard(game.corrected)

    function show(label:string,title:string,...items:HTMLElement[]) {
        ledger.enteringDetail()
        dialog.className = ''
        const heading = node('h1',title)
        heading.id = 'adventure-title'
        heading.tabIndex = -1
        const leave = action('×',close,'leave')
        leave.setAttribute('aria-label','Stäng')
        const back = ledger.backButton()
        const controls = back ? node('div','','detail-tools') : leave
        if (back) controls.append(back,leave)
        dialog.replaceChildren(controls,node('small',label),heading,...items)
        if (game.warning) dialog.append(node('p',game.warning,'warning'))
        if (!dialog.open) dialog.showModal()
        dialog.scrollTop = 0
        heading.focus({preventScroll:true})
    }

    const prompt = document.querySelector<HTMLButtonElement>('#interact')!
    const stops = new Map([
        [files.buoy,{id:'archive',name:'Robotbyn',title:files.title,intro:files.intro}],
        [data.buoy,{id:'village',name:'Skärgårdsbyn',title:data.title,intro:data.firstTrail}],
        [room.buoy,{id:'andebol',name:'Ändebol',title:room.title,intro:room.intro}],
        [wash.buoy,{id:'laundry',name:'Tallön',title:wash.title,intro:wash.intro}],
        [work.buoy,{id:'english',name:'Engelska huset',title:work.title,intro:work.intro}]
    ] as const)
    let pickup = false, harborbot = false, buoyId:number|undefined, debris = -1
    function brief() {
        if (prompt.hidden || document.querySelector('dialog[open]')) return
        if (debris>=0) {
            prompt.hidden = true
            return outings.gather(debris)
        }
        if (pickup) {
            if (!game.discoverBottle()) return
            prompt.hidden = true
            notify()
            show('Skärgårdsbyn · Hemlighet','En hälsning från förr',message(),node('p','AI-BOB: '+data.bo.letter),
                action('Visa i loggboken',discoveries),action('Fortsätt utforska',close,'secondary'))
            return
        }
        if (harborbot) {
            const greeting = game.finale.finished ? 'Jaså, det var du som fick ordning på min kusin AI-BOB!' : 'Jaså, det är du som hjälper min kusin AI-BOB!'
            return show('Sundsvik · Havsbot',greeting,...data.finale.harborbot.split('\n\n').map(line=>node('p',line)),
                action('Fortsätt utforska',close))
        }
        if (!buoyId) return
        if (game.side.get(buoyId)) return outings.offer(buoyId)
        const stop = stops.get(buoyId)
        if (!stop) return
        const id = buoyId
        const status = bonus.status(id)
        const label = status.complete ? 'Repetera AI-frågorna' : 'AI-bonus · '+status.solved+'/4 rätt'
        show(`Boj ${id} · ${stop.name}`,'AI-bonus',
            node('p','Frivilligt: två korta lektioner med två frågor var. Varje klar lektion ger 100 AI-poäng.'),
            action(label,()=>{ close(); void bonus.open(id) }),action('Fortsätt utforska',close,'secondary'))
    }
    prompt.addEventListener('click',brief)
    const buoy = {
        open:brief,
        update(station?:Station,nearBottle=false,index=-1,nearHavsbot=false) {
            const stop = station && stops.get(station.id)
            const outing = station && game.unlocked && game.side.get(station.id)
            const hidden = index<0 && !nearBottle && !nearHavsbot && !outing && !stop
            if (debris===index && hidden===prompt.hidden && pickup===nearBottle && harborbot===nearHavsbot && station?.id===buoyId) return
            harborbot = nearHavsbot
            debris = index
            pickup = nearBottle
            buoyId = station?.id
            prompt.hidden = hidden
            if (!hidden) prompt.querySelector('span')!.textContent = index>=0 ? `Plocka upp · ${game.data.outings.objects[index]}`
                : pickup ? 'Plocka upp flaskposten' : harborbot ? 'Prata med Havsbot'
                : `Boj ${buoyId} · ${outing ? outing.title : stop?.name+' · AI-bonus'}`
        }
    }

    function guide() {
        game.side.follow()
        nav.follow()
        close()
    }

    function talk(inPerson:boolean) {
        if (game.finale.available) return finale.robot()
        const {bo} = data
        const panel = inPerson ? showInPerson : showRadio
        const say = (...items:HTMLElement[])=>panel('AI-BOB · Första kontakten',title,...items)
        const title = 'En nästan perfekt sökning'
        if (game.unlocked) {
            contact(0,inPerson)
            return
        }
        function offer(message:string) {
            game.offer()
            say(node('p',message),action('Jag hjälper dig',()=>{
                game.accept()
                nav.follow()
                log()
            }),action('Visa på kartan',nav.preview,'secondary'),action('Jag kommer tillbaka',close,'secondary'))
        }
        game.answerFirstCall()
        notify()
        if (game.offered) return offer(bo.returning)
        say(node('p',inPerson ? bo.inPerson : bo.greeting),...bo.replies.map(reply=>action(reply.line,()=>{
            say(node('p',reply.answer),node('p',bo.claim),action(bo.question,()=>offer(bo.request)))
        },'secondary')))
    }

    function contact(level=0,inPerson=false) {
        const {bo} = data
        const goal = game.mission
        const description = {
            andebol:room.intro, english:work.intro, laundry:wash.intro, archive:files.intro,
            village:game.corrected ? data.revised : data.firstTrail
        }
        const items:HTMLElement[] = [node('p',goal ? description[goal] : bo.previous),action('Vad har vi hittat?',findings)]
        if (inPerson) items.unshift(node('p',bo.inPerson))
        if (goal) {
            const hints = {
                andebol:[room.hint,room.detail], english:[work.hint,work.detail], laundry:[wash.hint,wash.detail],
                archive:[files.hint,files.detail],
                village:game.corrected ? [bo.afterNotice,data.hint] : [bo.direction,bo.detail]
            }[goal]
            if (level) items.push(paper('AI-BOBs ledtråd',hints[level-1]))
            if (level<2) items.push(action(level ? 'En ledtråd till' : 'Ge mig en ledtråd',()=>contact(level+1,inPerson),'secondary'))
            items.push(action('Visa vägen',guide,'secondary'))
        }
        const panel = inPerson ? showInPerson : showRadio
        panel('Komradio · Kanal 01','AI-BOB',...items,action('Vi hörs',close,'secondary'))
    }

    function aiPage() {
        const buoys = [...stops].sort(([a],[b])=>a-b)
        const total = buoys.reduce((n,[id])=>n+bonus.status(id).solved,0)
        const items:HTMLElement[] = [progressLine('frågor rätt',total,buoys.length*4),
            node('p','Välj en boj för att visa den på sjökortet. Frågorna besvarar du ute på vattnet och de är helt frivilliga.')]
        for (const [id,stop] of buoys) {
            const {complete,solved} = bonus.status(id)
            const row = journeyRow(`Boj ${id} · ${stop.name}`,`${complete ? '✓ ' : ''}${solved}/4 rätt`,()=>nav.previewBonus(id))
            row.classList.toggle('done',complete)
            row.title = 'Visa bojen på sjökortet'
            items.push(row)
        }
        items.push(node('p',bonus.score.toLocaleString('sv-SE')+' av 1 000 AI-poäng','hint'))
        ledger.render('AI-bonus','AI-bonus',items)
    }

    function openItem(id:string) {
        const actions:Record<string,()=>void> = {
            photo:()=>picture(false), sketch:()=>sorting.drawing(), card:()=>service.card(),
            register:laundry.register, inventory:archive.inventory,
            coffee:()=>laundry.coffee(),chair:()=>lookout.open(true),
            bottle:()=>show('Skärgårdsbyn','Flaskpost',message(),node('p','AI-BOB: '+data.bo.letter)),
            gold:()=>show('Ändebol','Guldroboten',gold()),
            key:()=>show('Engelska huset','Måsen med nyckeln',souvenir(),node('p','AI-BOB: '+work.joke))
        }
        actions[id]()
    }

    function message() {
        const sheet = paper('Flaskpost från Skärgårdsbyn',data.bottle)
        sheet.classList.add('bottle-note')
        return sheet
    }

    function discoveries() {
        ledger.render('Hemligheter','Hemligheter',gallery.secrets())
    }

    function souvenir() {
        return paper('Souvenir · Måsen vid Engelska huset',`En liten nyckel med etiketten ”${work.souvenir}”. Den hör inte till arkivet.`)
    }

    function gold() {
        const sheet = paper('Guldroboten · Ändebol','AI-BOB: '+room.gold)
        sheet.classList.add('gold-note')
        return sheet
    }

    function findings() {
        ledger.render('Fynd','Mina fynd',gallery.findings(finale.actions()))
    }

    function log(returning=false) {
        const items:HTMLElement[] = [progressLine('fynd insamlade',game.evidence,game.missions.length)]
        const goal = game.mission
        const chapters = {
            village:{name:'Skärgårdsbyn',title:data.title,description:game.corrected ? data.hint : data.firstTrail,
                status:game.corrected ? 'Hämta fotot' : 'Undersök anslaget'},
            andebol:{name:'Ändebol',title:room.title,description:game.sortedAll ? 'Öppna kuvertet på sorteringsbordet.' : room.intro,
                status:game.sortedAll ? 'Öppna kuvertet' : game.sorted.size+' av 3 sorterade'},
            english:{name:'Engelska huset',title:work.title,description:game.planned ? 'Vänd servicekortet vid teknikskåpet.' : work.intro,
                status:game.planned ? 'Vänd servicekortet' : 'Läs arbetsordern'},
            archive:{name:'Robotbyn',title:files.title,description:game.linked ? 'Hämta inventarielistan vid surfplattan i arkivvalvet.' : files.intro,
                status:game.linked ? 'Hämta inventarielistan' : 'Besök arkivvalvet'},
            laundry:{name:'Tallön',title:wash.title,description:game.noticeReady ? 'Läs registerbladet i pärmen vid Ekans bokningstavla.' : wash.intro,
                status:game.noticeReady ? 'Läs registerbladet' : 'Besök tvättstugan'}
        }
        const active = node('section','','journey-active')
        const actions = node('div','','journey-actions')
        const selected = game.side.selected
        if (selected) {
            const trip = game.side.get(selected)!
            active.append(node('small','Vald utflykt · Boj '+selected),node('h2',trip.title),node('p',game.side.active(selected) ? trip.task : 'Kör till bojen för att starta utflykten.'))
            if (selected===9 && game.side.active(9)) active.append(node('p',`Insamlat: ${game.side.count} av 3`))
            if (selected===6 && game.side.carrying) active.append(node('p','Paketet är ombord. Lämna det vid Ekan på Tallön.'))
            actions.append(action('Visa utflykten',()=>outings.offer(selected,false)),
                action(game.finale.finished ? 'Avsluta vägledning' : 'Återgå till huvudäventyret',()=>{game.side.follow();nav.follow();log()},'secondary'))
        } else if (!game.unlocked) {
            active.append(node('small','Första kontakten'),node('h2',game.waitingForCall ? 'På väg in i viken' : game.incomingCall ? 'AI-BOB anropar dig' : 'Prata med AI-BOB'),node('p',firstHint()))
            actions.append(firstAction())
        } else if (goal) {
            const chapter = chapters[goal]
            active.append(node('small','Aktuellt uppdrag · '+chapter.name),node('h2',chapter.title),node('p',chapter.description))
            actions.append(action('Visa vägen',guide),action('Fråga AI-BOB',()=>contact(),'secondary'))
        } else {
            active.append(node('small',game.finale.finished ? 'Äventyret är klart' : 'Slutgåtan'),
                node('h2',game.finale.finished ? 'Ritningen är återfunnen!' : game.finale.lighthouseSeen ? 'Anropa AI-BOB på radion'
                    : game.finale.carrying ? 'Gå till fönstret i Lotsvillan' : game.finale.revealed ? 'Lotsvillan i Sundsvik'
                    : game.finale.solved ? 'Du löste slutgåtan!' : 'Fem av fem fynd'),...finale.actions())
        }
        active.append(actions)
        items.push(active)
        if (selected && game.finale.finished) items.push(...finale.actions())
        if (!game.finale.finished && game.previous) items.push(action('Senaste slutresultat',finale.previous,'secondary'))
        if (game.unlocked) {
            items.push(node('h2','Öuppdrag'))
            for (const id of game.missions) {
                const chapter = chapters[id]
                const done = game.complete(id)
                const current = !selected && goal===id
                const row = journeyRow(chapter.name,done ? '✓ Klar' : chapter.status,done || current ? undefined : ()=>{
                    game.side.follow()
                    game.select(id)
                    nav.follow()
                    log()
                })
                row.classList.toggle('current',current)
                row.classList.toggle('done',done)
                items.push(row)
            }
        }
        ledger.render('Resan','Din resa',items,returning)
    }

    function picture(back:boolean) {
        const image = node('img')
        image.src = './adventures/den-forsvunna-ritningen/leveransen.svg'
        image.alt = 'Arkivbild: ett tegeltak och en skorsten mot himlen'
        const card = node('div','','print')
        if (back) card.append(node('i',photo.back))
        else card.append(image)
        show('Skärgårdsbyn · Brevlådan',game.found ? photo.title : 'Ett fotografi',card,
            node('p',back ? 'AI-BOB: '+data.bo.roof : photo.observation),action(back ? 'Visa framsidan' : 'Vänd fotot',()=>picture(!back),'secondary'),
            action(game.found ? 'Till fynd' : 'Lägg i loggboken',()=>{game.collect();findings()}))
    }

    function board(feedback='') {
        if (game.corrected) {
            show('Skärgårdsbyn · Anslagstavlan',data.title,paper('Kontrollerad uppgift',data.revised),
                node('p',feedback),node('p',game.found ? 'Fotografiet finns i din loggbok.' : data.hint,'hint'),action('Fortsätt',close))
            return
        }
        game.start()
        const pair = node('div','','pair')
        pair.append(paper('Original',data.original),paper('AI-BOBs sammanfattning',data.draft))
        const options = data.choices.map((choice,i)=>action(`${'ABC'[i]} · ${choice.text}`,()=>{
            if (game.answer(i)) setBoard(true)
            board(choice.feedback)
        },'secondary'))
        const result = node('p',feedback,'hint')
        result.setAttribute('role','status')
        show('Skärgårdsbyn · Anslagstavlan',data.title,pair,node('h2','Vad står inte på förvaltarens lapp?'),result,...options)
    }

    function open(id:'window'|'case-a'|'case-b'|'archive-05'|'chair-05'|'laundry-04'|'coffee-04'|'service-03'|'gull-03'|'robot'|'board-01'|'mailbox-01'|'sorting-02'|'gold-02') {
        if (id==='window') return finale.window()
        if (id==='case-a' || id==='case-b') return finale.cabinet(id)
        if (id==='chair-05') return lookout.open()
        if (id==='archive-05') {
            if (!game.unlocked) return show('Robotbyn',files.title,node('p',firstHint()),firstAction())
            return archive.desk()
        }
        if (id==='coffee-04') return laundry.coffee()
        if (id==='laundry-04') {
            if (!game.unlocked) return show('Tallön',wash.title,node('p',firstHint()),firstAction())
            return laundry.board()
        }
        if (id==='gull-03') {
            if (!disturbed) {
                disturbed = true
                return
            }
            game.discoverKey()
            show('Engelska huset · Hemlighet','Måsen med nyckeln',souvenir(),node('p','AI-BOB: '+work.joke),
                action('Visa i loggboken',discoveries),action('Fortsätt utforska',close,'secondary'))
            return
        }
        if (id==='service-03') {
            if (!game.unlocked) return show('Engelska huset',work.title,node('p',firstHint()),firstAction())
            return service.order()
        }
        if (id==='gold-02') {
            game.discoverGold()
            show('Ändebol · Hemlighet','Guldroboten',gold(),action('Visa i loggboken',discoveries),action('Fortsätt utforska',close,'secondary'))
            return
        }
        if (id==='sorting-02') {
            if (!game.unlocked) return show('Ändebol',room.title,node('p',firstHint()),firstAction())
            return sorting.table()
        }
        if (id==='robot') return talk(true)
        if (!game.unlocked) {
            show('Skärgårdsbyn',id==='board-01' ? 'Anslagstavlan' : 'Brevlådan',
                paper('En lapp',id==='board-01' ? data.original : data.early),
                node('p',firstHint()),firstAction())
            return
        }
        game.select('village')
        if (id==='board-01') board()
        else if (game.corrected) picture(false)
        else show('Skärgårdsbyn','Brevlådan',paper('Ett kuvert',data.early),action('Fortsätt',close))
    }
    return {dialog,bonus,open,goals,buoy,radio,notify,lookout,outings,review:finale.review,get disturbed(){return disturbed},get keyFound(){return game.keyFound},connect(value:typeof nav){nav=value},log:()=>log(),recap:()=>log(true)}
}
