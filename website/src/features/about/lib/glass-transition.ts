import { fragmentShader, vertexShader } from './slider-shaders';

export function createGlassTransition(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  for (const name of ['uSpeedMultiplier', 'uDistortionStrength', 'uGlassRefractionStrength',
    'uGlassChromaticAberration', 'uGlassBubbleClarity', 'uGlassEdgeGlow', 'uGlassLiquidFlow']) {
    gl.uniform1f(gl.getUniformLocation(program, name), 1);
  }
  const resolution = gl.getUniformLocation(program, 'uResolution');
  const progress = gl.getUniformLocation(program, 'uProgress');
  const cropScale = gl.getUniformLocation(program, 'uTexture2CropScale');
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const slots = ['uTexture1', 'uTexture2'].map((name, index) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, name), index);
    return { texture, source: '', sampler: gl.getUniformLocation(program, name), size: gl.getUniformLocation(program, name + 'Size') };
  });

  return {
    prepare(from: HTMLImageElement, to: HTMLImageElement) {
      if (gl.isContextLost() || !from.naturalWidth || !to.naturalWidth) return false;
      // Match the full-width photo's refraction distance on its centered phone crop.
      const squareCrop = to.currentSrc.includes('/images/about/slides/') && to.currentSrc.includes('-square-');
      gl.uniform1f(cropScale, squareCrop ? 2752 / 1536 : 1);
      // Keep the outgoing photo in its existing GPU slot on the next switch.
      let first = slots.findIndex(slot => slot.source === from.currentSrc);
      if (first === -1) first = slots[0].source === to.currentSrc ? 1 : 0;
      for (const [index, image] of [from, to].entries()) {
        const unit = index === 0 ? first : 1 - first;
        const slot = slots[unit];
        if (slot.source !== image.currentSrc) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          if (gl.getError() !== gl.NO_ERROR) return false;
          slot.source = image.currentSrc;
        }
        gl.uniform1i(slots[index].sampler, unit);
        gl.uniform2f(slots[index].size, image.naturalWidth, image.naturalHeight);
      }
      return true;
    },
    resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(1500000 / Math.max(1, width * height)));
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(resolution, width, height);
    },
    draw(value: number) {
      gl.uniform1f(progress, value);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      slots.forEach(({ texture }) => gl.deleteTexture(texture));
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    },
  };
}
