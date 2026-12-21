uniform sampler2D grain;
uniform float time;
varying vec3 trail;
varying vec2 world;

void main() {
    float age = trail.y;
    vec2 noise = texture2D(grain, (world * 3.2 + vec2(time, -time)) / 256.).rg;
    float bubbles = texture2D(grain, (world * 15. + time * 1.4) / 256.).b;
    float x = abs(trail.x + (noise.x - .5) * .17);
    float lip = abs(x - .65);
    float ridge = 1. - smoothstep(.02, .21, lip);
    ridge += .33 * (1. - smoothstep(.0,.09,abs(x-.39))) * noise.y;
    float wash = (1. - smoothstep(.08, .59, x)) * exp(-age * 3.5);
    float foam = smoothstep(.24, .81, .45 * noise.y + .55 * bubbles);
    float opacity = (ridge * .8 + wash) * (.22 + foam) * trail.z;
    opacity *= 1. - smoothstep(.04, 1., age);
    gl_FragColor = vec4(mix(vec3(.32,.793,.844), vec3(1.), foam), min(.94, opacity));
}
