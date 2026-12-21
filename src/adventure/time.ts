export class PlayTime {
    private since?:number
    private total = 0
    private complete = true
    private stopped = false

    restore(ms:unknown,complete:boolean,finished:boolean) {
        const valid = typeof ms==='number' && Number.isFinite(ms) && ms>=0 && ms<=Number.MAX_SAFE_INTEGER
        this.total = valid ? ms : 0
        this.complete = valid && complete
        this.stopped = finished
    }

    get elapsed() { return this.total + (this.since===undefined ? 0 : performance.now()-this.since) }
    get known() { return this.complete }
    get running() { return this.since!==undefined }

    update(active:boolean) {
        if (this.stopped || active===this.running) return false
        if (active) this.since = performance.now()
        else {
            this.total = this.elapsed
            this.since = undefined
        }
        return true
    }

    finish() {
        this.update(false)
        this.stopped = true
    }
}

export function formatTime(ms:number|null) {
    if (ms===null) return 'Fullständig tid saknas'
    const seconds = Math.floor(ms/1000)
    const hours = Math.floor(seconds/3600)
    const minutes = Math.floor(seconds/60)%60
    return `${hours ? hours+' tim ' : ''}${minutes} min ${String(seconds%60).padStart(2,'0')} sek`
}
