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

const petalColors = ["#f472b6", "#ec4899", "#fb7185"];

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
    const particleCount = darkMode ? 55 : 35;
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
      size: darkMode ? 2 + Math.random() * 3 : 7 + Math.random() * 7,
      speedX: (Math.random() - 0.5) * (darkMode ? 0.45 : 0.7),
      speedY: darkMode ? 0.45 + Math.random() * 1.15 : 0.65 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.035,
      color: darkMode
        ? "rgba(255, 255, 255, 0.85)"
        : petalColors[Math.floor(Math.random() * petalColors.length)],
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

    const drawSnowflake = (particle: Particle) => {
      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.strokeStyle = particle.color;
      context.lineWidth = Math.max(0.7, particle.size * 0.22);
      context.lineCap = "round";
      context.shadowColor = "rgba(255, 255, 255, 0.85)";
      context.shadowBlur = 8;

      for (let arm = 0; arm < 3; arm += 1) {
        context.rotate(Math.PI / 3);
        context.beginPath();
        context.moveTo(0, -particle.size);
        context.lineTo(0, particle.size);
        context.moveTo(0, -particle.size * 0.45);
        context.lineTo(-particle.size * 0.3, -particle.size * 0.72);
        context.moveTo(0, -particle.size * 0.45);
        context.lineTo(particle.size * 0.3, -particle.size * 0.72);
        context.moveTo(0, particle.size * 0.45);
        context.lineTo(-particle.size * 0.3, particle.size * 0.72);
        context.moveTo(0, particle.size * 0.45);
        context.lineTo(particle.size * 0.3, particle.size * 0.72);
        context.stroke();
      }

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
        particle.x += (particle.speedX + wind * (darkMode ? 0.25 : 0.65)) * frameScale;
        particle.y += particle.speedY * frameScale;
        particle.rotation += particle.rotationSpeed * frameScale;

        if (particle.y - particle.size > height) {
          particle.y = -particle.size;
          particle.x = Math.random() * width;
        }
        if (particle.x < -particle.size) particle.x = width + particle.size;
        if (particle.x > width + particle.size) particle.x = -particle.size;

        if (darkMode) drawSnowflake(particle);
        else drawPetal(particle);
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
      className="pointer-events-none fixed inset-0 z-40"
      aria-hidden="true"
    />
  );
}
