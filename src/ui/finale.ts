import type { Adventure } from '../adventure/adventure'
import { formatTime } from '../adventure/time'
import { confetti } from './confetti'
import { action, node, paper } from './adventure-elements'
import './finale.css'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function finalePanel(game:Adventure,show:Show,close:()=>void,log:()=>void,guide:()=>void,revealMap:()=>void,showRadio:Show,showInPerson:Show,restart:()=>boolean) {
    const {finale:state,data} = game
    const story = data.finale
    const sources = [
        ['red-roof','Fotografiet',data.photo.observation],
        ['white-shutters','Byggnadsskissen',data.recycling.sketch.observation],
        ['service-card','Servicekortet',data.service.back],
        ['register-04','Registerbladet',data.laundry.entry],
        ['inventory-05','Inventarielistan',data.archive.link+' · '+game.archiveRow.destination]
    ]
    const later = ()=>action('Fortsätt utforska',close,'secondary')

    const crossed = new Set<string>()
    function houses() {
        const list = node('div','','house-files')
        for (const {name,traits} of story.houses) {
            const card = node('div')
            const feedback = node('p','','hint')
            feedback.setAttribute('role','status')
            const button = action('',()=>{
                if (state.chooseHouse(name)) source()
                else feedback.textContent = story.mismatch[state.mismatch(name)]
            },'secondary')
            const [roof,shutters,view,year] = traits
            button.append(node('b',name),node('span',`Tak: ${roof} · Luckor: ${shutters} · ${year}`),node('span',view))
            const strike = action('',()=>{
                if (!crossed.delete(name)) crossed.add(name)
                update()
            },'secondary')
            function update() {
                button.disabled = crossed.has(name)
                strike.textContent = button.disabled ? 'Ångra strykning' : 'Stryk'
                strike.setAttribute('aria-label',strike.textContent+' · '+name)
            }
            update()
            card.append(button,strike,feedback)
            list.append(card)
        }
        const clues = node('details','','clue-list')
        clues.append(node('summary','Visa dina fem fynd'))
        for (const [,title,text] of sources) clues.append(paper(title,text))
        show('Slutgåtan · 1 av 2','Vilket hus har alla fyra kännetecken?',node('p','AI-BOB via radio: '+story.claim),clues,
            node('p','Jämför tak, luckor, utsikt och byggår. Stryk hus som inte stämmer. Tryck på ett huskort för att välja det.'),
            list,later())
    }

    function source(attempt=0) {
        const options = sources.map(([id,title,text])=>action(title+' · '+text,()=>{
            if (state.chooseSource(id)) victory()
            else source(attempt+1)
        },'secondary'))
        show('Slutgåtan · 2 av 2',state.house.name+' har alla fyra kännetecken',
            node('p','Vilken originalkälla behöver vi kontrollera på plats för att förstå hur ”fyren” hamnade i registret?'),
            node('p',attempt>1 ? 'Läs chaufförens anteckning på servicekortet.' : attempt ? 'I vilket fynd nämns fyren?' : '','hint'),...options,later())
    }

    function victory() {
        show('Alla fem fynd kontrollerade','Du löste slutgåtan!',
            paper(state.house.name,story.reveal),
            node('p','AI-BOB: '+story.check),
            action('Avslöja Sundsvik på sjökortet',()=>{if (state.reveal()) revealMap()}),later())
    }

    function review() {
        if (!state.available) return
        if (state.finished) return medal()
        if (state.lighthouseSeen) return explain()
        if (state.revealed) return guide()
        if (state.solved) return victory()
        if (state.houseMatched) return source()
        houses()
    }

    function actions() {
        if (!state.available) return []
        if (state.finished) return [action('Fira igen · Visa medaljen',()=>medal(true)),action('Till jubileumsutställningen',()=>exhibition(),'secondary'),action('Se ritningen',drawing,'secondary')]
        if (state.lighthouseSeen) return [action('Anropa AI-BOB på radion',()=>explain()),action('Se ritningen',drawing,'secondary')]
        if (state.carrying) return [paper('Du har originalritningen från 1800','Gå till fönstret på övervåningen i Lotsvillan. Titta mot fyren och anropa AI-BOB på radion.'),action('Visa vägen till fönstret',guide),action('Se ritningen',drawing,'secondary')]
        if (state.revealed) return [paper('Sundsvik · '+state.house.name,story.directions),action('Visa vägen till Sundsvik',guide)]
        const next = state.solved ? 'Visa den hemliga farleden' : state.houseMatched ? 'Hitta källan till AI-BOBs misstag' : 'Lös slutgåtan · Jämför husen'
        const hint = state.solved ? 'Du har hittat huset. Öppna den gamla farleden för att lägga till det på sjökortet.'
            : state.houseMatched ? 'Du har rätt hus! Välj nu det fynd vi behöver kontrollera på plats.' : story.missing
        const signal = paper(state.solved ? 'Farleden är hittad' : 'En åttonde ö',hint)
        signal.classList.add('last-lead')
        return [signal,action(next,review)]
    }

    function original() {
        const image = node('img','','original-plan')
        image.src = './adventures/den-forsvunna-ritningen/original.svg'
        image.alt = 'Övärlden år 1800. Åtta öar med farleder, segelfartyg och kompassros.'
        image.onerror = ()=>image.replaceWith(paper('Originalritning · År 1800','En handritad karta över hela skärgården, med öar och farleder.'))
        return image
    }

    function drawing() {
        if (!state.revealed) return
        const image = original()
        const take = action('Ta med ritningen',()=>{
            if (state.take('case-b')) show('Låda 17 · Originalet säkrat','Du hittade ritningen från 1800!',...actions(),later())
        })
        show('Utställningens kronjuvel · År 1800','Hela skärgården på ett enda ark',image,
            state.finished ? action('Till medaljen',()=>medal()) : state.carrying ? action('Till loggboken',log) : take,later())
    }

    function cabinet(id:'case-a'|'case-b') {
        if (!state.revealed) return
        if (id==='case-a') return show('Lotsvillan · Övervåningen','Arkivskåp A',node('p',story.wrongCase),action('Läs inventarielistan',()=>show('Låda 17','Inventarielistan',paper(data.archive.link,game.archiveRow.destination),later())),later())
        if (state.carrying || state.finished) return drawing()
        show('Lotsvillan · Arkivskåp B','Du hittade låda 17',paper('Märkt: Originalhandlingar','I ett långt fodral ligger ett vikt, gulnat ark.'),action('Veckla ut ritningen',drawing),later())
    }

    function window() {
        if (!state.revealed) return
        if (state.finished) return medal()
        if (state.carrying) state.seeLighthouse()
        show('Lotsvillan · Fönstret på övervåningen','Fyren syns tvärs över sundet',paper('Servicekortet',data.service.back),
            ...state.carrying ? [node('p',story.harborbotHint),...actions()] : [paper('Hitta ritningen först',game.archiveRow.destination)],later())
    }

    function explain(reply='') {
        if (!state.carrying || !state.lighthouseSeen) return
        const options = story.answers.map((answer,index)=>action(answer.line,()=>{
            if (!state.explain(index)) return explain(answer.reply)
            exhibition(true)
        },'secondary'))
        showRadio('Komradio · AI-BOB','Hur blev det fel?',node('p',story.question),paper('Servicekortet',data.service.back),node('p',reply,'hint'),...options,later())
    }

    function confirmRestart() {
        const cancel = action('Avbryt',()=>medal(),'secondary')
        const warning = node('p','','warning')
        warning.setAttribute('role','alert')
        show('Den försvunna ritningen','Vill du starta om äventyret?',
            node('p','Du börjar från början och behöver hitta alla ledtrådar och genomföra uppdragen på nytt.'),
            node('p','Ditt tidigare slutresultat sparas.'),warning,
            action('Starta om',()=>{
                if (!restart()) warning.textContent = 'Omstarten kunde inte sparas. Kontrollera webbläsarens lagring och att spelet inte är öppet i flera flikar.'
            }),cancel)
        cancel.focus()
    }

    function awardCard(result:NonNullable<Adventure['outcome']>) {
        const badge = node('div','★','final-badge')
        badge.setAttribute('aria-hidden','true')
        const award = node('section','','jubilee')
        award.append(badge,node('b','AI-navigatör'),node('p','5 av 5 fynd · 1 000 poäng'),
            node('h2','Din tid'),node('p',formatTime(result.time)))
        return award
    }

    function previous() {
        const result = game.previous
        if (!result) return log()
        show('Den försvunna ritningen','Senaste slutresultat',awardCard(result),
            node('p',`Utflykter: ${result.outings} p · AI-bonus: ${result.ai} p`),action('Min loggbok',log))
    }

    function medal(celebrate=false) {
        if (!game.outcome) return
        const award = awardCard(game.outcome)
        const pair = node('div','','pair')
        pair.append(paper('AI-BOBs första svar','Fyren på Fyrön'),paper('Rättat register',`${state.house.name}, Sundsvik · ${game.archiveRow.destination}`))
        show('Den försvunna ritningen · Äventyret är klart',story.ending,award,pair,
            action('Till jubileumsutställningen',()=>exhibition()),action('Se ritningen',drawing,'secondary'),action('Min loggbok',log,'secondary'),later(),
            action('Starta om äventyret',confirmRestart,'secondary'))
        if (celebrate) confetti(award)
    }

    function exhibition(first=false) {
        show('Lördag · Skärgården 100 år','Utställningen är öppen',
            node('p','AI-BOB via radio: '+story.answers.find(a=>a.correct)!.reply),
            node('p',story.handover),
            paper('Ett brev från förvaltaren',story.thanks),
            ...game.bottleFound ? [paper('En hälsning till flaskpostens upphittare',story.bottleLetter)] : [],
            action('Visa medaljen',()=>medal(first)),original(),node('p','AI-BOB via radio: '+story.farewell),
            action('Då tar vi den där båtturen!',close),action('Min loggbok',log,'secondary'))
    }

    function robot() {
        if (state.finished) return medal()
        if (state.carrying) return showInPerson('Robotbyn · AI-BOB','Originalritningen från 1800',...actions(),later())
        review()
    }
    return {actions,review,cabinet,window,robot,previous}
}
