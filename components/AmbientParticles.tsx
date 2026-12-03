"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
};

export default function AmbientParticles({ darkMode }: { darkMode: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let animationFrame = 0;
    let previousTime = 0;
    const particleCount = 14;
    const particles: Particle[] = [];

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const createParticle = (y = Math.random() * height): Particle => ({
      x: Math.random() * width,
      y,
      size: 3 + Math.random() * 2,
      speedX: (Math.random() - 0.5) * 0.35,
      speedY: 0.25 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.024,
      color: darkMode
        ? "rgba(250, 209, 226, 0.25)"
        : "rgba(250, 209, 226, 0.4)",
    });

    resizeCanvas();
    particles.push(...Array.from({ length: particleCount }, () => createParticle()));
    window.addEventListener("resize", resizeCanvas);

    const drawPetal = (particle: Particle) => {
      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.scale(1, 0.62);
      context.beginPath();
      context.moveTo(0, -particle.size);
      context.bezierCurveTo(
        particle.size * 0.9,
        -particle.size * 0.8,
        particle.size,
        particle.size * 0.3,
        0,
        particle.size,
      );
      context.bezierCurveTo(
        -particle.size,
        particle.size * 0.3,
        -particle.size * 0.9,
        -particle.size * 0.8,
        0,
        -particle.size,
      );
      context.fillStyle = particle.color;
      context.fill();
      context.restore();
    };

    const animate = (time: number) => {
      const frameScale = previousTime
        ? Math.min((time - previousTime) / (1000 / 60), 2)
        : 1;
      previousTime = time;
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        const wind = Math.sin(time * 0.0007 + particle.phase);
        particle.x += (particle.speedX + wind * 0.35) * frameScale;
        particle.y += particle.speedY * frameScale;
        particle.rotation += particle.rotationSpeed * frameScale;

        if (particle.y - particle.size > height) {
          particle.y = -particle.size;
          particle.x = Math.random() * width;
        }
        if (particle.x < -particle.size) particle.x = width + particle.size;
        if (particle.x > width + particle.size) particle.x = -particle.size;

        drawPetal(particle);
      }

      animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [darkMode]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
