void main() {
  vec2 uv = gl_PointCoord;
  float strength = 0.05 / length(uv - 0.5) - 0.1;
  gl_FragColor = vec4(1.0, 1.0, 1.0, strength);
}