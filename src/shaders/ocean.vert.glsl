uniform float time;
uniform vec4 waves[3];
attribute vec3 waveWeight;
uniform vec3 islands[ISLAND_COUNT];
varying float shore;
varying vec3 point;
varying vec2 slope;
void main(){
    point = (modelMatrix * vec4(position,1.)).xyz;
    shore = 1000.;
    for (int i = 0; i < ISLAND_COUNT; i++) {
        shore = min(shore, length(point.xz - islands[i].xy) - islands[i].z);
    }
    slope = vec2(0.);
    for (int i = 0; i < 3; i++) {
        vec4 wave = waves[i];
        float phase = dot(point.xz, wave.xy) + time * wave.z;
        float amplitude = wave.w * waveWeight[i];
        point.y += amplitude * sin(phase);
        slope += amplitude * cos(phase) * wave.xy;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
}
