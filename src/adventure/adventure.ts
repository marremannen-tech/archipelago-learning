import { checkExcursions, Excursions, type Excursion, type OutingData } from './excursions.ts'
import { checkFinale, Finale, stages, type FinaleData } from './finale.ts'
import { PlayTime } from './time.ts'
import { Progress, bonusLessons } from '../education/progress.ts'

const id = 'den-forsvunna-ritningen'
const key = `archipelago-learning:adventure:${id}:v1`

const missions = ['village','andebol','english','laundry','archive'] as const
export type Mission = typeof missions[number]
const materials = ['carton','plastic','glass'] as const
export type Material = typeof materials[number]

const archiveSteps = ['archive-05','sources-05','instruction-05','linked-05','inventory-05'] as const
export type DocumentId = 'receipt'|'inventory'

interface AdventureData {
    excursions:Excursion[]
    outings:OutingData
    finale:FinaleData
    archive:{
        buoy:number, title:string, intro:string, radio:string, question:string,
        sources:{id:string, title:string, description:string}[], instructions:string[],
        rows:{box:string, contents:string, destination:string}[]
        link:string, hint:string, detail:string, reply:string, note:string, chair:string, photoHint:string
    }
    laundry:{
        buoy:number, title:string, intro:string, radio:string, request:string, notice:string, reply:string,
        hint:string, detail:string, source:string, entry:string, note:string, coffee:string, reverse:string, afterRegister:string,
        fields:{id:string,label:string,needed:boolean}[]
    }
    service:{
        buoy:number, title:string, intro:string, radio:string, report:string, booking:string,
        claim:string, statuses:string[], correct:string, hint:string, detail:string,
        reply:string, back:string, note:string, souvenir:string, joke:string
    }
    recycling:{
        buoy:number, title:string, intro:string, radio:string, claim:string, reply:string,
        hint:string, detail:string, gold:string,
        items:{id:Material, name:string, bin:string, rule:string}[],
        sketch:{title:string, source:string, observation:string, note:string, both:string}
    }
    buoy:number
    missionId:string
    stepId:string
    intro:string
    firstTrail:string
    bottle:string
    bo:{
        radio:string, roof:string, letter:string, afterNotice:string, direction:string, detail:string
        greeting:string, inPerson:string, claim:string, question:string, request:string, returning:string, previous:string
        replies:{line:string, answer:string}[]
    }
    title:string
    original:string
    draft:string
    choices:{ text:string, feedback:string, correct:boolean }[]
    revised:string
    hint:string
    early:string
    photo:{ back:string, clueId:string, title:string, source:string, observation:string, note:string }
}

function text(value:unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0
}

function validate(value:unknown): AdventureData {
    const data = value as Partial<AdventureData>
    const photo = data?.photo
    const bo = data?.bo
    const room = data?.recycling
    const sketch = room?.sketch
    if (!room || !Number.isInteger(room.buoy) || room.buoy<1 || room.buoy>5 || room.buoy===data.buoy ||
        ![room.title,room.intro,room.radio,room.claim,room.reply,room.hint,room.detail,room.gold,
            sketch?.title,sketch?.source,sketch?.observation,sketch?.note,sketch?.both].every(text) ||
        !Array.isArray(room.items) || room.items.length!==materials.length ||
        !materials.every(id=>room.items.some(item=>item?.id===id && text(item.name) && text(item.bin) && text(item.rule))) ||
        new Set(room.items.map(item=>item.bin)).size!==materials.length) {
        throw new Error('Miljörummets innehåll är ogiltigt.')
    }
    const work = data.service
    if (!work || !Number.isInteger(work.buoy) || work.buoy<1 || work.buoy>5 ||
        [room.buoy,data.buoy].includes(work.buoy) || !Array.isArray(work.statuses) ||
        work.statuses.length!==3 || new Set(work.statuses).size!==3 || !work.statuses.includes(work.correct) ||
        ![work.title,work.intro,work.radio,work.report,work.booking,work.claim,work.hint,work.detail,
            work.reply,work.back,work.note,work.souvenir,work.joke,...work.statuses].every(text)) {
        throw new Error('Arbetsordern är ogiltig.')
    }
    const wash = data.laundry
    if (!wash || !Number.isInteger(wash.buoy) || wash.buoy<1 || wash.buoy>5 ||
        [room.buoy,work.buoy,data.buoy].includes(wash.buoy) ||
        ![wash.title,wash.intro,wash.radio,wash.request,wash.notice,wash.reply,wash.hint,wash.detail,
            wash.source,wash.entry,wash.note,wash.coffee,wash.reverse,wash.afterRegister].every(text) ||
        !Array.isArray(wash.fields) || wash.fields.length!==7 ||
        !wash.fields.every(field=>text(field?.id) && text(field.label) && typeof field.needed==='boolean') ||
        new Set(wash.fields.map(field=>field.id)).size!==wash.fields.length || wash.fields.filter(field=>field.needed).length!==3) {
        throw new Error('Tvättstugans underlag är ogiltigt.')
    }
    const archive = data.archive
    if (!archive || !Number.isInteger(archive.buoy) || archive.buoy<1 || archive.buoy>5 ||
        [room.buoy,work.buoy,wash.buoy,data.buoy].includes(archive.buoy) ||
        !Array.isArray(archive.sources) || archive.sources.length!==4 ||
        !['receipt','inventory','plan','summary'].every(id=>archive.sources.some(source=>
            source?.id===id && text(source.title) && text(source.description))) ||
        !Array.isArray(archive.instructions) || archive.instructions.length!==2 ||
        archive.instructions[0]===archive.instructions[1] ||
        !Array.isArray(archive.rows) || archive.rows.length<3 ||
        !archive.rows.every(r=>text(r?.box) && text(r.contents) && text(r.destination)) ||
        new Set(archive.rows.map(r=>r.box)).size!==archive.rows.length ||
        !archive.rows.some(r=>r.box===archive.link) ||
        ![archive.title,archive.intro,archive.radio,archive.question,archive.link,archive.photoHint,
            archive.hint,archive.detail,archive.reply,archive.note,archive.chair,...archive.instructions].every(text)) {
        throw new Error('Arkivets underlag är ogiltigt.')
    }
    if (!data.outings) throw new Error('Utflykternas underlag saknas.')
    checkExcursions(data.excursions ?? [],data.outings)
    checkFinale(data.finale)
    const ids = [...stages,'cove-landed',...archiveSteps,'mark-receipt','mark-inventory','guide-archive','chair-05','radio-archive','archive-read',
        'guide-village','guide-laundry','laundry-04','notice-04','register-04','coffee-04','radio-laundry','laundry-read',
        'guide-english','booking-03','planned-03','service-card','key-03','radio-work','work-read','gold-02','sorting-02','white-shutters','guide-andebol','radio-trail','trail-read',...materials,'radio-bottle','radio-read','bottle-01','bo-offer','bo-accepted',data?.missionId,data?.stepId,photo?.clueId]
    if (!Number.isInteger(data?.buoy) || !(data.buoy && data.buoy>=1 && data.buoy<=5) ||
        !ids.every(text) || new Set(ids).size !== ids.length ||
        !Array.isArray(bo?.replies) || bo.replies.length!==3 ||
        !bo.replies.every(r=>text(r?.line) && text(r.answer)) ||
        ![photo?.back,bo.roof,bo.letter,data.bottle,bo.afterNotice,bo.radio,bo.direction,bo.detail,bo.greeting,bo.inPerson,bo.claim,bo.question,bo.request,bo.returning,bo.previous,data.firstTrail,data.intro,data.title,data.original,data.draft,data.revised,data.hint,data.early,
            photo?.title,photo?.source,photo?.observation,photo?.note].every(text) ||
        !Array.isArray(data.choices) || data.choices.length !== 3 ||
        !data.choices.every(c => text(c?.text) && text(c.feedback) && typeof c.correct === 'boolean') ||
        data.choices.filter(c => c.correct).length !== 1) {
        throw new Error('Äventyrets innehåll är ogiltigt.')
    }
    return data as AdventureData
}

export async function loadAdventure(): Promise<Adventure> {
    const response = await fetch(`./adventures/${id}/adventure.json`,{signal:AbortSignal.timeout(10000)})
    if (!response.ok) throw new Error('Äventyret kunde inte hämtas.')
    return new Adventure(validate(await response.json()))
}

const storageWarning = 'Äventyret kan inte sparas i webbläsaren. Du kan fortsätta spela på den här sidan.'

interface Result { points:number, outings:number, ai:number, time:number|null }

export class Adventure {
    readonly clock = new PlayTime()
    readonly bonus:Progress
    private runBonus?:string|null
    private result?:Result
    private retired = false
    private stored:string|null = null
    readonly side:Excursions
    readonly finale:Finale
    readonly missions = missions
    readonly data:AdventureData
    private readonly progress = new Set<string>()
    private message = ''
    private firstCallSeconds = 10
    private answered = false

    constructor(data:AdventureData) {
        this.data = data
        this.side = new Excursions(data.excursions,data.outings,this.progress,()=>this.unlocked,()=>this.save())
        this.finale = new Finale(data.finale,()=>this.evidence===missions.length,id=>this.record(id))
        this.restore()
        this.bonus = new Progress(Object.values(bonusLessons).flat(),this.runBonus===undefined ? undefined : {
            raw:this.runBonus, save:raw=>{
                this.runBonus = raw
                if (!this.save()) throw new Error(storageWarning)
            }
        })
        if (this.finale.finished && !this.result) this.recordResult()
    }

    private restore() {
        const {data} = this
        try {
            this.stored = localStorage.getItem(key)
        } catch {
            this.message = storageWarning
            return
        }
        if (this.stored===null) return
        try {
            const entry = JSON.parse(this.stored)
            const legacy = Array.isArray(entry)
            const saved:unknown = legacy ? entry : entry.steps
            if (!Array.isArray(saved) || !saved.every(text)) throw new Error()
            if (saved.includes('chair-05')) this.progress.add('chair-05')
            if (saved.includes('coffee-04')) this.progress.add('coffee-04')
            if (saved.includes('key-03')) this.progress.add('key-03')
            if (saved.includes('gold-02')) this.progress.add('gold-02')
            if (saved.includes('bottle-01')) this.progress.add('bottle-01')
            if (saved.includes('bo-offer')) this.progress.add('bo-offer')
            if (saved.includes('bo-accepted')) this.progress.add('bo-accepted')
            // Only restore known steps with their prerequisites, never a saved score.
            for (const step of [data.missionId,data.stepId,data.photo.clueId]) {
                if (!saved.includes(step)) break
                this.progress.add(step)
            }
            if (this.unlocked) {
                for (const step of archiveSteps) {
                    if (!saved.includes(step)) break
                    if (step==='linked-05' && !(this.marked('receipt') && this.marked('inventory'))) break
                    this.progress.add(step)
                    if (step==='instruction-05') {
                        for (const mark of ['mark-receipt','mark-inventory']) if (saved.includes(mark)) this.progress.add(mark)
                    }
                }
                for (const step of ['booking-03','planned-03','service-card']) {
                    if (!saved.includes(step)) break
                    this.progress.add(step)
                }
                for (const step of ['laundry-04','notice-04','register-04']) {
                    if (!saved.includes(step)) break
                    this.progress.add(step)
                }
                for (const mission of missions) {
                    if (!saved.includes('guide-'+mission)) continue
                    this.progress.add('guide-'+mission)
                    break
                }
                if (saved.includes('sorting-02')) {
                    this.progress.add('sorting-02')
                    for (const id of materials) if (saved.includes(id)) this.progress.add(id)
                    if (this.sortedAll && saved.includes('white-shutters')) this.progress.add('white-shutters')
                }
            }
            this.finale.restore(saved,this.progress)
            if (this.finale.revealed && saved.includes('cove-landed')) this.progress.add('cove-landed')
            this.side.restore(saved)
            if (this.registerFound && saved.includes('radio-archive')) {
                this.progress.add('radio-archive')
                if (saved.includes('archive-read')) this.progress.add('archive-read')
            }
            if (this.cardFound && saved.includes('radio-laundry')) {
                this.progress.add('radio-laundry')
                if (saved.includes('laundry-read')) this.progress.add('laundry-read')
            }
            if (this.sketchFound && saved.includes('radio-work')) {
                this.progress.add('radio-work')
                if (saved.includes('work-read')) this.progress.add('work-read')
            }
            if (this.found && saved.includes('radio-trail')) {
                this.progress.add('radio-trail')
                if (saved.includes('trail-read')) this.progress.add('trail-read')
            }
            if (this.found && saved.includes('radio-bottle')) {
                this.progress.add('radio-bottle')
                if (saved.includes('radio-read') || this.bottleFound) this.progress.add('radio-read')
            }
            // v1 stores insertion order. Restore it only for validated steps, keeping the shared Set.
            for (const step of new Set(saved)) {
                if (this.progress.delete(step)) this.progress.add(step)
            }
            this.clock.restore(entry.elapsed,entry.known===true,this.finale.finished)
            if (!legacy && 'bonus' in entry) this.runBonus = typeof entry.bonus==='string' ? entry.bonus : null
            const result = entry.result
            if (this.finale.finished && result?.points===this.points && Number.isInteger(result.ai) &&
                Number.isInteger(result.outings)) this.result = {...result,time:this.finalTime}
        } catch {
            this.message = 'Sparade äventyrsframsteg kunde inte läsas. Du kan börja om.'
        }
    }

    private get firstContact() { return !this.answered && !this.offered && !this.unlocked }
    get waitingForCall() { return this.firstCallSeconds>0 && this.firstContact }
    get incomingCall() { return this.firstCallSeconds===0 && this.firstContact }

    advanceFirstCall(seconds:number) {
        if (!this.waitingForCall) return false
        this.firstCallSeconds = Math.max(0,this.firstCallSeconds-seconds)
        return this.incomingCall
    }

    answerFirstCall() { this.answered = true }

    get passagePending() {
        return this.finale.revealed && !this.finale.carrying && !this.finale.finished && !this.progress.has('cove-landed')
    }
    landAtCove() {
        if (this.passagePending) this.record('cove-landed')
    }

    get bottleFound() { return this.progress.has('bottle-01') }
    get offered() { return this.progress.has('bo-offer') }
    get unlocked() { return this.started || this.progress.has('bo-accepted') }
    get started() { return this.progress.has(this.data.missionId) }
    get corrected() { return this.progress.has(this.data.stepId) }
    get found() { return this.progress.has(this.data.photo.clueId) }
    get goldFound() { return this.progress.has('gold-02') }
    get sorting() { return this.progress.has('sorting-02') }
    get sorted() { return new Set(materials.filter(id=>this.progress.has(id))) }
    get sortedAll() { return materials.every(id=>this.progress.has(id)) }
    get sketchFound() { return this.progress.has('white-shutters') }
    get bookingRead() { return this.progress.has('booking-03') }
    get planned() { return this.progress.has('planned-03') }
    get cardFound() { return this.progress.has('service-card') }
    get keyFound() { return this.progress.has('key-03') }
    get washing() { return this.progress.has('laundry-04') }
    get noticeReady() { return this.progress.has('notice-04') }
    get registerFound() { return this.progress.has('register-04') }
    get coffeeFound() { return this.progress.has('coffee-04') }
    get islandMystery() {
        const count = this.evidence
        return count>=3 && count<missions.length ? this.data.finale.turn : undefined
    }
    get evidence() { return missions.filter(id=>this.complete(id)).length }
    get points() {
        const solved = [this.corrected,this.sortedAll,this.planned,this.noticeReady,this.linked].filter(Boolean).length
        return 100*solved+50*this.evidence+(this.finale.finished ? 250 : 0)
    }

    complete(id:Mission) {
        switch (id) {
            case 'village': return this.found
            case 'andebol': return this.sketchFound
            case 'english': return this.cardFound
            case 'laundry': return this.registerFound
            case 'archive': return this.inventoryFound
        }
    }

    get mission():Mission|undefined {
        if (!this.unlocked) return
        let first:Mission|undefined
        for (const mission of missions) {
            if (this.complete(mission)) continue
            if (this.progress.has('guide-'+mission)) return mission
            first ??= mission
        }
        return first
    }

    select(mission:Mission) {
        if (!this.unlocked || this.complete(mission) || this.mission===mission) return
        for (const id of missions) this.progress.delete('guide-'+id)
        this.record('guide-'+mission)
    }

    get archiving() { return this.progress.has('archive-05') }
    get sourcesReady() { return this.progress.has('sources-05') }
    get instructed() { return this.progress.has('instruction-05') }
    get linked() { return this.progress.has('linked-05') }
    get inventoryFound() { return this.progress.has('inventory-05') }
    get chairFound() { return this.progress.has('chair-05') }
    get archiveReceived() { return this.progress.has('radio-archive') }
    get archiveUnread() { return this.archiveReceived && !this.progress.has('archive-read') }

    transmitArchive() {
        if (!this.registerFound || this.archiving || this.archiveReceived) return false
        this.record('radio-archive')
        return true
    }

    discoverChair() { this.record('chair-05') }

    startArchive() {
        if (!this.unlocked) return
        this.select('archive')
        this.record('archive-05')
    }

    chooseSources(ids:ReadonlySet<string>) {
        if (!this.archiving || ids.size!==2 || !ids.has('receipt') || !ids.has('inventory')) return false
        this.record('sources-05')
        return true
    }

    instruct(index:number) {
        if (!this.sourcesReady || index!==1) return false
        this.record('instruction-05')
        return true
    }

    marked(id:DocumentId) { return this.progress.has('mark-'+id) }
    get archiveRow() { return this.data.archive.rows.find(row=>row.box===this.data.archive.link)! }
    mark(id:DocumentId,box:string) {
        if (!this.instructed || (id!=='receipt' && id!=='inventory') || box!==this.data.archive.link) return false
        this.record('mark-'+id)
        return true
    }

    compare() {
        if (this.marked('receipt') && this.marked('inventory')) this.record('linked-05')
    }

    collectInventory() {
        if (this.linked) this.record('inventory-05')
    }

    startLaundry() {
        if (!this.unlocked) return
        this.select('laundry')
        this.record('laundry-04')
    }

    prepareNotice(selected:ReadonlySet<string>) {
        if (!this.washing || this.noticeReady) return
        const fields = this.data.laundry.fields
        const missing = fields.filter(f=>f.needed && !selected.has(f.id))
        const extra = [...selected].filter(id=>!fields.some(f=>f.id===id && f.needed))
        if (!missing.length && !extra.length) this.record('notice-04')
        return {missing,extra}
    }

    collectRegister() {
        if (this.noticeReady) this.record('register-04')
    }

    discoverCoffee() { this.record('coffee-04') }
    get laundryReceived() { return this.progress.has('radio-laundry') }
    get laundryUnread() { return this.laundryReceived && !this.progress.has('laundry-read') }
    transmitLaundry() {
        if (!this.cardFound || this.washing || this.laundryReceived) return false
        this.record('radio-laundry')
        return true
    }

    readBooking() {
        if (this.unlocked) this.record('booking-03')
    }

    confirmStatus(status:string) {
        if (!this.bookingRead || status!==this.data.service.correct) return false
        this.record('planned-03')
        return true
    }

    collectCard() {
        if (this.planned) this.record('service-card')
    }

    discoverKey() { this.record('key-03') }

    get workReceived() { return this.progress.has('radio-work') }
    get workUnread() { return this.workReceived && !this.progress.has('work-read') }

    transmitWork() {
        if (!this.sketchFound || this.bookingRead || this.workReceived) return false
        this.record('radio-work')
        return true
    }

    discoverGold() { this.record('gold-02') }

    startSorting() {
        if (!this.unlocked) return
        this.select('andebol')
        this.record('sorting-02')
    }

    sort(id:Material,bin:string) {
        if (!this.sorting || this.progress.has(id) || !this.data.recycling.items.some(i=>i.id===id && i.bin===bin)) return false
        this.record(id)
        return true
    }

    collectSketch() {
        if (this.sortedAll) this.record('white-shutters')
    }

    get trailReceived() { return this.progress.has('radio-trail') }
    get trailUnread() { return this.trailReceived && !this.progress.has('trail-read') }

    transmitTrail() {
        if (!this.found || this.sorting || this.trailReceived) return false
        this.record('radio-trail')
        return true
    }
    get warning() { return this.message }

    private record(step:string) {
        if (this.progress.has(step)) return
        this.progress.add(step)
        if (this.finale.finished && !this.result) this.recordResult()
        this.save()
    }

    private get finalTime() { return this.clock.known ? this.clock.elapsed : null }
    get outcome() { return this.result }

    private recordResult() {
        this.clock.finish()
        this.result = {points:this.points,outings:this.side.bonus,ai:this.bonus.score,time:this.finalTime}
    }

    get previous():Result|undefined {
        try {
            const value = JSON.parse(localStorage.getItem(key+':last') ?? 'null')
            if (value?.points===1000 && Number.isInteger(value.outings) && Number.isInteger(value.ai) &&
                (value.time===null || (Number.isFinite(value.time) && value.time>=0))) return value
        } catch { return undefined }
    }

    restart() {
        if (!this.result || this.retired) return false
        try {
            if (localStorage.getItem(key)!==this.stored) return false
            localStorage.setItem(key+':last',JSON.stringify(this.result))
            localStorage.setItem(key,JSON.stringify({steps:[],elapsed:0,known:true,bonus:null}))
            this.retired = true
            return true
        } catch { return false }
    }

    checkpoint(active:boolean) {
        if (this.clock.update(active) || this.clock.running) this.save()
    }

    private save() {
        if (this.retired) return false
        try {
            // A stale tab must not overwrite a restart or a newer checkpoint.
            if (localStorage.getItem(key)!==this.stored) {
                this.message = 'Sparningen har ändrats i en annan flik. Ladda om sidan.'
                return false
            }
            const raw = JSON.stringify({steps:[...this.progress],elapsed:this.clock.elapsed,known:this.clock.known,
                bonus:this.runBonus,result:this.result})
            localStorage.setItem(key,raw)
            this.stored = raw
            if (this.result) localStorage.setItem(key+':last',JSON.stringify(this.result))
            this.message = ''
            return true
        } catch {
            this.message = storageWarning
            return false
        }
    }

    get received() { return this.progress.has('radio-bottle') }
    get bottleAvailable() { return this.progress.has('radio-read') && !this.bottleFound }
    get unread() { return this.received && !this.progress.has('radio-read') && !this.bottleFound }

    transmit(aboard:boolean) {
        if (!aboard || !this.found || this.bottleFound || this.received) return false
        this.record('radio-bottle')
        return true
    }

    get unreadCount() {
        return [this.unread,this.trailUnread,this.workUnread,this.laundryUnread,this.archiveUnread].filter(Boolean).length
    }

    newestFirst(ids:readonly string[]):string[] {
        return [...this.progress].filter(id=>ids.includes(id)).reverse()
    }

    acknowledge(id?:string) {
        if (this.archiveUnread && (id===undefined || id==='radio-archive')) this.record('archive-read')
        if (this.laundryUnread && (id===undefined || id==='radio-laundry')) this.record('laundry-read')
        if (this.workUnread && (id===undefined || id==='radio-work')) this.record('work-read')
        if (this.trailUnread && (id===undefined || id==='radio-trail')) this.record('trail-read')
        if (this.unread && (id===undefined || id==='radio-bottle')) this.record('radio-read')
    }

    discoverBottle():boolean {
        if (!this.bottleAvailable) return false
        this.record('bottle-01')
        return true
    }

    offer():void {
        if (!this.unlocked) this.record('bo-offer')
    }

    accept():void {
        if (this.offered) this.record('bo-accepted')
    }

    start():void {
        if (this.unlocked) {
            this.select('village')
            this.record(this.data.missionId)
        }
    }

    answer(index:number):boolean {
        if (!this.started || !Number.isInteger(index) || !this.data.choices[index]?.correct) return false
        this.record(this.data.stepId)
        return true
    }

    collect():void {
        if (this.corrected) this.record(this.data.photo.clueId)
    }
}
