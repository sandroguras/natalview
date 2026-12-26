import * as THREE from 'three';
import { blend, phase, pointFrame, glyphRadius, type Destination } from './build';
import { pointWindow } from './timeline';
import type { BodyId } from '$lib/astro/types';

const tau = Math.PI * 2;
const bodies = [
	['sun', 80, 0xffb52d],
	['moon', 24, 0xfff4dd],
	['mercury', 10, 0xb3c0ce],
	['venus', 19, 0xf2bf75],
	['mars', 16, 0xc64d2d],
	['jupiter', 28, 0xe1a574],
	['saturn', 21, 0xe7c384],
	['uranus', 15, 0x82dfd7],
	['neptune', 17, 0x437acc],
	['pluto', 9, 0xceaa91]
] as const;
export type Target = Destination & { id: BodyId };
export type Pose = { x: number; y: number; z: number };

function corona() {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const ctx = c.getContext('2d')!;
	const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
	gradient.addColorStop(0, '#ffefac');
	gradient.addColorStop(0.38, '#ffae3abb');
	gradient.addColorStop(0.52, '#ffa52650');
	gradient.addColorStop(1, '#ff752000');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 256, 256);
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	return map;
}

export function createOrrery(canvas: HTMLCanvasElement) {
	const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
	if (!context) return;
	const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
	const scene = new THREE.Scene();
	// The focal plane spans the same 1000 units as the SVG wheel.
	const camera = new THREE.PerspectiveCamera((2 * Math.atan(500 / 1450) * 180) / Math.PI, 1, 10, 2500);
	camera.position.z = 1450;
	const light = new THREE.DirectionalLight(0xffedcf, 2.4);
	light.position.set(-3, 5, 3);
	const rim = new THREE.DirectionalLight(0xffdda5, 2);
	rim.position.set(2, -1, -2);
	scene.add(light, rim, new THREE.HemisphereLight(0xfff2df, 0x514567, 1.2));
	const glow = new THREE.PointLight(0xffad45, 85000, 800);
	scene.add(glow);
	const brass = new THREE.MeshPhongMaterial({ color: 0xc28940, specular: 0xfff5cf, shininess: 21 });
	const trim = new THREE.MeshPhongMaterial({ color: 0xffd998, specular: 0xffffff, shininess: 36 });
	const ink = new THREE.MeshPhongMaterial({ color: 0x19243b, specular: 0x777580, shininess: 20 });
	const dummy = new THREE.Object3D();
	const tickGeometry = new THREE.BoxGeometry();
	const rings = [206, 246, 418].map((end, i) => {
		const root = new THREE.Group();
		scene.add(root);
		const radius = 225 + i * 62;
		const rails = [0, -1, 1].map((side) => {
			const geometry = new THREE.TorusGeometry(radius, side ? 2.4 : 7, 12, 160);
			// Collapse each tube onto its centreline before handing it to the SVG dial.
			const wire = new THREE.TorusGeometry(radius, 0.32, 12, 160);
			geometry.morphAttributes.position = [wire.attributes.position];
			const rail = new THREE.Mesh(geometry, side ? trim : brass);
			root.add(rail);
			return { rail, side };
		});
		const ticks = new THREE.InstancedMesh(tickGeometry, ink, 120);
		for (let j = 0; j < 120; j++) {
			const a = (j * tau) / 120;
			dummy.position.set(radius * Math.cos(a), radius * Math.sin(a), 6.9);
			dummy.rotation.z = a;
			dummy.scale.set(j % 5 ? 5 : 11, j % 5 ? 1.6 : 3, 1);
			dummy.updateMatrix();
			ticks.setMatrixAt(j, dummy.matrix);
		}
		root.add(ticks);
		return { root, radius, rails, ticks, end, rest: new THREE.Quaternion() };
	});
	// One point per degree. The star field winds onto the dial as the rings straighten.
	const dust = new THREE.BufferAttribute(new Float32Array(360 * 3), 3);
	const sky = new THREE.Points(
		new THREE.BufferGeometry().setAttribute('position', dust),
		new THREE.PointsMaterial({ color: 0xe5ac57, size: 6, transparent: true, opacity: 0.8 })
	);
	sky.frustumCulled = false;
	scene.add(sky);
	const sphere = new THREE.SphereGeometry(1, 48, 32);
	const haloTexture = corona();
	const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, depthWrite: false }));
	scene.add(halo);
	const planets = bodies.map(([id, size, color], i) => {
		const material =
			i === 0
				? new THREE.ShaderMaterial({
						vertexShader: `varying vec3 v; varying vec3 n;
 void main(){v=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
						fragmentShader: `varying vec3 v; varying vec3 n;
 void main(){
 vec3 p=v*7.;
 float f=0.;
 for(int i=0;i<5;i++){p=1.72*p.yzx+sin(p.zxy*1.2); f+=dot(sin(p),cos(p.yzx))*.12;}
 float edge=pow(1.-abs(normalize(n).z),2.);
 vec3 gold=mix(vec3(1.,.26,.008),vec3(1.,.93,.52),clamp(.5+f+.25*n.y,0.,1.));
 gl_FragColor=vec4(mix(gold,vec3(1.,.91,.45),edge),1.);
 #include <colorspace_fragment>
 }`
					})
				: new THREE.MeshPhongMaterial({ color, shininess: 12, specular: 0x484030 });
		const mesh = new THREE.Mesh(sphere, material);
		if (id === 'saturn') {
			const belt = new THREE.Mesh(
				new THREE.RingGeometry(1.28, 1.92, 64),
				new THREE.MeshBasicMaterial({ color: 0xe2bf88, side: THREE.DoubleSide })
			);
			belt.rotation.set(1.22, -0.32, 0);
			mesh.add(belt);
		}
		scene.add(mesh);
		return { mesh, size, id, ring: rings[(i + 2) % 3] };
	});
	const axis = new THREE.Quaternion();
	const spin = new THREE.Euler();
	function draw(seconds: number, pose: Pose, t: number, targets: Target[]) {
		const width = Math.min(1600, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
		if (width < 1) return;
		if (width !== canvas.width) renderer.setSize(width, width, false);

		spin.set(pose.x + 0.36 * Math.sin(seconds * 0.47), pose.y + seconds * 0.29, pose.z + seconds * 0.17, 'YXZ');
		axis.setFromEuler(spin);
		const gather = phase(t, 150, 2500);
		sky.visible = gather < 1;
		if (sky.visible) {
			const star = new THREE.Vector3();
			for (let j = 0; j < 360; j++) {
				const a = (j * tau) / 360;
				const z = 2 * ((j * 0.618034) % 1) - 1;
				const r = Math.sqrt(1 - z * z);
				star.set(Math.cos(a) * r, Math.sin(a) * r, z)
					.multiplyScalar(380)
					.applyQuaternion(axis);
				const sweep = a + gather * tau;
				const radius = j % 5 === 0 ? 399 : 411;
				dust.setXYZ(
					j,
					blend(star.x, radius * Math.cos(sweep), gather),
					blend(star.y, radius * Math.sin(sweep), gather),
					star.z * (1 - gather)
				);
			}
			dust.needsUpdate = true;
		}

		rings.forEach(({ root, radius, rails, ticks, end, rest }, i) => {
			const lock = phase(t, i * 180, 1950);
			root.rotation.set(
				[1.1, -0.58, 0.84][i] + seconds * (i - 1) * 0.16,
				[0.42, 0.74, -0.35][i],
				i * 1.02 + seconds * 0.12
			);
			root.quaternion.premultiply(axis).slerp(rest, lock);
			// Stagger yaw, pitch and the final turn of the dial.
			root.rotateY(1.45 * Math.sin(Math.PI * phase(t, 0, 1450)));
			root.rotateX(-1.2 * Math.sin(Math.PI * phase(t, 400, 1600)));
			root.rotateZ((i === 1 ? -1 : 1) * Math.PI * phase(t, 530, 1900));
			root.scale.setScalar(blend(1, end / radius, lock));
			const thin = 1 - phase(t, 1400 + i * 180, 1100);
			for (const { rail, side } of rails) {
				rail.scale.setScalar(1 + (side * 9 * thin) / radius);
				if (rail.morphTargetInfluences) rail.morphTargetInfluences[0] = 1 - thin;
			}
			root.scale.z *= Math.max(0.01, thin);
			ticks.visible = thin > 0.3;
			root.visible = thin > 0;
		});
		planets.forEach(({ mesh, size, ring, id }, i) => {
			const angle = seconds * (0.16 + 0.026 * i) + i * 2.31;
			mesh.position
				.set(Math.cos(angle), Math.sin(angle), 0)
				.multiplyScalar(i ? ring.radius : 0)
				.applyQuaternion(ring.root.quaternion);
			const target = targets.find((d) => d.id === id);
			let scale = size;
			if (target) {
				const { start } = pointWindow(target.index, false);
				const u = phase(t, 600 + i * 78, start - 600 - i * 78);
				const frame = pointFrame(t, target.index);
				const theta = ((target.angle + frame.spin) * Math.PI) / 180;
				mesh.position.x = blend(mesh.position.x, glyphRadius * Math.sin(theta), u);
				mesh.position.y = blend(mesh.position.y, glyphRadius * Math.cos(theta), u);
				mesh.position.z = mesh.position.z * (1 - u) + 170 * Math.sin(Math.PI * u);
				scale = blend(size, 7, u) * (1 - frame.opacity);
			} else if (targets.length) scale *= 1 - phase(t, 0, 1900);
			mesh.scale.setScalar(scale);
			mesh.visible = scale > 0.01;
			if (i === 0) {
				mesh.rotation.y = seconds * 0.26 + t * 0.0007;
				halo.position.copy(mesh.position);
				halo.scale.setScalar(scale * 5.3);
				glow.position.copy(mesh.position);
				glow.intensity = (85000 * scale) / size;
			}
		});
		renderer.render(scene, camera);
	}
	function dispose() {
		scene.traverse((obj) => {
			if (obj instanceof THREE.InstancedMesh) obj.dispose();
			if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
				obj.geometry.dispose();
				obj.material.dispose();
			}
		});
		haloTexture.dispose();
		renderer.dispose();
	}
	return { draw, dispose };
}
