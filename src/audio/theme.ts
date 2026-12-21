// Eight slow bars in D minor. Wrap the decays into the first bar for a seamless loop.
export function titleTheme(rate:number) {
    const beat = .9
    const track = new Float32Array(Math.round(32*beat*rate))
    function note(start:number,midi:number,pad:boolean,level:number) {
        const offset = Math.round(start*beat*rate)
        const omega = 2*Math.PI*440*2**((midi-69)/12)
        const duration = pad ? 6 : 4
        for (let i=0;i<duration*rate;i++) {
            const t = i/rate, phase = omega*t
            const tone = pad
                ? (Math.sin(phase)+.45*Math.sin(phase*1.004))*Math.sin(Math.PI*t/duration)**2
                : (Math.sin(phase)+.36*Math.sin(phase*2.006)+.13*Math.sin(phase*3.97))
                    * Math.min(1,t*55)*Math.exp(-1.32*t)*Math.min(1,(duration-t)*5)
            track[(offset+i)%track.length] += level*tone
        }
    }
    const chords = [[38,45,53],[38,45,52],[34,41,50],[34,45,52],
        [31,43,50],[36,43,52],[33,45,50],[33,40,49]]
    chords.forEach((chord,bar)=>chord.forEach((key,i)=>note(bar*4,key,true,i===0 ? .115 : .064)))
    for (const [start,key] of [[0,69],[1.5,74],[2,77],[4.5,76],[6,69],
        [8,65],[9.5,69],[10,74],[13,76],[14.5,72],[16,70],[17.5,74],
        [18,81],[20.5,79],[22,76],[24,74],[25.5,69],[27,64],[29,73]]) {
        note(start,key,false,.25)
        note(start+.75,key,false,.055)
    }
    return track
}
