import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

// Deterministic pseudo-continent mask so the procedural globe shows crisp landmasses
function isLandMask(lat, lon) {
  const rLat = (lat * Math.PI) / 180;
  const rLon = (lon * Math.PI) / 180;
  const n1 =
    Math.sin(rLon * 2.1 + 0.4) * Math.cos(rLat * 2.3) +
    0.55 * Math.sin(rLon * 4.3 - 1.1) * Math.sin(rLat * 3.1 + 0.5) +
    0.35 * Math.cos(rLon * 6.7 + rLat * 5.2);
  return n1 > 0.08;
}

export default function GlobeHeroCanvas({ expeditions, activeId, onSelectExpedition }) {
  const mountRef = useRef(null);
  const activeIdRef = useRef(activeId);
  const onSelectRef = useRef(onSelectExpedition);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    onSelectRef.current = onSelectExpedition;
  }, [onSelectExpedition]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05080f, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.set(0, 0.35, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Master globe group tilted on Earth's axis
    const globeRoot = new THREE.Group();
    globeRoot.position.set(1.45, -0.05, 0);
    scene.add(globeRoot);

    const globeSpinGroup = new THREE.Group();
    globeRoot.add(globeSpinGroup);

    const RADIUS = 2.15;

    // 1. Core Obsidian Sphere
    const coreGeo = new THREE.SphereGeometry(RADIUS * 0.985, 64, 64);
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x07101d,
      emissive: 0x040914,
      specular: 0x1e3a5f,
      shininess: 35,
      transparent: true,
      opacity: 0.96,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeSpinGroup.add(coreMesh);

    // 2. Custom GLSL Atmospheric Fresnel Rim Shader
    const atmosGeo = new THREE.SphereGeometry(RADIUS * 1.13, 64, 64);
    const atmosUniforms = {
      uColor: { value: new THREE.Color('#22D3EE') },
      uTime: { value: 0 },
    };
    const atmosMat = new THREE.ShaderMaterial({
      uniforms: atmosUniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPositionNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPositionNormal = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPositionNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          float pulse = 0.88 + 0.12 * sin(uTime * 1.8);
          gl_FragColor = vec4(uColor, 1.0) * intensity * 1.45 * pulse;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    globeRoot.add(atmosMesh);

    // 3. Tactical Wireframe Graticule Shell
    const wireGeo = new THREE.SphereGeometry(RADIUS * 1.003, 32, 24);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1e3a5f,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    globeSpinGroup.add(wireMesh);

    // 4. Fibonacci Sphere Landmass & Elevation Particle Cloud (3,400 points)
    const TOTAL_DOTS = 3400;
    const dotPositions = [];
    const dotColors = [];
    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    for (let i = 0; i < TOTAL_DOTS; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / TOTAL_DOTS);
      const lat = 90 - (phi * 180) / Math.PI;
      const lon = ((theta * 180) / Math.PI) % 360 - 180;

      const land = isLandMask(lat, lon);
      if (!land && i % 3 !== 0) continue;

      const elev = land ? RADIUS * (1.008 + Math.abs(Math.sin(lat * 0.2) * Math.cos(lon * 0.2)) * 0.025) : RADIUS * 1.001;
      const vec = latLonToVector3(lat, lon, elev);
      dotPositions.push(vec.x, vec.y, vec.z);

      if (land) {
        dotColors.push(0.22, 0.78, 0.96);
      } else {
        dotColors.push(0.08, 0.22, 0.36);
      }
    }

    const dotsGeo = new THREE.BufferGeometry();
    dotsGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    dotsGeo.setAttribute('color', new THREE.Float32BufferAttribute(dotColors, 3));
    const dotsMat = new THREE.PointsMaterial({
      size: 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const landDots = new THREE.Points(dotsGeo, dotsMat);
    globeSpinGroup.add(landDots);

    // 5. Dual Gyroscope Orbital Telemetry Rings
    const ring1Geo = new THREE.TorusGeometry(RADIUS * 1.28, 0.008, 12, 120);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.38;
    ring1.rotation.y = Math.PI * 0.14;
    globeRoot.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(RADIUS * 1.42, 0.006, 12, 140);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xff6b2c,
      transparent: true,
      opacity: 0.22,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.z = Math.PI * 0.24;
    globeRoot.add(ring2);

    // Orbiting satellite beacon on ring 1
    const satMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.065, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring1.add(satMesh);

    // 6. Expedition Beacons + Clickable Hit Spheres
    const beaconEntries = [];
    const hitMeshes = [];

    expeditions.forEach((exp) => {
      const surfacePos = latLonToVector3(exp.lat, exp.lon, RADIUS * 1.015);
      const normal = surfacePos.clone().normalize();
      const accentColor = new THREE.Color(exp.accent);

      const pinGroup = new THREE.Group();
      pinGroup.position.copy(surfacePos);
      pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      // Glowing core orb
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        new THREE.MeshBasicMaterial({ color: accentColor })
      );
      pinGroup.add(orb);

      // Vertical laser spire
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.015, 0.36, 8),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.85,
        })
      );
      spire.position.y = 0.18;
      pinGroup.add(spire);

      // Pulse ring flat on globe tangent
      const pulseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.075, 0.105, 32),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        })
      );
      pulseRing.rotation.x = Math.PI / 2;
      pulseRing.position.y = 0.015;
      pinGroup.add(pulseRing);

      // Invisible generous hit target for raycasting
      const hitTarget = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitTarget.userData.expeditionId = exp.id;
      pinGroup.add(hitTarget);
      hitMeshes.push(hitTarget);

      globeSpinGroup.add(pinGroup);
      beaconEntries.push({
        id: exp.id,
        exp,
        surfacePos,
        pinGroup,
        orb,
        spire,
        pulseRing,
      });
    });

    // 7. Curved Flight / Expedition Telemetry Arcs + Travelling Plasma Packets
    const arcPackets = [];
    for (let i = 0; i < expeditions.length; i++) {
      const a = expeditions[i];
      const b = expeditions[(i + 1) % expeditions.length];
      const start = latLonToVector3(a.lat, a.lon, RADIUS * 1.02);
      const end = latLonToVector3(b.lat, b.lon, RADIUS * 1.02);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + dist * 0.42);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(64);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
      const arcMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(a.accent),
        transparent: true,
        opacity: 0.42,
      });
      const arcLine = new THREE.Line(arcGeo, arcMat);
      globeSpinGroup.add(arcLine);

      // Travelling light packet
      const packet = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      globeSpinGroup.add(packet);
      arcPackets.push({
        curve,
        packet,
        offset: i * 0.17,
        speed: 0.22 + (i % 3) * 0.05,
      });
    }

    // 8. Deep Space Volumetric Starfield + Warp Dust (2,400 particles)
    const starCount = 2400;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 7 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);

      const tint = Math.random();
      if (tint > 0.78) {
        starColors[i * 3] = 0.25;
        starColors[i * 3 + 1] = 0.85;
        starColors[i * 3 + 2] = 1.0;
      } else if (tint > 0.6) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.55;
        starColors[i * 3 + 2] = 0.28;
      } else {
        starColors[i * 3] = 0.82;
        starColors[i * 3 + 1] = 0.88;
        starColors[i * 3 + 2] = 0.98;
      }
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starsMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
    });
    const starField = new THREE.Points(starsGeo, starsMat);
    scene.add(starField);

    // Lighting
    scene.add(new THREE.AmbientLight(0x88b4e6, 0.7));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 4, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.8);
    rimLight.position.set(-6, -3, -4);
    scene.add(rimLight);

    // Pointer Drag + Parallax + Raycast Interaction
    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let prevPointer = { x: 0, y: 0 };
    let targetRotY = 0;
    let targetRotX = 0.25;
    let autoSpinActive = true;
    let lastSelectedId = activeIdRef.current;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let hoveredPin = null;

    // Function to orient globe to face an expedition lat/lon
    const focusOnExpedition = (id) => {
      const exp = expeditions.find((e) => e.id === id);
      if (!exp) return;
      const lonRad = (exp.lon * Math.PI) / 180;
      const latRad = (exp.lat * Math.PI) / 180;
      // Rotate so vector faces +Z toward camera
      targetRotY = -lonRad - Math.PI / 2;
      targetRotX = THREE.MathUtils.clamp(latRad * 0.65, -0.85, 0.85);
      autoSpinActive = false;
      atmosUniforms.uColor.value.set(exp.accent);
      ring1Mat.color.set(exp.accent);
    };

    focusOnExpedition(activeIdRef.current);

    const handlePointerDown = (e) => {
      isDragging = true;
      autoSpinActive = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      prevPointer = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevPointer.x;
        const dy = e.clientY - prevPointer.y;
        targetRotY += dx * 0.0075;
        targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.0055, -1.1, 1.1);
        prevPointer = { x: e.clientX, y: e.clientY };
      }

      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        hoveredPin = hits[0].object.userData.expeditionId;
        renderer.domElement.dataset.cursor = 'SELECT PIN';
      } else {
        hoveredPin = null;
        renderer.domElement.dataset.cursor = isDragging ? 'ORBITING' : 'DRAG 3D';
      }
    };

    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6 && hoveredPin) {
        onSelectRef.current?.(hoveredPin);
        focusOnExpedition(hoveredPin);
      }
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      // Center globe on smaller viewports
      globeRoot.position.x = w < 1024 ? 0 : 1.55;
      globeRoot.position.y = w < 1024 ? -0.55 : -0.05;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Clock & Animation Loop
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      atmosUniforms.uTime.value = t;

      // Check external expedition switch
      if (lastSelectedId !== activeIdRef.current) {
        lastSelectedId = activeIdRef.current;
        focusOnExpedition(lastSelectedId);
      }

      // Scroll-driven depth & camera parallax
      const scrollY = window.scrollY || 0;
      const scrollProgress = Math.min(scrollY / (window.innerHeight * 1.4), 1);

      if (autoSpinActive && !isDragging) {
        targetRotY += 0.0022;
      } else if (!isDragging) {
        // Gentle idle drift even after focusing
        targetRotY += 0.00055;
      }

      // Smooth damped interpolation
      globeSpinGroup.rotation.y += (targetRotY - globeSpinGroup.rotation.y) * 0.065;
      globeSpinGroup.rotation.x += (targetRotX - globeSpinGroup.rotation.x) * 0.065;

      // Scroll choreography: globe glides left/back and shrinks smoothly as user scrolls
      const targetScale = 1 - scrollProgress * 0.38;
      globeRoot.scale.setScalar(THREE.MathUtils.lerp(globeRoot.scale.x, targetScale, 0.1));
      globeRoot.position.z = -scrollProgress * 3.8;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerNDC.x * 0.25, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.35 + pointerNDC.y * 0.18, 0.04);
      camera.lookAt(0, 0, 0);

      // Orbital rings & satellite
      ring1.rotation.z = t * 0.18;
      ring2.rotation.y = -t * 0.14;
      satMesh.position.set(
        Math.cos(t * 0.8) * RADIUS * 1.28,
        Math.sin(t * 0.8) * RADIUS * 1.28,
        0
      );

      // Starfield rotation
      starField.rotation.y = t * 0.018 + scrollProgress * 0.5;
      starField.rotation.x = scrollProgress * 0.25;

      // Animate beacons
      beaconEntries.forEach((entry, idx) => {
        const isActive = entry.id === activeIdRef.current;
        const isHovered = entry.id === hoveredPin;
        const pulse = (t * 1.4 + idx * 0.35) % 1;
        const scaleRing = (isActive ? 1.2 : 0.85) + pulse * (isActive ? 2.1 : 1.3);
        entry.pulseRing.scale.setScalar(scaleRing);
        entry.pulseRing.material.opacity = (1 - pulse) * (isActive ? 0.95 : 0.45);

        const spireTargetScale = isActive ? 1.55 : isHovered ? 1.3 : 0.75;
        entry.spire.scale.y += (spireTargetScale - entry.spire.scale.y) * 0.12;
        entry.orb.scale.setScalar(isActive ? 1.45 + Math.sin(t * 5) * 0.18 : isHovered ? 1.3 : 0.9);
      });

      // Animate flight packets along arcs
      arcPackets.forEach((p) => {
        const u = (t * p.speed + p.offset) % 1;
        const pos = p.curve.getPointAt(u);
        p.packet.position.copy(pos);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [expeditions]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-auto"
      aria-label="Interactive 3D Expedition Globe"
    />
  );
}
