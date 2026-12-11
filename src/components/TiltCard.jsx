import { useRef, useState } from 'react';

export default function TiltCard({
  children,
  className = '',
  accent = '#22D3EE',
  cursorLabel = 'INSPECT',
  onClick,
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 14;
    const ry = (px - 0.5) * 14;
    setTransform(`rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.018, 1.018, 1.018)`);
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleLeave = () => {
    setTransform('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlare((g) => ({ ...g, opacity: 0 }));
  };

  return (
    <div className="perspective-1200">
      <div
        ref={cardRef}
        onClick={onClick}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        data-cursor={cursorLabel}
        style={{
          transform,
          transition: glare.opacity ? 'transform 80ms ease-out' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative preserve-3d overflow-hidden ${className}`}
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glare.opacity * 0.45,
            background: `radial-gradient(circle 240px at ${glare.x}% ${glare.y}%, ${accent}33, transparent 70%)`,
          }}
        />
        {children}
      </div>
    </div>
  );
}
