export interface Excursion {
    buoy:number
    title:string
    minutes:number
    radio:string
    task:string
    hint:string
    reply:string
}

export interface OutingData {
    parcel:string, photo:string, codes:{pattern:string,message:string}[], signal:string,
    objects:string[], cards:string[], captions:string[], caption:string
}

export function checkExcursions(list:Excursion[],data:OutingData) {
    const valid = (value:unknown)=>typeof value==='string' && !!value.trim()
    const strings = (items:string[],n:number)=>Array.isArray(items) && items.length===n && items.every(valid) && new Set(items).size===n
    if (!data || !valid(data.parcel) || !valid(data.photo) || !strings(data.cards,2) || !strings(data.captions,3) ||
        !data.captions.includes(data.caption) || !strings(data.objects,3) || !Array.isArray(data.codes) ||
        !strings(data.codes.map(c=>c?.pattern),3) || !strings(data.codes.map(c=>c?.message),3) ||
        !data.codes.some(c=>c.pattern===data.signal)) throw new Error('Utflykternas underlag är ogiltigt.')
    if (!Array.isArray(list) || list.length!==5 || !list.every((e,i)=>e?.buoy===6+i && e.buoy<=10 &&
        Number.isInteger(e.minutes) && e.minutes>0 && [e.title,e.radio,e.task,e.hint,e.reply].every(t=>typeof t==='string' && t.trim()))) {
        throw new Error('Utflykternas innehåll är ogiltigt.')
    }
}

export class Excursions {
    readonly list:Excursion[]
    private readonly progress:Set<string>
    private readonly unlocked:()=>boolean
    private readonly save:()=>void
    private destination?:number
    readonly data:OutingData

    constructor(list:Excursion[],data:OutingData,progress:Set<string>,unlocked:()=>boolean,save:()=>void) {
        this.list = list
        this.data = data
        this.progress = progress
        this.unlocked = unlocked
        this.save = save
    }

    restore(saved:string[]) {
        if (!this.unlocked()) return
        for (const {buoy} of this.list) {
            if (saved.includes(`side-${buoy}`)) {
                this.progress.add(`side-${buoy}`)
                if (buoy===7 && saved.includes('photo-hint')) this.progress.add('photo-hint')
                if (buoy===6 && saved.includes('parcel')) this.progress.add('parcel')
                if (buoy===9) for (let i=0;i<3;i++) {
                    if (saved.includes(`trash-${i}`)) this.progress.add(`trash-${i}`)
                }
                if (saved.includes(`bonus-${buoy}`) && this.ready(buoy)) this.progress.add(`bonus-${buoy}`)
            }
            if (!this.destination && !this.done(buoy) && saved.includes(`route-${buoy}`)) {
                this.destination = buoy
                this.progress.add(`route-${buoy}`)
            }
        }
    }
    get searching() { return this.active(7) && !this.progress.has('photo-hint') }
    revealPhoto() {
        if (!this.searching) return
        this.progress.add('photo-hint')
        this.save()
    }
    get selected() { return this.destination }
    get bonus() { return this.list.filter(e=>this.done(e.buoy)).length*100 }
    get carrying() { return this.progress.has('parcel') && !this.done(6) }
    done(id:number) { return this.progress.has(`bonus-${id}`) }
    active(id:number) { return this.progress.has(`side-${id}`) && !this.done(id) }
    get(id:number) { return this.list.find(e=>e.buoy===id) }

    follow(id?:number) {
        if (id!==undefined && (!this.unlocked() || !this.get(id) || this.done(id))) return
        if (this.destination===id) return
        if (this.destination) this.progress.delete(`route-${this.destination}`)
        this.destination = id
        if (id) this.progress.add(`route-${id}`)
        this.save()
    }
    accept(id:number) {
        if (!this.unlocked() || !this.get(id) || this.done(id)) return false
        this.progress.add(`side-${id}`)
        if (this.destination===id) this.save()
        else this.follow(id)
        return true
    }
    pickup() {
        if (!this.active(6) || this.carrying) return false
        this.progress.add('parcel')
        this.save()
        return true
    }
    collected(index:number) { return this.progress.has(`trash-${index}`) }
    get count() { return Number(this.collected(0))+Number(this.collected(1))+Number(this.collected(2)) }
    gather(index:number) {
        if (!this.active(9) || !Number.isInteger(index) || index<0 || index>2 || this.collected(index)) return false
        this.progress.add(`trash-${index}`)
        this.save()
        return true
    }
    private ready(id:number) {
        if (id===6) return this.progress.has('parcel')
        if (id===9) return this.count===3
        return true
    }
    finish(id:number,answer:string) {
        if (!this.active(id) || !this.ready(id)) return false
        const expected = ['ekan','english',this.data.signal,'recycling',this.data.caption][id-6]
        if (answer!==expected) return false
        this.progress.add(`bonus-${id}`)
        if (this.destination===id) this.follow()
        else this.save()
        return true
    }
}
