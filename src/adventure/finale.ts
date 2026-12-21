export interface FinaleData {
    turn:string
    check:string
    handover:string
    bottleLetter:string
    missing:string
    ending:string
    claim:string
    houses:{name:string,traits:string[]}[]
    clues:string[]
    mismatch:string[]
    reveal:string
    directions:string
    wrongCase:string
    question:string
    answers:{line:string,reply:string,correct:boolean}[]
    thanks:string
    farewell:string
    harborbotHint:string
    harborbot:string
}

export const stages = ['house-matched','source-matched','cove-open','drawing-taken','lighthouse-seen','register-fixed'] as const

export function checkFinale(data:FinaleData|undefined) {
    const text = (s:unknown)=>typeof s==='string' && !!s.trim()
    const four = (row:string[])=>Array.isArray(row) && row.length===4 && row.every(text)
    if (!data || ![data.missing,data.ending,data.claim,data.reveal,data.directions,data.wrongCase,data.question,data.thanks,data.farewell,
        data.turn,data.check,data.handover,data.bottleLetter,data.harborbotHint,data.harborbot].every(text) ||
        !four(data.clues) || !four(data.mismatch) || !Array.isArray(data.houses) || data.houses.length<5 ||
        !data.houses.every(h=>text(h?.name) && four(h.traits)) || new Set(data.houses.map(h=>h.name)).size!==data.houses.length ||
        !Array.isArray(data.answers) || data.answers.length!==3 || data.answers.filter(a=>a?.correct).length!==1 ||
        !data.answers.every(a=>text(a?.line) && text(a.reply) && typeof a.correct==='boolean')) {
        throw new Error('Ogiltigt underlag till slutgåtan.')
    }
    const matches = (skip:number)=>data.houses.filter(h=>data.clues.every((c,i)=>i===skip || h.traits[i]===c))
    if (matches(-1).length!==1 || data.clues.some((_,i)=>matches(i).length<2)) {
        throw new Error('Slutgåtan måste kräva alla fyra kännetecken och ha en enda lösning.')
    }
}

export class Finale {
    private readonly data:FinaleData
    private readonly ready:()=>boolean
    private readonly record:(id:string)=>void
    private step = 0

    constructor(data:FinaleData,ready:()=>boolean,record:(id:string)=>void) {
        this.data = data
        this.ready = ready
        this.record = record
    }

    restore(saved:readonly string[],progress:Set<string>) {
        if (!this.ready()) return
        for (const stage of stages) {
            // Older medals predate the window step, but still require the entire earlier chain.
            if (!saved.includes(stage) && !(stage==='lighthouse-seen' && saved.includes('register-fixed'))) break
            progress.add(stage)
            this.step++
        }
    }

    get available() { return this.ready() }
    get houseMatched() { return this.step>=1 }
    get solved() { return this.step>=2 }
    get revealed() { return this.step>=3 }
    get carrying() { return this.step>=4 && !this.finished }
    get lighthouseSeen() { return this.step>=5 }
    get finished() { return this.step===stages.length }
    get house() { return this.data.houses.find(h=>this.mismatch(h.name)===-1)! }

    private advance(stage:typeof stages[number]) {
        if (!this.available || stages[this.step]!==stage) return false
        this.step++
        this.record(stage)
        return true
    }

    mismatch(name:string) {
        const house = this.data.houses.find(h=>h.name===name)
        return this.data.clues.findIndex((trait,i)=>house?.traits[i]!==trait)
    }
    chooseHouse(name:string) { return this.mismatch(name)===-1 && this.advance('house-matched') }
    chooseSource(source:string) { return source==='service-card' && this.advance('source-matched') }
    reveal() { return this.advance('cove-open') }
    take(caseId:string) { return caseId==='case-b' && this.advance('drawing-taken') }
    seeLighthouse() { return this.advance('lighthouse-seen') }
    explain(index:number) { return !!this.data.answers[index]?.correct && this.advance('register-fixed') }
}
