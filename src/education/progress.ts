import pairs from './bonus.json' with { type: 'json' }
import { allQuestionIds, pointsPerLesson, questionIds } from './course.ts'

const key = 'archipelago-learning:ai-introduktion:v1'

export class Progress {
    readonly started = new Set<number>()
    readonly completed = new Set<number>()
    readonly solved = new Set<string>()
    readonly ids: number[]
    medalShown = false
    warning = ''

    private readonly persist?: (raw:string|null)=>void

    constructor(ids: number[],run?:{raw:string|null,save:(raw:string|null)=>void}) {
        this.ids = ids
        this.persist = run?.save
        let raw: string | null
        try {
            raw = run ? run.raw : localStorage.getItem(key)
        } catch {
            this.storageWarning()
            return
        }
        if (!raw) return
        try {
            const data = JSON.parse(raw)
            if (!Array.isArray(data.started) || !Array.isArray(data.solved)) throw new Error()
            const answers = new Set(data.solved)
            // Derive completion and points from known questions, never from saved totals.
            for (const id of ids) {
                const questions = questionIds(id)
                for (const q of allQuestionIds(id)) if (answers.has(q)) this.solved.add(q)
                if (data.started.includes(id) || questions.some(q => answers.has(q))) this.started.add(id)
                if (questions.every(q => answers.has(q))) this.completed.add(id)
            }
            this.medalShown = this.finished && data.medalShown === true
        } catch {
            this.warning = 'Sparade framsteg kunde inte läsas. Du kan börja om.'
        }
    }

    get score() { return this.completed.size * pointsPerLesson }
    get finished() { return this.completed.size === this.ids.length && this.ids.length === 10 }

    private storageWarning() {
        this.warning = 'Framstegen kan inte sparas i webbläsaren. Du kan fortsätta spela på den här sidan.'
    }

    private save() {
        try {
            const raw = JSON.stringify({
                started:[...this.started], completed:[...this.completed],
                solved:[...this.solved], medalShown:this.medalShown
            })
            if (this.persist) this.persist(raw)
            else localStorage.setItem(key,raw)
            this.warning = ''
        } catch {
            this.storageWarning()
        }
    }

    begin(id:number) {
        if (!this.ids.includes(id) || this.started.has(id)) return
        this.started.add(id)
        this.save()
    }

    credit(id:number, question:string) {
        const questions = questionIds(id)
        if (!this.ids.includes(id) || !questions.includes(question) || this.solved.has(question)) return
        this.started.add(id)
        this.solved.add(question)
        if (questions.every(q => this.solved.has(q))) this.completed.add(id)
        this.save()
    }

    showMedal() {
        if (!this.finished || this.medalShown) return
        this.medalShown = true
        this.save()
    }

    reset() {
        this.started.clear()
        this.solved.clear()
        this.completed.clear()
        this.medalShown = false
        try {
            if (this.persist) this.persist(null)
            else localStorage.removeItem(key)
            this.warning = ''
        } catch {
            this.warning = 'Bara denna spelomgång återställdes. Webbläsaren tillåter inte att sparade framsteg raderas.'
        }
    }
}

export const bonusLessons:Readonly<Record<number,readonly number[]>> = pairs

export function bonusStatus(progress:Progress, buoy:number) {
    const ids = bonusLessons[buoy]
    const complete = ids.every(id=>progress.completed.has(id))
    const remaining = ids.filter(id=>!progress.completed.has(id))
    const solved = ids.flatMap(questionIds).filter(q=>progress.solved.has(q)).length
    return {complete, solved, lessons:complete ? ids : remaining}
}
