import config from './graphics.json' with { type: 'json' }

export const levels = config.levels

export function pixelRatio(width:number, height:number, dpr:number, level:number) {
    return Math.min(dpr,1.5,1920/width,Math.sqrt(config.pixelBudget/(width*height))) * levels[level].scale
}

export class Quality {
    level = 0
    automatic = true
    private samples:number[] = []
    private elapsed = 0
    private slow = 0
    private fast = 0
    private cooldown = 0
    private recovery = 5

    reset() {
        this.samples.length = 0
        this.elapsed = this.slow = this.fast = 0
    }

    select(value:string) {
        this.automatic = value === 'auto'
        this.level = this.automatic ? 0 : Number(value)
        this.cooldown = 0
        this.recovery = 5
        this.reset()
    }

    // Sample active time only. Back off after each upward probe to limit oscillation.
    observe(ms:number) {
        if (!this.automatic || ms<=0) return false
        if (this.cooldown>0) {
            this.cooldown -= ms
            return false
        }
        this.samples.push(ms)
        this.elapsed += ms
        if (this.elapsed<2000) return false
        const p95 = this.samples.sort((a,b)=>a-b)[Math.ceil(this.samples.length*.95)-1]
        this.samples.length = this.elapsed = 0
        // Allow timestamp rounding at a stable 30 Hz.
        this.slow = p95>34 ? this.slow+1 : 0
        this.fast = p95<24 ? this.fast+1 : 0
        if (this.slow>=2 && this.level<levels.length-1) {
            this.level++
        } else if (this.fast>=this.recovery && this.level>0) {
            this.level--
            this.recovery = Math.min(60,this.recovery*2)
        } else return false
        this.reset()
        this.cooldown = 5000
        return true
    }
}
