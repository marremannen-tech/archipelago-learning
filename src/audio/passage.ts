// Genom dimman — 16 bars in D minor, 120 BPM. Tails wrap across the loop seam.
export function passageTheme(rate:number) {
    const beat = .5, tau = Math.PI*2
    const track = new Float32Array(64*beat*rate)
    const chords = [
        [38,45,53,64],[38,45,53,62],[34,41,50,57],[33,40,49,58],
        [38,45,53,64],[36,43,52,62],[31,38,46,57],[33,40,49,55],
        [34,41,50,57],[36,43,52,58],[38,45,53,60],[38,45,53,64],
        [31,38,46,57],[34,41,50,64],[33,40,50,58],[33,40,49,58]
    ]
    const melody = [
        [0,69],[.75,74],[1.5,76],[3,77],[4.5,76],[5,74],[6.5,69],
        [8,70],[9.5,74],[10,77],[11.5,76],[13,73],[14.5,69],
        [16,69],[16.75,74],[17.5,76],[19,81],[20.5,79],[21,76],[22.5,72],
        [24,70],[25.5,69],[26,67],[28,64],[29.5,67],[31,73],
        [32,77],[33,81],[34.5,82],[35.5,81],[37,79],[38,76],[39.5,72],
        [40,74],[41.5,77],[42,81],[43.5,84],[45,81],[46.5,76],
        [48,79],[48.75,77],[49.5,74],[51,70],[52,69],[53.5,74],[55,76],
        [56,70],[57.5,69],[58,64],[60,67],[61,64],[62.5,61]
    ]
    function voice(at:number,key:number,duration:number,level:number,kind:'strings'|'pulse'|'bell'|'drum') {
        const offset = Math.round(at*beat*rate), length = Math.round(duration*rate)
        const omega = tau*440*2**((key-69)/12)
        for (let i=0;i<length;i++) {
            const t = i/rate, p = omega*t
            let wave:number
            if (kind==='strings') {
                const vibrato = .08*Math.sin(31*t)
                wave = (.58*Math.sin(p+vibrato)+.38*Math.sin(p*1.006)+.19*Math.sin(2*p+vibrato)+.09*Math.sin(3*p))*Math.sin(Math.PI*i/length)**2
            } else if (kind==='pulse') {
                wave = (Math.sin(p)+.45*Math.sin(2*p)+.25*Math.sin(3*p)+.14*Math.sin(5*p))*Math.min(1,t*95)*Math.exp(-t*11)
            } else if (kind==='bell') {
                wave = (Math.sin(p)+.42*Math.sin(p*2.002)+.19*Math.sin(p*4.013)*Math.exp(-t*6))*Math.min(1,t*210)*Math.exp(-t*2.7)
            } else {
                const skin = p+6*(1-Math.exp(-t*45))
                wave = (Math.sin(skin)+.35*Math.sin(skin*1.49))*Math.min(1,t*420)*Math.exp(-t*10)
            }
            track[(offset+i)%track.length] += level*wave*Math.min(1,(length-i)/(.025*rate))
        }
    }
    chords.forEach(([bass,fifth,third,high],bar)=>{
        const at = bar*4
        for (const key of [bass,fifth,third,high]) voice(at-.6,key,2.65,key===bass ? .16 : .075,'strings')
        const pattern = [bass,fifth,third,fifth,bass,third,high,fifth]
        pattern.forEach((key,i)=>voice(at+i*.5,key,.32,i%3===0 ? .17 : .095,'pulse'))
        for (const step of [0,1.5,3]) voice(at+step,step===0 ? 35 : 42,.45,step===0 ? .19 : .10,'drum')
        if (bar>=8 && bar<15) {
            for (const step of [.75,2.25,3.75]) voice(at+step,third+12,.16,.063,'pulse')
        }
    })
    for (const [at,key] of melody) {
        voice(at,key,1.8,.19,'bell')
        voice(at+.75,key,1.4,.054,'bell')
    }
    return track
}
