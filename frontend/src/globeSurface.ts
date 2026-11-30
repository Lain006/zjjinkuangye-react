import reliefUrl from './assets/earth-relief.webp'

// GPU surface for the relief globe. Same NASA Blue Marble texture, same raking
// light and same orientation math as the Canvas 2D renderer, but shaded per
// fragment at full device resolution so the sphere stays sharp while it turns.
// Canvas 2D remains the fallback when WebGL is unavailable.

const textureWidth = 1024
const textureHeight = 512

const vertexShader = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const fragmentShader = `
precision highp float;
uniform vec2 uResolution;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uYaw;
uniform float uPitch;
uniform sampler2D uAlbedo;
uniform sampler2D uNormal;

const float TAU = 6.28318530718;
const float PI = 3.14159265359;

void main() {
  vec2 d = (gl_FragCoord.xy - uCenter) / uRadius;
  float r2 = dot(d, d);

  // The specimen rests on the stage: a soft contact shadow sits below it.
  vec2 s = d - vec2(0.1, -1.02);
  float shadow = length(vec2(s.x / 1.18, s.y / 0.2));
  vec3 color = vec3(0.016, 0.03, 0.032);
  float alpha = smoothstep(1.0, 0.0, shadow) * 0.5;

  if (r2 < 1.0) {
    float z = sqrt(1.0 - r2);
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    float cy = cos(uYaw);
    float sy = sin(uYaw);
    float depth = z * cp - d.y * sp;
    float lat = asin(clamp(d.y * cp + z * sp, -1.0, 1.0));
    float lon = atan(d.x, depth) - uYaw;
    vec2 uv = vec2(lon / TAU + 0.5, 0.5 - lat / PI);

    vec3 albedo = texture2D(uAlbedo, uv).rgb;
    vec3 nT = texture2D(uNormal, uv).xyz * 2.0 - 1.0;

    float cosLat = cos(lat);
    float sinLat = sin(lat);
    float cosLon = cos(lon);
    float sinLon = sin(lon);
    vec3 sphereN = vec3(cosLat * sinLon, sinLat, cosLat * cosLon);
    vec3 east = vec3(cosLon, 0.0, -sinLon);
    vec3 north = vec3(-sinLat * sinLon, cosLat, -sinLat * cosLon);
    vec3 worldN = normalize(nT.x * east + nT.y * north + nT.z * sphereN);

    float wx = worldN.x * cy + worldN.z * sy;
    float wd = worldN.z * cy - worldN.x * sy;
    vec3 viewN = vec3(wx, worldN.y * cp - wd * sp, worldN.y * sp + wd * cp);

    vec3 light = normalize(vec3(-0.42, 0.5, 0.76));
    float diffuse = max(dot(viewN, light), 0.0);
    float shade = 0.36 + 0.86 * diffuse;
    vec3 lit = albedo * shade;

    // Ocean glint: only flat, blue water catches the lamp.
    float ocean = smoothstep(0.02, 0.11, albedo.b - max(albedo.r, albedo.g));
    vec3 reflected = reflect(-light, viewN);
    lit += vec3(1.0, 0.95, 0.82) * pow(max(reflected.z, 0.0), 42.0) * ocean * 0.5;

    lit *= mix(vec3(0.9, 0.96, 1.03), vec3(1.05, 1.0, 0.93), smoothstep(0.12, 0.78, diffuse));
    lit += vec3(0.86, 0.92, 0.8) * pow(1.0 - z, 3.4) * 0.1;

    color = lit;
    alpha = 1.0;
  }
  gl_FragColor = vec4(color, alpha);
}
`

export type GlobeSurface = {
  // Returns false when the GPU context is gone; the caller then falls back to Canvas 2D.
  render: (yaw: number, pitch: number, width: number, height: number, radius: number, cx: number, cy: number, dpr: number) => boolean
  dispose: () => void
}

type Loaded = {
  albedo: HTMLCanvasElement
  normal: HTMLCanvasElement
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function buildProgram(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
  if (!vertex || !fragment) return null
  const program = gl.createProgram()
  if (!program) return null
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  return program
}

let loaded: Promise<Loaded | null> | undefined

function loadTextures(): Promise<Loaded | null> {
  if (loaded) return loaded
  loaded = new Promise<Loaded | null>(resolve => {
    const image = new Image()
    image.onload = () => {
      const albedo = document.createElement('canvas')
      albedo.width = textureWidth
      albedo.height = textureHeight
      const albedoContext = albedo.getContext('2d')
      if (!albedoContext) return resolve(null)
      albedoContext.drawImage(image, 0, 0, textureWidth, textureHeight)
      const pixels = albedoContext.getImageData(0, 0, textureWidth, textureHeight)
      const data = pixels.data

      // Height from luminance, with flat water so only terrain casts relief.
      const height = new Float32Array(textureWidth * textureHeight)
      for (let index = 0; index < height.length; index++) {
        const offset = index * 4
        const r = data[offset] / 255
        const g = data[offset + 1] / 255
        const b = data[offset + 2] / 255
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b
        const ocean = smoothstep(0.02, 0.14, b - Math.max(r, g))
        height[index] = luminance * (1 - 0.7 * ocean)
      }

      const normal = albedoContext.createImageData(textureWidth, textureHeight)
      const strength = 3.1
      for (let row = 0; row < textureHeight; row++) {
        const latitude = (0.5 - (row + 0.5) / textureHeight) * Math.PI
        const cosLat = Math.max(0.16, Math.cos(latitude))
        const above = Math.max(0, row - 1) * textureWidth
        const below = Math.min(textureHeight - 1, row + 1) * textureWidth
        for (let column = 0; column < textureWidth; column++) {
          const left = (column + textureWidth - 1) % textureWidth
          const right = (column + 1) % textureWidth
          const dx = (height[row * textureWidth + right] - height[row * textureWidth + left]) * 0.5
          const dy = (height[below + column] - height[above + column]) * 0.5
          const nx = -(dx * strength) / cosLat
          const ny = -dy * strength
          const length = Math.hypot(nx, ny, 1)
          const offset = (row * textureWidth + column) * 4
          normal.data[offset] = Math.round((nx / length * 0.5 + 0.5) * 255)
          normal.data[offset + 1] = Math.round((ny / length * 0.5 + 0.5) * 255)
          normal.data[offset + 2] = Math.round((1 / length * 0.5 + 0.5) * 255)
          normal.data[offset + 3] = 255
        }
      }
      const normalCanvas = document.createElement('canvas')
      normalCanvas.width = textureWidth
      normalCanvas.height = textureHeight
      normalCanvas.getContext('2d')?.putImageData(normal, 0, 0)
      resolve({ albedo, normal: normalCanvas })
    }
    image.onerror = () => resolve(null)
    image.src = reliefUrl
  })
  return loaded
}

export async function createGlobeSurface(canvas: HTMLCanvasElement, onLost?: () => void): Promise<GlobeSurface | null> {
  const attributes: WebGLContextAttributes = { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'default' }
  const gl = (canvas.getContext('webgl2', attributes) ?? canvas.getContext('webgl', attributes)) as WebGLRenderingContext | null
  if (!gl) return null
  const context: WebGLRenderingContext = gl
  const program = buildProgram(gl)
  const textures = await loadTextures()
  if (!program || !textures) return null

  const buffer = context.createBuffer()
  context.bindBuffer(context.ARRAY_BUFFER, buffer)
  context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), context.STATIC_DRAW)
  const position = context.getAttribLocation(program, 'aPos')
  context.enableVertexAttribArray(position)
  context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0)

  const uniforms = {
    resolution: context.getUniformLocation(program, 'uResolution'),
    center: context.getUniformLocation(program, 'uCenter'),
    radius: context.getUniformLocation(program, 'uRadius'),
    yaw: context.getUniformLocation(program, 'uYaw'),
    pitch: context.getUniformLocation(program, 'uPitch'),
    albedo: context.getUniformLocation(program, 'uAlbedo'),
    normal: context.getUniformLocation(program, 'uNormal'),
  }

  function upload(target: number, source: HTMLCanvasElement) {
    const texture = context.createTexture()
    context.bindTexture(target, texture)
    context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, false)
    context.texImage2D(target, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, source)
    context.texParameteri(target, context.TEXTURE_WRAP_S, context.REPEAT)
    context.texParameteri(target, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE)
    context.texParameteri(target, context.TEXTURE_MIN_FILTER, context.LINEAR_MIPMAP_LINEAR)
    context.texParameteri(target, context.TEXTURE_MAG_FILTER, context.LINEAR)
    context.generateMipmap(target)
    return texture
  }
  const albedo = upload(context.TEXTURE_2D, textures.albedo)
  const normalMap = upload(context.TEXTURE_2D, textures.normal)
  const anisotropy = context.getExtension('EXT_texture_filter_anisotropic') ?? context.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
  if (anisotropy) {
    const limit = context.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number
    for (const texture of [albedo, normalMap]) {
      context.bindTexture(context.TEXTURE_2D, texture)
      context.texParameterf(context.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, limit))
    }
  }

  context.useProgram(program)
  context.uniform1i(uniforms.albedo, 0)
  context.uniform1i(uniforms.normal, 1)
  context.enable(context.BLEND)
  context.blendFunc(context.SRC_ALPHA, context.ONE_MINUS_SRC_ALPHA)
  context.disable(context.DEPTH_TEST)

  // A lost GPU context is unrecoverable for this canvas; report it so the caller
  // can switch to the Canvas 2D relief path instead of showing a blank sphere.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    onLost?.()
  })

  let width = 0
  let height = 0

  function resize(cssWidth: number, cssHeight: number, dpr: number) {
    const nextWidth = Math.max(1, Math.round(cssWidth * dpr))
    const nextHeight = Math.max(1, Math.round(cssHeight * dpr))
    if (width === nextWidth && height === nextHeight) return
    width = canvas.width = nextWidth
    height = canvas.height = nextHeight
  }

  return {
    render(yaw, pitch, cssWidth, cssHeight, radius, cx, cy, dpr) {
      if (context.isContextLost()) {
        onLost?.()
        return false
      }
      resize(cssWidth, cssHeight, dpr)
      if (!width || !height) return false
      context.viewport(0, 0, width, height)
      context.clearColor(0, 0, 0, 0)
      context.clear(context.COLOR_BUFFER_BIT)
      context.useProgram(program)
      context.uniform2f(uniforms.resolution, width, height)
      context.uniform2f(uniforms.center, cx * dpr, (cssHeight - cy) * dpr)
      context.uniform1f(uniforms.radius, radius * dpr)
      context.uniform1f(uniforms.yaw, yaw)
      context.uniform1f(uniforms.pitch, pitch)
      context.activeTexture(context.TEXTURE0)
      context.bindTexture(context.TEXTURE_2D, albedo)
      context.activeTexture(context.TEXTURE1)
      context.bindTexture(context.TEXTURE_2D, normalMap)
      context.drawArrays(context.TRIANGLE_STRIP, 0, 4)
      return true
    },
    dispose() {
      // Keep the context alive: React StrictMode remounts the effect and the same
      // canvas must be able to create a fresh surface. Resources are GC'd with it.
      context.deleteProgram(program)
      context.deleteBuffer(buffer)
      context.deleteTexture(albedo)
      context.deleteTexture(normalMap)
    },
  }
}