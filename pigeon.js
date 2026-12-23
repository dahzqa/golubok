const vertexSource = `
  attribute vec3 position;
  attribute vec3 normal;
  attribute vec2 uv;
  uniform vec2 angle;
  varying vec2 featherUV;
  varying vec3 surfaceNormal;

  vec3 rotate(vec3 point) {
    return vec3(angle.x * point.x - angle.y * point.y,
                angle.y * point.x + angle.x * point.y, point.z);
  }

  void main() {
    vec3 pose = rotate(position);
    float across = dot(pose, vec3(0.55470, 0.83205, 0.0));
    float height = dot(pose, vec3(-0.10341, 0.06894, 0.99225));
    float depth = dot(pose, vec3(0.82560, -0.55040, 0.12428));
    vec2 pixel = vec2(270.0 + 140.6 * across, 370.4 - 121.9 * height);
    gl_Position = vec4(pixel.x / 266.5 - 1.0, 1.0 - pixel.y / 228.5, -depth * 0.19, 1.0);
    featherUV = uv;
    surfaceNormal = rotate(normal);
  }
`;
const fragmentSource = `
  precision mediump float;
  uniform sampler2D feathers;
  uniform bool hasFeathers;
  varying vec2 featherUV;
  varying vec3 surfaceNormal;

  void main() {
    if (hasFeathers) {
      gl_FragColor = vec4(texture2D(feathers, featherUV).rgb, 1.0);
    } else {
      float light = 0.95 + 0.05 * max(dot(normalize(surfaceNormal), vec3(0.41, -0.41, 0.815)), 0.0);
      gl_FragColor = vec4(vec3(1.0, 0.012, 0.77) * light, 1.0);
    }
  }
`;

async function asset(path, format) {
  const response = await fetch(`assets/${path}`);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response[format]();
}

async function textureImage() {
  const image = new Image();
  image.src = 'assets/feathers.png';
  await image.decode();
  return image;
}

function setupRenderer(gl, vertices, model, feathers) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [name, size, offset] of [['position', 3, 0], ['normal', 3, 12], ['uv', 2, 24]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, 32, offset);
  }

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, feathers);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const angle = gl.getUniformLocation(program, 'angle');
  const hasFeathers = gl.getUniformLocation(program, 'hasFeathers');

  return radians => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angle, Math.cos(radians), Math.sin(radians));
    for (const [start, count, textured] of model.parts) {
      gl.uniform1i(hasFeathers, Number(textured));
      gl.drawArrays(gl.TRIANGLES, start, count);
    }
  };
}

export async function animatePigeon(pigeon, isStill) {
  const canvas = pigeon.querySelector('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return;
  const [mesh, model, feathers] = await Promise.all([
    asset('mesh.bin', 'arrayBuffer'), asset('model.json', 'json'), textureImage()
  ]);
  const draw = setupRenderer(gl, mesh, model, feathers);
  let frame = 0;
  let previous = 0;
  let rotation = 0;
  let inView = false;

  const resizeObserver = new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  });
  const motionObserver = new MutationObserver(updatePlayback);

  function tick(now) {
    if (previous) rotation += Math.min(now - previous, 80) * 2 * Math.PI / 14000;
    previous = now;
    draw(rotation % (2 * Math.PI));
    pigeon.classList.add('is-playing');
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!inView || isStill() || document.hidden) {
      pigeon.classList.remove('is-playing');
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    motionObserver.disconnect();
    document.removeEventListener('visibilitychange', updatePlayback);
    pigeon.classList.remove('is-playing');
  }, { once: true });
  resizeObserver.observe(canvas);
  visibilityObserver.observe(pigeon);
  motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', updatePlayback);
}
