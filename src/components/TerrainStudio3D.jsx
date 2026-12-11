import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Multi-octave procedural alpine ridge height function
function terrainHeight(x, z, seed, ruggedness) {
  const ridge1 = Math.sin(x * 0.55 + seed) * Math.cos(z * 0.48 - seed * 0.6);
  const ridge2 = Math.abs(Math.sin(x * 1.15 - z * 0.85 + seed * 1.4)) * 0.75;
  const peak =
    Math.exp(-((x - 0.6) * (x - 0.6) + (z + 0.4) * (z + 0.4)) * 0.14) * 2.5 +
    Math.exp(-((x + 2.2) * (x + 2.2) + (z - 1.5) * (z - 1.5)) * 0.18) * 1.85 +
    Math.exp(-((x - 2.4) * (x - 2.4) + (z - 1.8) * (z - 1.8)) * 0.22) * 1.6;
  const valleyCut = Math.exp(-Math.pow(z - Math.sin(x * 0.6) * 1.2, 2) * 0.65) * 0.65;
  return (ridge1 * 0.75 + ridge2 + peak - valleyCut) * ruggedness;
}

export default function TerrainStudio3D({
  expedition,
  renderMode,
  altitudeAmp,
  flyoverActive,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({ expedition, renderMode, altitudeAmp, flyoverActive });

  useEffect(() => {
    stateRef.current = { expedition, renderMode, altitudeAmp, flyoverActive };
  }, [expedition, renderMode, altitudeAmp, flyoverActive]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060b14, 0.065);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 5.4, 8.2);
    camera.lookAt(0, 0.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0x88b4e6, 0.65));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(6, 10, 5);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(new THREE.Color(expedition.accent), 1.8);
    rim.position.set(-7, 4, -6);
    scene.add(rim);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Procedural Alpine Terrain Mesh (90x90 grid)
    const SEGMENTS = 88;
    const SIZE = 11.5;
    const terrainGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const vertexCount = posAttr.count;
    const colors = new Float32Array(vertexCount * 3);
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.18,
      flatShading: true,
      wireframe: false,
      transparent: true,
      opacity: 0.94,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    worldGroup.add(terrainMesh);

    // Overlay crisp wireframe grid
    const wireOverlayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(expedition.accent),
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const wireOverlay = new THREE.Mesh(terrainGeo, wireOverlayMat);
    wireOverlay.position.y = 0.015;
    worldGroup.add(wireOverlay);

    // 2. Glowing 3D Expedition Route Tube + Animated Drone Beacon
    let routeMesh = null;
    let routeCurve = null;
    const droneOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const droneHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.28, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(expedition.accent),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    droneHalo.rotation.x = -Math.PI / 2;
    droneOrb.add(droneHalo);
    worldGroup.add(droneOrb);

    // 3. Basecamp Checkpoint Spires
    const checkpointPins = [];
    for (let i = 0; i < 4; i++) {
      const pin = new THREE.Group();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      beam.position.y = 0.57;
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.12, 0),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(expedition.accent) })
      );
      diamond.position.y = 1.2;
      pin.add(beam, diamond);
      worldGroup.add(pin);
      checkpointPins.push({ pin, diamond, beam });
    }

    // 4. Atmospheric Snow / Alpine Dust Particles
    const dustCount = 450;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = Math.random() * 6;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.05,
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    worldGroup.add(dustPoints);

    // Rebuild terrain vertices, colors, route tube, and pins smoothly when inputs change
    let appliedKey = '';

    const rebuildTerrain = (exp, mode, amp) => {
      const accentCol = new THREE.Color(exp.accent);
      const secCol = new THREE.Color(exp.accentSecondary);
      const deepCol = new THREE.Color('#071324');
      const snowCol = new THREE.Color('#f8fafc');
      const tmp = new THREE.Color();

      for (let i = 0; i < vertexCount; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const h = terrainHeight(x, z, exp.terrainSeed, exp.terrainRuggedness) * amp;
        posAttr.setY(i, h);

        const normH = THREE.MathUtils.clamp((h + 0.5) / (3.2 * amp), 0, 1);

        if (mode === 'thermal') {
          tmp.copy(deepCol).lerp(secCol, normH * 0.85).lerp(accentCol, Math.pow(normH, 1.8));
        } else if (mode === 'glacier') {
          tmp.copy(deepCol).lerp(accentCol, normH * 0.65).lerp(snowCol, Math.pow(normH, 2.2));
        } else {
          // topographic
          tmp.copy(deepCol).lerp(accentCol, normH * 0.55);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      posAttr.needsUpdate = true;
      terrainGeo.attributes.color.needsUpdate = true;
      terrainGeo.computeVertexNormals();

      // Mode styling
      terrainMat.wireframe = mode === 'topo';
      terrainMat.opacity = mode === 'topo' ? 0.52 : 0.95;
      wireOverlay.visible = mode !== 'topo';
      wireOverlayMat.color.set(exp.accent);
      wireOverlayMat.opacity = mode === 'thermal' ? 0.34 : 0.14;
      rim.color.set(exp.accent);
      droneHalo.material.color.set(exp.accent);

      // Rebuild glowing 3D trail curve hugging terrain
      const routePts = [];
      const steps = 28;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const rx = -4.2 + u * 8.4;
        const rz = Math.sin(u * Math.PI * 2.1 + exp.terrainSeed) * 2.1;
        const ry = terrainHeight(rx, rz, exp.terrainSeed, exp.terrainRuggedness) * amp + 0.14;
        routePts.push(new THREE.Vector3(rx, ry, rz));
      }
      routeCurve = new THREE.CatmullRomCurve3(routePts);
      if (routeMesh) {
        worldGroup.remove(routeMesh);
        routeMesh.geometry.dispose();
        routeMesh.material.dispose();
      }
      const tubeGeo = new THREE.TubeGeometry(routeCurve, 90, 0.045, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(exp.accent),
      });
      routeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      worldGroup.add(routeMesh);

      // Position 4 checkpoint spires along the trail
      const cpSamples = [0.12, 0.38, 0.66, 0.9];
      checkpointPins.forEach((cp, idx) => {
        const pt = routeCurve.getPointAt(cpSamples[idx]);
        cp.pin.position.copy(pt);
        cp.diamond.material.color.set(exp.accent);
      });
    };

    // Orbit drag controls
    let isDragging = false;
    let prev = { x: 0, y: 0 };
    let yaw = 0.42;
    let pitch = 0.56;

    const onDown = (e) => {
      isDragging = true;
      prev = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      yaw += dx * 0.008;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.006, 0.22, 1.25);
      prev = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { expedition: exp, renderMode: mode, altitudeAmp: amp, flyoverActive: flyover } =
        stateRef.current;

      const key = `${exp.id}-${mode}-${amp}`;
      if (key !== appliedKey) {
        appliedKey = key;
        rebuildTerrain(exp, mode, amp);
      }

      // Drone beacon flying smoothly along the 3D ridge trail
      if (routeCurve) {
        const u = (t * 0.085) % 1;
        const pos = routeCurve.getPointAt(u);
        droneOrb.position.copy(pos);
        droneOrb.position.y += 0.14 + Math.sin(t * 4) * 0.05;
        droneHalo.scale.setScalar(1 + Math.sin(t * 5) * 0.22);

        if (flyover && !isDragging) {
          const lookAhead = routeCurve.getPointAt((u + 0.06) % 1);
          const chasePos = pos.clone().add(new THREE.Vector3(-1.8, 1.9, 2.5));
          camera.position.lerp(chasePos, 0.045);
          camera.lookAt(lookAhead);
        }
      }

      if (!flyover || isDragging) {
        if (!isDragging) yaw += 0.0022;
        const radius = 9.4;
        const cx = Math.sin(yaw) * Math.cos(pitch) * radius;
        const cy = Math.sin(pitch) * radius + 0.4;
        const cz = Math.cos(yaw) * Math.cos(pitch) * radius;
        camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.08);
        camera.lookAt(0, 0.75, 0);
      }

      // Spin checkpoint diamonds & drift dust
      checkpointPins.forEach((cp, idx) => {
        cp.diamond.rotation.y = t * 1.8 + idx;
        cp.diamond.position.y = 1.2 + Math.sin(t * 2.6 + idx) * 0.08;
      });
      dustPoints.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-cursor="ORBIT 3D TERRAIN"
      className="w-full h-full min-h-[380px] rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing"
    />
  );
}
