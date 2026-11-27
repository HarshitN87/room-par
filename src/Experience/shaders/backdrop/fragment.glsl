uniform vec3 uTopColor;
uniform vec3 uBottomColor;
uniform vec3 uGlowColor;
uniform float uGlowStrength;

varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
    // View-space smooth radial studio vignette that always frames the camera center cleanly
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.25, 0.85, h));

    // Soft center studio glow using screen/uv coordinates on the dome around view axis
    float centerGlow = pow(max(0.0, 1.0 - abs(dir.y) * 1.15), 2.0);
    col += uGlowColor * centerGlow * uGlowStrength;

    gl_FragColor = vec4(col, 1.0);
}
