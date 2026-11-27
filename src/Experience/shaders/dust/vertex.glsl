uniform float uTime;
uniform float uPixelRatio;

attribute float aScale;
attribute float aPhase;

varying float vAlpha;

void main() {
    vec3 pos = position;
    float t = uTime * 0.0005 + aPhase;

    pos.y += mod(t * 0.35, 2.4) - 1.2;
    pos.x += sin(t * 1.1 + aPhase) * 0.08;
    pos.z += cos(t * 0.9 + aPhase * 1.3) * 0.08;

    float heightFade = sin(clamp((pos.y - 0.1) / 2.6, 0.0, 1.0) * 3.14159);
    vAlpha = heightFade * (0.35 + 0.35 * sin(t * 2.0));

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aScale * uPixelRatio * (90.0 / -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
}
