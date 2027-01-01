"""Bake soft sky exposure on the game's olive sprays using GLES 3.
Run OLIVE_PROBE=1 SCENES=motion VISUAL_ONLY=1 node scripts/realism.mjs olive.
Pipe the resulting olive-probe.json to this script on an idle rendering
machine with NVIDIA hardware EGL and Pillow. Only generated positions and leaf
alpha are used. No game or filesystem access is required on the GPU host.
"""

import base64
import ctypes as c
import io
import json
import sys
from PIL import Image

P, Int, S, U = c.c_void_p, c.c_int, c.c_char_p, c.c_uint
egl = c.CDLL("libEGL.so.1")
egl.eglGetProcAddress.argtypes = [S]
egl.eglGetProcAddress.restype = P


def bind(name, result, *args):
    address = egl.eglGetProcAddress(name.encode())
    if not address:
        raise RuntimeError(name)
    return c.CFUNCTYPE(result, *args)(address)


def hardware():
    devices = (P * 16)()
    count = Int()
    if not bind("eglQueryDevicesEXT", Int, Int, P, P)(16, devices, c.byref(count)):
        raise RuntimeError("No EGL devices enumerated")
    query = bind("eglQueryDeviceStringEXT", S, P, Int)
    options = []
    for dev in devices[: count.value]:
        node = query(dev, 0x3377)
        if not node or b"EGL_MESA_device_software" in (query(dev, 0x3055) or b""):
            continue
        options.append((node, dev))
    for node, dev in sorted(options):
        display = bind("eglGetPlatformDisplayEXT", P, Int, P, P)(0x313F, dev, None)
        if not display or not bind("eglInitialize", Int, P, P, P)(display, None, None):
            continue
        attr = (Int * 5)(0x3033, 1, 0x3040, 0x40, 0x3038)
        config, number = P(), Int()
        choose = bind("eglChooseConfig", Int, P, P, P, Int, P)
        if choose(display, attr, c.byref(config), 1, c.byref(number)) and number.value:
            create = bind("eglCreateContext", P, P, P, P, P)
            ctx = create(display, config, None, (Int * 3)(0x3098, 3, 0x3038))
            if ctx and bind("eglMakeCurrent", Int, P, P, P, P)(
                display, None, None, ctx
            ):
                string = bind("glGetString", S, Int)
                renderer = string(0x1F01).decode()
                version = string(0x1F02).decode()
                software = any(
                    s in renderer.lower() for s in ("llvmpipe", "softpipe", "swrast")
                )
                if (
                    "NVIDIA" in renderer
                    and version.startswith("OpenGL ES 3.")
                    and not software
                ):
                    return display, ctx, renderer, version
                bind("eglMakeCurrent", Int, P, P, P, P)(display, None, None, None)
            if ctx:
                bind("eglDestroyContext", Int, P, P)(display, ctx)
        bind("eglTerminate", Int, P)(display)
    raise RuntimeError("No hardware GLES3 device available")


def status(obj, kind, flag):
    passed = Int()
    bind("glGet" + kind + "iv", None, U, U, P)(obj, flag, c.byref(passed))
    if not passed.value:
        message = c.create_string_buffer(900)
        bind("glGet" + kind + "InfoLog", None, U, Int, P, P)(
            obj, len(message), None, message
        )
        raise ValueError(kind + " " + message.value.decode(errors="replace"))


def link(pair, check=None):
    prog = bind("glCreateProgram", U)()
    if not prog:
        raise RuntimeError("Could not allocate program")
    try:
        for src, typ in zip(pair, (0x8B31, 0x8B30), strict=True):
            shader = bind("glCreateShader", U, U)(typ)
            try:
                data = S(src.encode())
                bind("glShaderSource", None, U, Int, P, P)(
                    shader, 1, c.byref(data), None
                )
                bind("glCompileShader", None, U)(shader)
                status(shader, "Shader", 0x8B81)
                bind("glAttachShader", None, U, U)(prog, shader)
            finally:
                bind("glDeleteShader", None, U)(shader)
        bind("glLinkProgram", None, U)(prog)
        status(prog, "Program", 0x8B82)
        if check:
            check(prog)
    finally:
        bind("glDeleteProgram", None, U)(prog)


VERTEX = """#version 300 es
void main() {
  gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);
}
"""
FRAGMENT = """#version 300 es
precision highp float;
uniform highp sampler2D leaves;
uniform vec3 panels[CARDS*3];
out vec4 result;
void main() {
  int k=int(gl_FragCoord.x);
  int card=k/4;
  vec2 uv=vec2(k%4==1 || k%4==2 ? .82:.18,k%4>=2 ? .82:.18);
  vec3 p=panels[card*3]+uv.x*panels[card*3+1]+uv.y*panels[card*3+2];
  // Uniform solid angle over the upper hemisphere, including near the horizon.
  float y=gl_FragCoord.y/4096.;
  float a=gl_FragCoord.y*2.39996323;
  float r=sqrt(1.-y*y);
  vec3 direction=vec3(r*cos(a),y,r*sin(a));
  float sky=1.;
  for(int i=0;i<CARDS;i++){
    if(i==card) continue;
    vec3 origin=panels[i*3], u=panels[i*3+1], v=panels[i*3+2];
    vec3 normal=cross(u,v);
    float den=dot(normal,direction);
    if(abs(den)<1e-6) continue;
    float t=dot(normal,origin-p)/den;
    if(t<.001) continue;
    vec3 hit=p+t*direction-origin;
    vec2 st=vec2(dot(hit,u)/dot(u,u),dot(hit,v)/dot(v,v));
    if(any(lessThan(st,vec2(0.))) || any(greaterThan(st,vec2(1.)))) continue;
    // Leaves transmit some skylight. Filter the silhouette with ray distance.
    sky*=1.-.74*textureLod(leaves,st,clamp(log2(1.+t*14.),0.,4.)).r;
  }
  result=vec4(sky,sky*max(direction.x,0.),sky*max(-direction.x,0.),1.);
}
"""
HEIGHT = 4096


def render(program, packet):
    positions = packet["positions"]
    cards = len(positions) // 18
    if len(positions) != cards * 18:
        raise ValueError("expected two-triangle sprays")
    WIDTH = cards * 4
    vectors = []
    for i in range(0, len(positions), 18):
        vectors.extend(positions[i : i + 3])
        for k in (3, 15):
            vectors.extend(positions[i + k + j] - positions[i + j] for j in range(3))
    pixels = base64.b64decode(packet["texture"].split(",")[1], validate=True)
    with Image.open(io.BytesIO(pixels)) as image:
        if image.size != (512, 512):
            raise ValueError("expected a 512 by 512 olive spray")
        alpha = (
            image.getchannel("A").transpose(Image.Transpose.FLIP_TOP_BOTTOM).tobytes()
        )

    tex, fbo = (U * 2)(), U()
    bind("glGenTextures", None, Int, P)(2, tex)
    bind("glGenFramebuffers", None, Int, P)(1, c.byref(fbo))
    use = bind("glBindTexture", None, U, U)
    upload = bind("glTexImage2D", None, U, Int, Int, Int, Int, Int, U, U, P)
    target, fb = 0x0DE1, 0x8D40
    use(target, tex[0])
    upload(target, 0, 0x8058, WIDTH, HEIGHT, 0, 0x1908, 0x1401, None)
    bind("glBindFramebuffer", None, U, U)(fb, fbo)
    bind("glFramebufferTexture2D", None, U, U, U, U, Int)(fb, 0x8CE0, target, tex[0], 0)
    if bind("glCheckFramebufferStatus", U, U)(fb) != 0x8CD5:
        raise RuntimeError("Framebuffer not ready")
    use(target, tex[1])
    upload(target, 0, 0x8229, 512, 512, 0, 0x1903, 0x1401, alpha)
    bind("glGenerateMipmap", None, U)(target)
    bind("glUseProgram", None, U)(program)
    loc = bind("glGetUniformLocation", Int, U, S)(program, b"panels[0]")
    bind("glUniform3fv", None, Int, Int, P)(
        loc, cards * 3, (c.c_float * (cards * 9))(*vectors)
    )
    bind("glViewport", None, Int, Int, Int, Int)(0, 0, WIDTH, HEIGHT)
    bind("glDrawArrays", None, U, Int, Int)(4, 0, 3)
    out = (c.c_ubyte * (4 * WIDTH * HEIGHT))()
    bind("glReadPixels", None, Int, Int, Int, Int, U, U, P)(
        0, 0, WIDTH, HEIGHT, 0x1908, 0x1401, out
    )
    if bind("glGetError", U)():
        raise RuntimeError("GL error during bake")
    data = bytes(out)

    def avg(i):
        return round(sum(data[i :: WIDTH * 4]) / HEIGHT)

    lights = [avg(i * 4) for i in range(WIDTH)]
    if max(lights) - min(lights) < 80:
        raise RuntimeError("Invalid occlusion range")
    print(
        json.dumps(
            dict(gpu=renderer, version=version, rays=WIDTH * HEIGHT, light=lights)
        )
    )


if __name__ == "__main__":
    source = json.loads(sys.stdin.read(1_000_000))
    display, context, renderer, version = hardware()
    fragment = FRAGMENT.replace("CARDS", str(len(source["positions"]) // 18))
    link((VERTEX, fragment), lambda program: render(program, source))
