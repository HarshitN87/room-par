uniform sampler2D tDiffuse;
uniform float uVignette;
uniform float uSaturation;
uniform float uContrast;

varying vec2 vUv;

void main() {
    vec4 texel = texture2D(tDiffuse, vUv);
    vec3 col = texel.rgb;

    // Gentle saturation boost for rich Bruno-Simon palette
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(luma), col, uSaturation);

    // Subtle filmic S-curve contrast
    col = (col - 0.5) * uContrast + 0.5;
    col = max(col, 0.0);

    // Subtle studio vignette framing the diorama
    float dist = distance(vUv, vec2(0.5));
    float vig = smoothstep(0.42, 0.95, dist);
    col *= 1.0 - vig * uVignette;

    gl_FragColor = vec4(col, texel.a);
}
