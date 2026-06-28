"use client";

import { cn } from "@/lib/utils";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import React, { useActionState, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { login, signup, type AuthState } from "@/app/(auth)/_actions/auth";
import { DEFAULT_LEVEL, LEVELS, type Level } from "@/lib/data/topics";

/* -------------------------------------------------------------------------- */
/*  Animated dot-matrix background (GLSL3 shader on a full-screen plane)       */
/* -------------------------------------------------------------------------- */

type Uniforms = Record<
  string,
  { value: number[] | number[][] | number; type: string }
>;

interface ShaderProps {
  source: string;
  uniforms: Uniforms;
  maxFps?: number;
}

const ShaderMaterial: React.FC<ShaderProps> = ({
  source,
  uniforms,
  maxFps = 60,
}) => {
  const { size } = useThree();
  const ref = useRef<THREE.Mesh>(null);
  const lastFrameTimeRef = useRef(0);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const timestamp = clock.getElapsedTime();
    if (timestamp - lastFrameTimeRef.current < 1 / maxFps) return;
    lastFrameTimeRef.current = timestamp;
    const material = ref.current.material as THREE.ShaderMaterial;
    material.uniforms.u_time.value = timestamp;
  });

  const getUniforms = () => {
    const prepared: Record<string, { value: unknown; type?: string }> = {};
    for (const name in uniforms) {
      const uniform = uniforms[name];
      switch (uniform.type) {
        case "uniform1f":
          prepared[name] = { value: uniform.value, type: "1f" };
          break;
        case "uniform3f":
          prepared[name] = {
            value: new THREE.Vector3().fromArray(uniform.value as number[]),
            type: "3f",
          };
          break;
        case "uniform1fv":
          prepared[name] = { value: uniform.value, type: "1fv" };
          break;
        case "uniform3fv":
          prepared[name] = {
            value: (uniform.value as number[][]).map((v) =>
              new THREE.Vector3().fromArray(v),
            ),
            type: "3fv",
          };
          break;
        default:
          prepared[name] = { value: uniform.value };
      }
    }
    return prepared;
  };

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
      precision mediump float;
      uniform vec2 u_resolution;
      out vec2 fragCoord;
      void main(){
        gl_Position = vec4(position.xy, 0.0, 1.0);
        fragCoord = (position.xy + vec2(1.0)) * 0.5 * u_resolution;
        fragCoord.y = u_resolution.y - fragCoord.y;
      }
      `,
      fragmentShader: source,
      uniforms: {
        ...getUniforms(),
        u_time: { value: 0 },
        u_resolution: {
          value: new THREE.Vector2(size.width * 2, size.height * 2),
        },
      },
      glslVersion: THREE.GLSL3,
      blending: THREE.NormalBlending,
      transparent: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, source]);

  return (
    <mesh ref={ref as React.RefObject<THREE.Mesh>}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

const Shader: React.FC<ShaderProps> = (props) => (
  <Canvas className="absolute inset-0 h-full w-full">
    <ShaderMaterial {...props} />
  </Canvas>
);

interface DotMatrixProps {
  colors?: number[][];
  opacities?: number[];
  totalSize?: number;
  dotSize?: number;
  shader?: string;
  center?: ("x" | "y")[];
}

const DotMatrix: React.FC<DotMatrixProps> = ({
  colors = [[0, 0, 0]],
  opacities = [0.04, 0.04, 0.04, 0.04, 0.04, 0.08, 0.08, 0.08, 0.08, 0.14],
  totalSize = 20,
  dotSize = 2,
  shader = "",
  center = ["x", "y"],
}) => {
  const uniforms = useMemo(() => {
    let colorsArray = [
      colors[0],
      colors[0],
      colors[0],
      colors[0],
      colors[0],
      colors[0],
    ];
    if (colors.length === 2) {
      colorsArray = [
        colors[0],
        colors[0],
        colors[0],
        colors[1],
        colors[1],
        colors[1],
      ];
    } else if (colors.length === 3) {
      colorsArray = [
        colors[0],
        colors[0],
        colors[1],
        colors[1],
        colors[2],
        colors[2],
      ];
    }
    return {
      u_colors: {
        value: colorsArray.map((c) => [c[0] / 255, c[1] / 255, c[2] / 255]),
        type: "uniform3fv",
      },
      u_opacities: { value: opacities, type: "uniform1fv" },
      u_total_size: { value: totalSize, type: "uniform1f" },
      u_dot_size: { value: dotSize, type: "uniform1f" },
    };
  }, [colors, opacities, totalSize, dotSize]);

  return (
    <Shader
      source={`
        precision mediump float;
        in vec2 fragCoord;

        uniform float u_time;
        uniform float u_opacities[10];
        uniform vec3 u_colors[6];
        uniform float u_total_size;
        uniform float u_dot_size;
        uniform vec2 u_resolution;
        out vec4 fragColor;

        float PHI = 1.61803398874989484820459;
        float random(vec2 xy) {
          return fract(tan(distance(xy * PHI, xy) * 0.5) * xy.x);
        }

        void main() {
          vec2 st = fragCoord.xy;
          ${
            center.includes("x")
              ? "st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));"
              : ""
          }
          ${
            center.includes("y")
              ? "st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));"
              : ""
          }
          float opacity = step(0.0, st.x);
          opacity *= step(0.0, st.y);

          vec2 cell = vec2(int(st.x / u_total_size), int(st.y / u_total_size));
          float cellSeed = random(cell);
          float brightness = 0.0;

          float MACRO = 18.0;
          vec2 macroIdx = floor(cell / MACRO);

          for (int mx = -1; mx <= 1; mx++) {
            for (int my = -1; my <= 1; my++) {
              vec2 mc = macroIdx + vec2(float(mx), float(my));

              float h1 = fract(sin(dot(mc, vec2(127.1, 311.7))) * 43758.5453);
              float h2 = fract(sin(dot(mc, vec2(269.5, 183.3))) * 43758.5453);

              float cycleDur = 6.0 + h1 * 5.0;
              float phase    = h2 * 73.9;
              float t        = mod(u_time + phase, cycleDur) / cycleDur;

              float cn = floor((u_time + phase) / cycleDur);
              float h3 = fract(sin(dot(vec2(cn, h1), vec2(311.7, 127.1))) * 43758.5453);
              float h4 = fract(sin(dot(vec2(cn, h2), vec2(183.3, 269.5))) * 43758.5453);
              vec2 epicenter = (mc + vec2(h3, h4)) * MACRO;

              float d       = length(cell - epicenter);
              float alive   = 1.0 - step(0.65, t);
              float activeT = clamp(t / 0.65, 0.0, 1.0);
              float maxR    = 10.0 + h1 * 14.0;
              float radius  = activeT * maxR;

              // Saturated core pop — tight gaussian, fades as ring leaves
              float core = exp(-d * d * 3.0) * max(0.0, 1.0 - activeT * 2.0) * 4.0;

              // Sharp expanding front
              float rDist = d - radius;
              float front = exp(-rDist * rDist * 2.5) * 2.0;

              // Concentric ripple rings trailing behind the front
              float innerDist = max(0.0, radius - d);
              float ripple = exp(-innerDist * 0.28) * (0.5 + 0.5 * cos(innerDist * 2.3)) * 0.8;

              brightness += (core + (front + ripple) * (1.0 - activeT * 0.88)) * alive;
            }
          }

          opacity *= clamp(brightness * 0.26, 0.003, 0.55);
          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

          vec3 color = u_colors[int(cellSeed * 6.0)];

          fragColor = vec4(color, opacity);
          ${shader}
        }`}
      uniforms={uniforms}
    />
  );
};

interface CanvasRevealEffectProps {
  colors?: number[][];
  dotSize?: number;
  opacities?: number[];
}

export const CanvasRevealEffect: React.FC<CanvasRevealEffectProps> = ({
  colors = [
    [91, 79, 181],
    [124, 109, 209],
  ],
  dotSize = 4,
  opacities = [0.04, 0.05, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.2, 0.25],
}) => {
  return (
    <div className="h-full w-full">
      <DotMatrix
        colors={colors}
        dotSize={dotSize}
        totalSize={dotSize * 2}
        opacities={opacities}
      />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Icons (inline so we don't pull in an icon dependency)                       */
/* -------------------------------------------------------------------------- */

const ArrowRight = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
    <path
      d="M5 12h14M13 6l6 6-6 6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Spinner = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={cn("animate-spin", className)} aria-hidden>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Top navbar (rounded pill) with a Login/Signup toggle                        */
/* -------------------------------------------------------------------------- */

function MiniNavbar({ mode }: { mode: "login" | "signup" }) {
  const [open, setOpen] = useState(false);
  const links = [
    { label: "About us", href: "/about" },
    { label: "Company", href: "/company" },
    { label: "Contact", href: "/contact" },
  ];

  const pill = (active: boolean) =>
    cn(
      "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
      active
        ? "bg-violet text-white"
        : "text-text2 hover:bg-violet-dim hover:text-text",
    );

  return (
    <header className="absolute left-1/2 top-4 z-20 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2">
      <nav className="relative flex items-center justify-between rounded-full border-[.5px] border-border bg-white/40 px-3 py-2 backdrop-blur-md before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent">
        <Link
          href="/"
          className="pl-2 font-serif text-[17px] tracking-[-.01em] text-text"
        >
          LangSpace
        </Link>

        <div className="hidden items-center gap-5 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-[13px] text-text3 transition-colors hover:text-text"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-1 md:flex">
          <Link href="/login" className={pill(mode === "login")}>
            Login
          </Link>
          <Link href="/signup" className={pill(mode === "signup")}>
            Signup
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="grid h-8 w-8 place-items-center rounded-full text-text2 hover:bg-violet-dim md:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
            <path
              d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-2 flex flex-col gap-1 rounded-2xl border-[.5px] border-border bg-bg2/90 p-3 backdrop-blur-md md:hidden"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-[14px] text-text2 hover:bg-violet-dim hover:text-text"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-1 flex gap-2">
              <Link href="/login" className={cn(pill(mode === "login"), "flex-1 text-center")}>
                Login
              </Link>
              <Link href="/signup" className={cn(pill(mode === "signup"), "flex-1 text-center")}>
                Signup
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sign-in / sign-up flow, wired to the real Firebase auth server actions      */
/* -------------------------------------------------------------------------- */

const stepVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

const inputClass =
  "w-full rounded-full border-[.5px] border-border bg-bg2 px-5 py-3 text-[14px] text-text outline-none transition-colors placeholder:text-text3 focus:border-violet";

export default function SignInPage({
  mode,
  passwordResetComplete = false,
}: {
  mode: "login" | "signup";
  passwordResetComplete?: boolean;
}) {
  const isLogin = mode === "login";
  const action = isLogin ? login : signup;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    null,
  );

  const [step, setStep] = useState<"identity" | "secret">("identity");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStep("secret");
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-bg px-6">
      {/* Animated dot-matrix background */}
      <div className="absolute inset-0 z-0">
        <CanvasRevealEffect />
        {/* Soft lavender glow so the centered text stays readable */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(244,242,251,0.92)_0%,rgba(244,242,251,0.45)_42%,rgba(244,242,251,0)_75%)]" />
      </div>

      <MiniNavbar mode={mode} />

      {/* Centered hero + flow */}
      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="font-serif text-[44px] leading-[1.05] tracking-[-.02em] text-text sm:text-[56px]"
        >
          {isLogin ? "Welcome back" : "Welcome to LangSpace"}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: "easeOut" }}
          className="mt-3 text-[18px] text-text2"
        >
          {isLogin
            ? "Sign in to continue learning"
            : "Create your account to start"}
        </motion.p>

        <div className="mt-9 w-full">
          <AnimatePresence mode="wait">
            {step === "identity" ? (
              <motion.form
                key="identity"
                variants={stepVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                onSubmit={next}
                className="flex flex-col gap-3"
              >
                {!isLogin && (
                  <input
                    type="text"
                    placeholder="Your name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                  />
                )}
                <div className="relative">
                  <input
                    type="email"
                    placeholder="you@email.com"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={cn(inputClass, "pr-14")}
                  />
                  <button
                    type="submit"
                    aria-label="Continue"
                    className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-violet text-white transition-transform hover:scale-105 active:scale-95"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {isLogin && (
                  <Link
                    href="/forgot-password"
                    className="text-left text-[12px] text-text3 transition-colors hover:text-violet"
                  >
                    Forgot password?
                  </Link>
                )}
              </motion.form>
            ) : (
              <motion.form
                key="secret"
                variants={stepVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                action={formAction}
                className="flex flex-col gap-3"
              >
                {/* Carry the step-1 values through with the form submit */}
                <input type="hidden" name="email" value={email} />
                {!isLogin && (
                  <>
                    <input type="hidden" name="name" value={name} />
                    <input type="hidden" name="level" value={level} />
                  </>
                )}
                <div className="text-[13px] text-text3">
                  {email}{" "}
                  <button
                    type="button"
                    onClick={() => setStep("identity")}
                    className="text-violet underline-offset-2 hover:underline"
                  >
                    change
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    name="password"
                    placeholder={isLogin ? "Password" : "Create a password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={cn(inputClass, "pr-14")}
                  />
                  <button
                    type="submit"
                    disabled={pending}
                    aria-label={isLogin ? "Sign in" : "Create account"}
                    className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-violet text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
                  >
                    {pending ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {!isLogin && (
                  <div className="mt-1 text-left">
                    <div className="mb-2 text-[11px] uppercase tracking-[.1em] text-text3">
                      Your level
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {LEVELS.map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLevel(l)}
                          aria-pressed={level === l}
                          className={cn(
                            "rounded-full border-[.5px] px-1 py-[7px] text-[12px] transition-colors",
                            level === l
                              ? "border-violet-border bg-violet text-white"
                              : "border-border2 bg-bg2 text-text3 hover:text-text2",
                          )}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isLogin && (
                  <Link
                    href="/forgot-password"
                    className="text-[12px] text-text3 transition-colors hover:text-violet"
                  >
                    Forgot password?
                  </Link>
                )}
              </motion.form>
            )}
          </AnimatePresence>

          {passwordResetComplete && (
            <div className="mt-3 rounded-full border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-[12px] text-violet">
              Password updated. Sign in with your new password.
            </div>
          )}
          {state?.error && (
            <div className="mt-3 rounded-full border-[.5px] border-rose-line bg-rose-dim px-4 py-2 text-[12px] text-rose">
              {state.error}
            </div>
          )}
          {state?.message && (
            <div className="mt-3 rounded-full border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-[12px] text-violet">
              {state.message}
            </div>
          )}

          <div className="mt-6 text-[13px] text-text3">
            {isLogin ? (
              <>
                New here?{" "}
                <Link href="/signup" className="text-violet hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link href="/login" className="text-violet hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
