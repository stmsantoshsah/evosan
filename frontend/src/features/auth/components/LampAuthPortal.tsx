'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  useForgotPasswordMutation,
  useLoginMutation,
  useSignupMutation,
} from '../slices/authApiSlice';
import { setCredentials } from '../slices/authSlice';
import './lamp-auth.css';

const HUES = [
  { hue: 45, label: 'Warm Amber' },
  { hue: 182, label: 'Cyber Cyan' },
  { hue: 345, label: 'Crimson Rose' },
  { hue: 150, label: 'Emerald Mint' },
  { hue: 220, label: 'Cobalt Blue' },
] as const;

const BASE_LINE_X2 = 176;
const BASE_LINE_Y2 = 270;
const BASE_BEAD_CY = 276;
const BASE_SHADE_TILT = -7;

const OPERATOR_NAME = 'Santosh';

const MOTIVATIONAL_LINES = [
  {
    pillar: 'Architecture',
    quote: 'Discipline is the quiet architecture of every breakthrough.',
  },
  {
    pillar: 'Compounding',
    quote: 'Small consistent blocks compound into extraordinary mastery.',
  },
  {
    pillar: 'Deep Focus',
    quote: 'Protect your focus today — your future self is built in quiet hours.',
  },
  {
    pillar: 'Execution',
    quote: 'Execution turns ambition into undeniable reality.',
  },
  {
    pillar: 'Resilience',
    quote: 'Show up with precision, even on the days no one is watching.',
  },
] as const;

const getTimeGreeting = (hour: number) => {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

type AuthMode = 'login' | 'register';

interface ParticleSpec {
  id: number;
  size: string;
  left: string;
  top: string;
  dur: string;
  delay: string;
  dx: string;
  dy: string;
}

interface LampAuthPortalProps {
  initialMode?: AuthMode;
  initialLampOn?: boolean;
}

const extractErrorMessage = (err: any, fallback: string): string => {
  if (err?.status === 'FETCH_ERROR') {
    return 'Unable to reach authentication server. Please ensure the backend is running.';
  }
  const detail = err?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || JSON.stringify(d)).join(', ');
  }
  return err?.error || err?.message || fallback;
};

const getPasswordStrength = (value: string) => {
  if (!value) return { width: '0%', color: 'transparent' };
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;

  const widths = ['0%', '28%', '54%', '78%', '100%'];
  const colors = ['transparent', '#f43f5e', '#f59e0b', '#10b981', 'var(--lamp-accent)'];
  const idx = Math.max(1, score);
  return { width: widths[idx], color: colors[idx] };
};

export default function LampAuthPortal({
  initialMode = 'login',
  initialLampOn = false,
}: LampAuthPortalProps) {
  const dispatch = useDispatch();
  const router = useRouter();

  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [signup, { isLoading: isSigningUp }] = useSignupMutation();
  const [forgotPassword, { isLoading: isResetting }] = useForgotPasswordMutation();

  // Lamp state (-1 = off, 0..4 = on with HUES[step])
  const [step, setStep] = useState<number>(initialLampOn ? 0 : -1);
  const [isDragging, setIsDragging] = useState(false);
  const [particles, setParticles] = useState<ParticleSpec[]>([]);

  // Form state
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberOrTerms, setRememberOrTerms] = useState(initialMode === 'login');

  // Validation & feedback
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Refs for 2D cord spring physics, shade recoil, cursor sheen, & sliding tabs
  const rootRef = useRef<HTMLDivElement>(null);
  const cordLineRef = useRef<SVGLineElement>(null);
  const cordBeadRef = useRef<SVGCircleElement>(null);
  const cordBeadInnerRef = useRef<SVGCircleElement>(null);
  const cordBeaconRef = useRef<SVGCircleElement>(null);
  const shadeGroupRef = useRef<SVGGElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const tabLoginRef = useRef<HTMLButtonElement>(null);
  const tabRegisterRef = useRef<HTMLButtonElement>(null);
  const tabIndicatorRef = useRef<HTMLSpanElement>(null);

  const currentPullRef = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef<number | null>(null);
  const mouseRafRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const maxDragRef = useRef(0);
  const ignoreNextClickRef = useRef(false);

  const isOn = step >= 0 && step < HUES.length;
  const currentHue = isOn ? HUES[step].hue : HUES[0].hue;
  const isRegister = mode === 'register';
  const isSubmitting = isLoggingIn || isSigningUp;
  const strength = getPasswordStrength(password);

  const [now] = useState(() => new Date());
  const [quoteIdx, setQuoteIdx] = useState(() => now.getDate() % MOTIVATIONAL_LINES.length);
  const timeGreeting = getTimeGreeting(now.getHours());
  const activeMotivation = MOTIVATIONAL_LINES[quoteIdx];

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_LINES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Generate ambient particles on mount (client-only for SSR hydration safety)
  useEffect(() => {
    const generated: ParticleSpec[] = Array.from({ length: 28 }, (_, i) => ({
      id: i,
      size: `${(1.4 + Math.random() * 2.5).toFixed(1)}px`,
      left: `${(4 + Math.random() * 92).toFixed(2)}%`,
      top: `${(6 + Math.random() * 86).toFixed(2)}%`,
      dur: `${(7 + Math.random() * 9).toFixed(1)}s`,
      delay: `${(-Math.random() * 8).toFixed(1)}s`,
      dx: `${(-20 + Math.random() * 40).toFixed(0)}px`,
      dy: `${(-28 + Math.random() * 14).toFixed(0)}px`,
    }));
    setParticles(generated);
  }, []);

  const positionTabIndicator = useCallback(() => {
    const activeBtn = mode === 'login' ? tabLoginRef.current : tabRegisterRef.current;
    const indicator = tabIndicatorRef.current;
    if (!activeBtn || !indicator) return;
    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  }, [mode]);

  useEffect(() => {
    const raf = requestAnimationFrame(positionTabIndicator);
    window.addEventListener('resize', positionTabIndicator);
    if (document.fonts?.ready) {
      document.fonts.ready.then(positionTabIndicator).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', positionTabIndicator);
    };
  }, [positionTabIndicator, isOn]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (mouseRafRef.current) cancelAnimationFrame(mouseRafRef.current);
    };
  }, []);

  const renderCordOffset = useCallback((dx: number, dy: number) => {
    currentPullRef.current = { x: dx, y: dy };
    const clampedX = Math.max(-20, Math.min(20, dx));
    const clampedY = Math.max(-10, Math.min(76, dy));
    const xPos = (BASE_LINE_X2 + clampedX).toFixed(2);
    const lineY = (BASE_LINE_Y2 + clampedY).toFixed(2);
    const beadY = (BASE_BEAD_CY + clampedY).toFixed(2);

    cordLineRef.current?.setAttribute('x2', xPos);
    cordLineRef.current?.setAttribute('y2', lineY);
    cordBeadRef.current?.setAttribute('cx', xPos);
    cordBeadRef.current?.setAttribute('cy', beadY);
    cordBeadInnerRef.current?.setAttribute('cx', xPos);
    cordBeadInnerRef.current?.setAttribute('cy', beadY);
    cordBeaconRef.current?.setAttribute('cx', xPos);
    cordBeaconRef.current?.setAttribute('cy', beadY);

    // Subtle mechanical lamp shade recoil on vertical pull
    const tilt = BASE_SHADE_TILT - Math.max(0, clampedY) * 0.055;
    shadeGroupRef.current?.setAttribute('transform', `rotate(${tilt.toFixed(2)} 148 96)`);
  }, []);

  const animateCordTo = useCallback(
    (targetX: number, targetY: number, duration = 260, onComplete?: () => void) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      const startX = currentPullRef.current.x;
      const startY = currentPullRef.current.y;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);

        if (targetX === 0 && targetY === 0) {
          // Damped harmonic bounce + pendulum sway back to rest
          const dampingY = 1 - Math.exp(-6 * t) * Math.cos(t * Math.PI * 2.5);
          const dampingX = Math.exp(-5.5 * t) * Math.cos(t * Math.PI * 3);
          const curY = startY * (1 - dampingY);
          const curX = startX * dampingX;
          renderCordOffset(curX, curY);
        } else {
          const eased = 1 - Math.pow(1 - t, 3);
          renderCordOffset(
            startX + (targetX - startX) * eased,
            startY + (targetY - startY) * eased
          );
        }

        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(tick);
        } else {
          renderCordOffset(targetX, targetY);
          animFrameRef.current = null;
          onComplete?.();
        }
      };

      animFrameRef.current = requestAnimationFrame(tick);
    },
    [renderCordOffset]
  );

  const pullCord = useCallback(
    (distance = 52) => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        renderCordOffset(0, 0);
        return;
      }
      animateCordTo(2.5, distance, 125, () => {
        animateCordTo(0, 0, 440);
      });
    },
    [animateCordTo, renderCordOffset]
  );

  const toggleLampCycle = useCallback(
    (animatePull = true) => {
      setStep((prev) => {
        const next = prev + 1;
        const nextOn = next < HUES.length;
        if (nextOn && next === 0) {
          setTimeout(() => {
            emailInputRef.current?.focus({ preventScroll: true });
          }, 320);
        }
        return nextOn ? next : -1;
      });

      if (animatePull) {
        pullCord(54);
      } else {
        animateCordTo(0, 0, 420);
      }
    },
    [animateCordTo, pullCord]
  );

  const handleRootMouseMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const xPct = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const yPct = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);

    if (mouseRafRef.current) cancelAnimationFrame(mouseRafRef.current);
    mouseRafRef.current = requestAnimationFrame(() => {
      rootRef.current?.style.setProperty('--mouse-x', `${xPct}%`);
      rootRef.current?.style.setProperty('--mouse-y', `${yPct}%`);
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerActiveRef.current = true;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    maxDragRef.current = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerActiveRef.current) return;
    const deltaX = Math.max(-18, Math.min(18, (e.clientX - startPosRef.current.x) * 0.45));
    const deltaY = Math.max(0, Math.min(72, e.clientY - startPosRef.current.y));
    maxDragRef.current = Math.max(maxDragRef.current, deltaY);
    renderCordOffset(deltaX, deltaY);
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    ignoreNextClickRef.current = true;
    setTimeout(() => {
      ignoreNextClickRef.current = false;
    }, 60);

    if (maxDragRef.current >= 18) {
      toggleLampCycle(false);
    } else if (maxDragRef.current < 6) {
      toggleLampCycle(true);
    } else {
      animateCordTo(0, 0, 340);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    animateCordTo(0, 0, 340);
  };

  const handleCordClick = () => {
    if (ignoreNextClickRef.current) return;
    toggleLampCycle(true);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setBanner(null);
    setRememberOrTerms(nextMode === 'login');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setBanner(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();
    const errors: typeof fieldErrors = {};

    if (isRegister && trimmedName.length < 2) {
      errors.fullName = 'Please enter your full name.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (isRegister) {
      if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      } else if (password.length > 72) {
        errors.password = 'Password must be 72 characters or fewer.';
      }
      if (!confirmPassword || confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
      } else if (!rememberOrTerms) {
        toast.error('Please agree to Terms & Privacy to continue.');
        return;
      }
    } else if (!password) {
      errors.password = 'Please enter your password.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (isRegister) {
      try {
        await signup({
          email: trimmedEmail,
          password,
          full_name: trimmedName,
        }).unwrap();
        toast.success(`Welcome aboard, ${trimmedName}! Please log in.`);
        setPassword('');
        setConfirmPassword('');
        switchMode('login');
        setBanner({
          type: 'success',
          text: 'Account created! Sign in with your new credentials.',
        });
      } catch (err: any) {
        const msg = extractErrorMessage(err, 'Failed to create account.');
        setBanner({ type: 'error', text: msg });
      }
      return;
    }

    try {
      const userData = await login({ email: trimmedEmail, password }).unwrap();
      dispatch(setCredentials(userData));
      toast.success(`Signed in as ${trimmedEmail}`);
      router.replace('/');
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Incorrect email or password.');
      setBanner({ type: 'error', text: msg });
    }
  };

  const handleForgotPassword = async () => {
    setBanner(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Enter your email first to receive a reset link.',
      }));
      emailInputRef.current?.focus();
      return;
    }

    try {
      await forgotPassword(trimmedEmail).unwrap();
      const msg = `If ${trimmedEmail} is registered, a reset link has been sent.`;
      toast.success(msg);
      setBanner({ type: 'success', text: msg });
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Failed to trigger password reset.');
      setBanner({ type: 'error', text: msg });
    }
  };

  const handleSocialClick = (provider: string) => {
    toast(`${provider} sign-in is not configured yet. Please use email & password.`, {
      icon: '🔐',
    });
  };

  return (
    <div
      ref={rootRef}
      className={`lamp-auth-root ${isOn ? 'is-on' : ''}`}
      style={{ '--lamp-hue': String(currentHue) } as React.CSSProperties}
      onPointerMove={handleRootMouseMove}
    >
      {/* Ambient particles & scene glow */}
      <div className="lamp-ambient-backdrop" aria-hidden="true">
        <div className="lamp-ambient-glow" />
        <div className="lamp-particles">
          {particles.map((p) => (
            <span
              key={p.id}
              className="lamp-particle"
              style={
                {
                  width: p.size,
                  height: p.size,
                  left: p.left,
                  top: p.top,
                  '--dur': p.dur,
                  '--delay': p.delay,
                  '--dx': p.dx,
                  '--dy': p.dy,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <main className="lamp-page">
        {/* Top Brand Header */}
        <header className="lamp-brand-header">
          <h1 className="lamp-brand-name">EVOSAN</h1>
          <p className="lamp-brand-subtitle">
            <span className="lamp-hairline" aria-hidden="true" />
            <span>PERSONAL EVOLUTION OS</span>
            <span className="lamp-hairline" aria-hidden="true" />
          </p>
        </header>

        {/* Main Split Stage: Lamp + Auth Card */}
        <section className="lamp-stage" aria-label="Interactive lamp authentication">
          {/* Left: Articulated Lamp & Pull Cord */}
          <div className="lamp-column">
            <div className="lamp-wrapper">
              <div className="lamp-light-cone" aria-hidden="true" />
              <div className="lamp-floor-glow" aria-hidden="true" />

              <button
                type="button"
                className={`lamp-cord-hit-area ${isDragging ? 'is-dragging' : ''}`}
                aria-label="Pull the lamp cord to turn on light and cycle color theme"
                aria-pressed={isOn}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishPointerDrag}
                onPointerCancel={handlePointerCancel}
                onClick={handleCordClick}
              >
                <span className="sr-only">Pull the cord</span>
              </button>

              <svg
                className="lamp-svg"
                viewBox="0 0 320 430"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="evosanShadeMetal"
                    x1="90"
                    y1="55"
                    x2="215"
                    y2="145"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#22272a" />
                    <stop offset="55%" stopColor="#14181a" />
                    <stop offset="100%" stopColor="#0b0d0e" />
                  </linearGradient>

                  <linearGradient
                    id="evosanStandMetal"
                    x1="80"
                    y1="90"
                    x2="150"
                    y2="395"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#202528" />
                    <stop offset="100%" stopColor="#101315" />
                  </linearGradient>

                  <radialGradient id="evosanBulbGlow" cx="50%" cy="40%" r="55%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                    <stop
                      offset="35%"
                      stopColor="hsl(var(--lamp-hue), 95%, 70%)"
                      stopOpacity="0.9"
                    />
                    <stop
                      offset="100%"
                      stopColor="hsl(var(--lamp-hue), 90%, 50%)"
                      stopOpacity="0"
                    />
                  </radialGradient>

                  <linearGradient
                    id="evosanConeGrad"
                    x1="152"
                    y1="125"
                    x2="152"
                    y2="405"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="hsla(var(--lamp-hue), 95%, 72%, 0.44)" />
                    <stop offset="45%" stopColor="hsla(var(--lamp-hue), 90%, 60%, 0.17)" />
                    <stop offset="100%" stopColor="hsla(var(--lamp-hue), 85%, 55%, 0)" />
                  </linearGradient>
                </defs>

                <polygon
                  className="lamp-svg-cone"
                  points="100,132 206,120 296,406 20,406"
                  fill="url(#evosanConeGrad)"
                />

                {/* Floor base */}
                <ellipse cx="122" cy="402" rx="74" ry="13" fill="#040506" opacity="0.7" />
                <ellipse cx="122" cy="396" rx="64" ry="12" fill="url(#evosanStandMetal)" />
                <ellipse className="lamp-base-rim" cx="122" cy="395" rx="63" ry="11" />
                <ellipse cx="122" cy="392" rx="14" ry="4" fill="#171b1d" />

                {/* Lower arm */}
                <line
                  x1="122"
                  y1="392"
                  x2="96"
                  y2="246"
                  stroke="#14181b"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line
                  className="lamp-arm-highlight"
                  x1="122"
                  y1="392"
                  x2="96"
                  y2="246"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />

                {/* Upper arm */}
                <line
                  x1="96"
                  y1="246"
                  x2="138"
                  y2="68"
                  stroke="#14181b"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <line
                  className="lamp-arm-highlight"
                  x1="96"
                  y1="246"
                  x2="138"
                  y2="68"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />

                {/* Mid Hinge Pivot */}
                <circle cx="96" cy="246" r="8.5" fill="#181d20" className="lamp-joint" />
                <circle cx="96" cy="246" r="3.2" className="lamp-joint-pin" />

                {/* Top Neck & Shade Assembly */}
                <g ref={shadeGroupRef} transform={`rotate(${BASE_SHADE_TILT} 148 96)`}>
                  <rect
                    x="139"
                    y="54"
                    width="12"
                    height="14"
                    rx="4"
                    fill="#181c1f"
                    className="lamp-joint"
                  />
                  <ellipse
                    className="lamp-shade-interior"
                    cx="148"
                    cy="126"
                    rx="54"
                    ry="13"
                    fill="#0d1012"
                  />
                  <ellipse
                    className="lamp-bulb-core"
                    cx="148"
                    cy="125"
                    rx="22"
                    ry="8"
                    fill="url(#evosanBulbGlow)"
                  />
                  <path
                    className="lamp-shade"
                    d="M93 125 C93 78, 120 62, 148 62 C176 62, 203 78, 203 125 C186 118, 110 118, 93 125 Z"
                    fill="url(#evosanShadeMetal)"
                  />
                  <path
                    className="lamp-shade-rim"
                    d="M94 125 C112 117, 184 117, 202 125 C184 134, 112 134, 94 125 Z"
                    fill="none"
                  />
                </g>

                {/* Pull Cord */}
                <g>
                  <circle
                    ref={cordBeaconRef}
                    className="lamp-cord-beacon"
                    cx={BASE_LINE_X2}
                    cy={BASE_BEAD_CY}
                    r="7"
                  />
                  <line
                    ref={cordLineRef}
                    className="lamp-cord-line"
                    x1={BASE_LINE_X2}
                    y1="120"
                    x2={BASE_LINE_X2}
                    y2={BASE_LINE_Y2}
                  />
                  <circle
                    ref={cordBeadRef}
                    className="lamp-cord-bead"
                    cx={BASE_LINE_X2}
                    cy={BASE_BEAD_CY}
                    r="6.5"
                  />
                  <circle
                    ref={cordBeadInnerRef}
                    className="lamp-cord-bead-inner"
                    cx={BASE_LINE_X2}
                    cy={BASE_BEAD_CY}
                    r="2.4"
                  />
                </g>
              </svg>

              <p className="lamp-pull-hint">Pull the cord</p>
            </div>
          </div>

          {/* Right: Standby Editorial Dossier & Illuminated Auth Card */}
          <div className="lamp-card-column">
            {/* Standby Presentation Card (visible when lamp is off, cross-fades cleanly on pull) */}
            <div className="lamp-standby-card" aria-hidden={isOn} inert={isOn}>
              <div className="lamp-standby-status">
                <span className="lamp-standby-dot" aria-hidden="true" />
                <span>OPERATOR CONSOLE · STANDBY</span>
              </div>

              <div className="lamp-standby-greeting" suppressHydrationWarning>
                <span className="lamp-standby-time">{timeGreeting},</span>
                <h2 className="lamp-standby-name">{OPERATOR_NAME}</h2>
              </div>

              <div className="lamp-quote-stage">
                <div key={quoteIdx} className="lamp-quote-animated">
                  <span className="lamp-quote-pillar">{activeMotivation.pillar}</span>
                  <blockquote className="lamp-quote-text">
                    &ldquo;{activeMotivation.quote}&rdquo;
                  </blockquote>
                </div>
                <div className="lamp-quote-progress-track" aria-hidden="true">
                  <span key={quoteIdx} className="lamp-quote-progress-fill" />
                </div>
              </div>

              <div className="lamp-standby-actions">
                <button
                  type="button"
                  className="lamp-illuminate-btn"
                  onClick={() => toggleLampCycle(true)}
                >
                  <span>Illuminate Workspace</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="lamp-next-quote-btn"
                  onClick={() => setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_LINES.length)}
                  title="Next quote"
                >
                  Next Principle
                </button>
              </div>
            </div>

            <div className="lamp-auth-card" aria-hidden={!isOn} inert={!isOn}>
              <div className="lamp-card-sheen" aria-hidden="true" />

              <div className="lamp-card-top-bar lamp-stagger lamp-stagger-1">
                <span className="lamp-space-label">SANTOSH · STUDIO OS</span>
                <div className="lamp-hue-dots" aria-label="Accent color themes">
                  {HUES.map((item, idx) => (
                    <button
                      key={item.hue}
                      type="button"
                      className={`lamp-hue-dot ${step === idx ? 'is-active' : ''}`}
                      style={{
                        backgroundColor: `hsl(${item.hue}, 88%, 62%)`,
                        color: `hsl(${item.hue}, 92%, 68%)`,
                      }}
                      title={item.label}
                      aria-label={`Switch theme to ${item.label}`}
                      onClick={() => setStep(idx)}
                    />
                  ))}
                </div>
              </div>

              <div className="lamp-card-heading lamp-stagger lamp-stagger-2">
                <h2 suppressHydrationWarning>
                  {isRegister ? (
                    'Create Account'
                  ) : (
                    <>
                      Welcome back,{' '}
                      <span className="lamp-card-name-highlight">{OPERATOR_NAME}</span>
                    </>
                  )}
                </h2>
                <p>
                  {isRegister
                    ? `Sign up to illuminate ${OPERATOR_NAME}'s personal space`
                    : 'Every disciplined hour compounds — log in to execute today.'}
                </p>
              </div>

              {/* Login / Sign Up Tabs */}
              <div
                className="lamp-auth-tabs lamp-stagger lamp-stagger-3"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  ref={tabLoginRef}
                  type="button"
                  role="tab"
                  className={`lamp-tab-btn ${mode === 'login' ? 'active' : ''}`}
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                >
                  Login
                </button>
                <button
                  ref={tabRegisterRef}
                  type="button"
                  role="tab"
                  className={`lamp-tab-btn ${mode === 'register' ? 'active' : ''}`}
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                >
                  Sign Up
                </button>
                <span ref={tabIndicatorRef} className="lamp-tab-indicator" aria-hidden="true" />
              </div>

              <form
                onSubmit={handleSubmit}
                className="lamp-auth-form lamp-stagger lamp-stagger-4"
                noValidate
              >
                {/* Register-only: Full Name (smooth accordion) */}
                <div
                  className={`lamp-collapsible ${isRegister ? 'is-open' : ''}`}
                  aria-hidden={!isRegister}
                >
                  <div className="lamp-collapsible-inner">
                    <div className="lamp-field-group">
                      <label htmlFor="lamp-fullName">Full Name</label>
                      <div
                        className={`lamp-input-wrap ${fieldErrors.fullName ? 'is-invalid' : ''}`}
                      >
                        <svg
                          className="lamp-field-icon"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        <input
                          id="lamp-fullName"
                          type="text"
                          placeholder="Enter your full name"
                          autoComplete="name"
                          tabIndex={isRegister ? 0 : -1}
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                          }}
                        />
                      </div>
                      {fieldErrors.fullName && (
                        <span className="lamp-field-error" role="alert">
                          {fieldErrors.fullName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="lamp-field-group">
                  <label htmlFor="lamp-email">Email</label>
                  <div className={`lamp-input-wrap ${fieldErrors.email ? 'is-invalid' : ''}`}>
                    <svg
                      className="lamp-field-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2.5" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    <input
                      ref={emailInputRef}
                      id="lamp-email"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="lamp-field-error" role="alert">
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                {/* Password */}
                <div className="lamp-field-group">
                  <div className="lamp-label-row">
                    <label htmlFor="lamp-password">Password</label>
                    {!isRegister && (
                      <button
                        type="button"
                        className="lamp-forgot-link"
                        onClick={handleForgotPassword}
                        disabled={isResetting}
                      >
                        {isResetting ? 'Sending...' : 'Forgot?'}
                      </button>
                    )}
                  </div>
                  <div className={`lamp-input-wrap ${fieldErrors.password ? 'is-invalid' : ''}`}>
                    <svg
                      className="lamp-field-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <input
                      id="lamp-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter password"
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }}
                    />
                    <button
                      type="button"
                      className="lamp-toggle-pw"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                          <line x1="2" y1="2" x2="22" y2="22" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        >
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {isRegister && (
                    <div className="lamp-strength-bar">
                      <span
                        className="lamp-strength-fill"
                        style={{ width: strength.width, background: strength.color }}
                      />
                    </div>
                  )}
                  {fieldErrors.password && (
                    <span className="lamp-field-error" role="alert">
                      {fieldErrors.password}
                    </span>
                  )}
                </div>

                {/* Register-only: Confirm Password (smooth accordion) */}
                <div
                  className={`lamp-collapsible ${isRegister ? 'is-open' : ''}`}
                  aria-hidden={!isRegister}
                >
                  <div className="lamp-collapsible-inner">
                    <div className="lamp-field-group">
                      <label htmlFor="lamp-confirmPassword">Confirm Password</label>
                      <div
                        className={`lamp-input-wrap ${fieldErrors.confirmPassword ? 'is-invalid' : ''}`}
                      >
                        <svg
                          className="lamp-field-icon"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                        <input
                          id="lamp-confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="Confirm your password"
                          autoComplete="new-password"
                          tabIndex={isRegister ? 0 : -1}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                          }}
                        />
                        <button
                          type="button"
                          className="lamp-toggle-pw"
                          tabIndex={isRegister ? 0 : -1}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                        >
                          {showConfirmPassword ? (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            >
                              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                              <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                              <line x1="2" y1="2" x2="22" y2="22" />
                            </svg>
                          ) : (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                            >
                              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <span className="lamp-field-error" role="alert">
                          {fieldErrors.confirmPassword}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Remember me / Terms Checkbox */}
                <label className="lamp-checkbox-row">
                  <input
                    type="checkbox"
                    checked={rememberOrTerms}
                    onChange={(e) => setRememberOrTerms(e.target.checked)}
                  />
                  <span className="lamp-custom-checkbox" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.3">
                      <polyline points="3.5 8.5 6.8 11.5 12.5 4.5" />
                    </svg>
                  </span>
                  <span className="lamp-checkbox-text">
                    {isRegister ? 'I agree to Terms & Privacy' : 'Remember me'}
                  </span>
                </label>

                {banner && (
                  <div
                    className={`lamp-server-banner ${banner.type === 'error' ? 'is-error' : 'is-success'}`}
                    role="alert"
                  >
                    {banner.text}
                  </div>
                )}

                {/* Submit CTA */}
                <button type="submit" className="lamp-submit-btn" disabled={isSubmitting}>
                  <span>
                    {isSubmitting
                      ? isRegister
                        ? 'Creating account...'
                        : 'Logging in...'
                      : isRegister
                        ? 'Create Account'
                        : 'Log In'}
                  </span>
                  {isSubmitting && <span className="lamp-btn-spinner" aria-hidden="true" />}
                </button>
              </form>

              <div className="lamp-stagger lamp-stagger-5">
                <div className="lamp-divider">
                  <span>OR CONTINUE WITH</span>
                </div>

                <div className="lamp-social-grid">
                  <button
                    type="button"
                    className="lamp-social-btn"
                    onClick={() => handleSocialClick('Google')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                      />
                    </svg>
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    className="lamp-social-btn"
                    onClick={() => handleSocialClick('GitHub')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.23.66-.5v-1.69C6.73 19.91 6.14 18 6.14 18A2.69 2.69 0 0 0 5 16.5c-.91-.62.07-.6.07-.6a2.1 2.1 0 0 1 1.53 1 2.15 2.15 0 0 0 2.91.83 2.16 2.16 0 0 1 .63-1.34C8 16.17 5.62 15.31 5.62 11.5a3.87 3.87 0 0 1 1-2.71 3.58 3.58 0 0 1 .1-2.64s.84-.27 2.75 1a9.63 9.63 0 0 1 5 0c1.91-1.29 2.75-1 2.75-1a3.58 3.58 0 0 1 .1 2.64 3.87 3.87 0 0 1 1 2.71c0 3.82-2.34 4.66-4.57 4.91a2.39 2.39 0 0 1 .69 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 12 2Z"
                      />
                    </svg>
                    <span>GitHub</span>
                  </button>
                  <button
                    type="button"
                    className="lamp-social-btn"
                    onClick={() => handleSocialClick('Apple')}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M16.37 12.82c0-2.06 1.68-3.05 1.76-3.1-0.96-1.4-2.45-1.59-2.98-1.61-1.25-.13-2.47.75-3.11.75-.65 0-1.63-.73-2.69-.71-1.36.02-2.63.81-3.33 2.03-1.44 2.49-.37 6.16 1.01 8.17.69.98 1.49 2.08 2.55 2.04 1.03-.04 1.42-.66 2.66-.66 1.24 0 1.6.66 2.68.64 1.11-.02 1.8-.99 2.47-1.98.79-1.14 1.11-2.25 1.12-2.31-.02-.01-2.14-.82-2.14-3.26ZM14.33 6.84c.56-.69.94-1.63.83-2.59-.81.04-1.82.54-2.4 1.22-.51.59-.97 1.56-.85 2.48.91.07 1.85-.45 2.42-1.11Z"
                      />
                    </svg>
                    <span>Apple</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
