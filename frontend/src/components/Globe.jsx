import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three-fatline";
import { LineMaterial } from "three-fatline";
import { LineGeometry } from "three-fatline";

const Globe = ({ attacks = [] }) => {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const markersRef = useRef([]);
  const arcsRef = useRef([]);
  const animRef = useRef(null);

  // Convert lat/lon to 3D coordinates
  const latLonToVector3 = (lat, lon, radius = 1.01) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);
    return new THREE.Vector3(x, y, z);
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Scene, camera, renderer setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000010);
    sceneRef.current = scene;

    const width = mount.clientWidth || 800;
    const height = mount.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 0, 3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.2);
    const dir = new THREE.DirectionalLight(0xffffff, 1);
    dir.position.set(5, 3, 5);
    scene.add(ambient, dir);

    // Globe texture or fallback
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      "/earthmap1k.jpg",
      (mapTex) => {
        const globe = new THREE.Mesh(
          new THREE.SphereGeometry(1, 64, 64),
          new THREE.MeshPhongMaterial({ map: mapTex })
        );
        scene.add(globe);
      },
      undefined,
      () => {
        const mat = new THREE.MeshBasicMaterial({ color: 0x004466 });
        scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), mat));
      }
    );

    // Orbit controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;
    controlsRef.current = controls;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", onResize);
      mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear previous markers/arcs
    markersRef.current.forEach((m) => scene.remove(m));
    arcsRef.current.forEach((a) => scene.remove(a));
    markersRef.current = [];
    arcsRef.current = [];

    attacks.slice(-30).forEach((att) => {
      const sLat = att.sourceLat;
      const sLon = att.sourceLon ?? att.sourceLng;
      const tLat = att.targetLat;
      const tLon = att.targetLon ?? att.targetLng;

      if (typeof tLat !== "number" || typeof tLon !== "number") return;

      const target = latLonToVector3(tLat, tLon);
      const color =
        att.severity === "critical"
          ? 0xff0000
          : att.severity === "high"
          ? 0xff6600
          : att.severity === "medium"
          ? 0xffcc00
          : 0x00ff00;

      // Marker
      const geom = new THREE.SphereGeometry(0.025, 12, 12);
      const mat = new THREE.MeshBasicMaterial({ color });
      const marker = new THREE.Mesh(geom, mat);
      marker.position.copy(target);
      scene.add(marker);
      markersRef.current.push(marker);

      // Arc (using Line2 for visibility)
      if (typeof sLat === "number" && typeof sLon === "number") {
        const source = latLonToVector3(sLat, sLon);
        const mid = source
          .clone()
          .add(target)
          .multiplyScalar(0.5)
          .normalize()
          .multiplyScalar(1.3);

        const curve = new THREE.CubicBezierCurve3(
          source,
          source.clone().lerp(mid, 0.5),
          target.clone().lerp(mid, 0.5),
          target
        );

        const points = curve.getPoints(64);
        const positions = [];
        points.forEach((p) => positions.push(p.x, p.y, p.z));

        const lineGeo = new LineGeometry();
        lineGeo.setPositions(positions);
        const lineMat = new LineMaterial({
          color: 0x00ccff,
          linewidth: 0.003, // visible line width
          transparent: true,
          opacity: 0.9,
        });
        const line = new Line2(lineGeo, lineMat);
        scene.add(line);
        arcsRef.current.push(line);
      }
    });
  }, [attacks]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full rounded-lg overflow-hidden"
      style={{ minHeight: "420px", backgroundColor: "#000010" }}
    />
  );
};

export default Globe;
