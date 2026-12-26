import earthMap from './earth.png';
import * as THREE from 'three';
import { blend, phase, pointFrame, type Destination } from './build';
import { coast, coastSeconds, distance, earthSpin, orbitFlight, homeTilt, skyPosition } from './orbitFlight';
import type { SkyPoint } from '$lib/astro/transits';
import type { BodyId } from '$lib/astro/types';

const tau = Math.PI * 2;
// Sizes and ring spacing are illustrative. The only angular data comes from skyAt.
const bodies = [
	['earth', 62, 0xffffff, 0],
	['moon', 12, 0xe2e0d9, 88],
	['mercury', 10, 0xb3c0ce, 113],
	['venus', 15, 0xf8ce89, 141],
	['sun', 26, 0xffb52d, 184],
	['mars', 14, 0xd0502a, 226],
	['jupiter', 22, 0xe1a574, 264],
	['saturn', 16, 0xe7c384, 310],
	['uranus', 13, 0x82e4ef, 348],
	['neptune', 12, 0x3978ff, 374],
	['pluto', 8, 0xceaa91, 396]
] as const;
export type Target = Destination & { id: BodyId };

// Small, seamless procedural textures keep the gas bands and rocky faces legible at wheel scale.
function surface(id: BodyId | 'earth', invalidate: () => void) {
	if (id === 'earth') {
		// Equirectangular coastlines from our Natural Earth basemap at zoom zero.
		const map = new THREE.TextureLoader().load(earthMap, invalidate);
		map.colorSpace = THREE.SRGBColorSpace;
		return map;
	}
	const pixels = new Uint8Array(128 * 64 * 4);
	const gas = ['jupiter', 'saturn', 'neptune', 'uranus', 'venus'].includes(id);
	for (let y = 0; y < 64; y++) {
		for (let x = 0; x < 128; x++) {
			const a = (x * tau) / 128;
			const latitude = y + 0.65 * Math.sin(3 * a + y * 0.31) + 0.35 * Math.cos(7 * a - y * 0.23);
			const bands = Math.sin(latitude * 0.6) + 0.6 * Math.cos(latitude * 1.7);
			const terrain =
				Math.sin(y * 0.6 + Math.cos(a * 5) * 3) * Math.cos(a * 9 + y * 0.3) + 0.5 * Math.sin(y * 2 + a * 21);
			const shade = gas ? 0.79 + bands * (id === 'jupiter' ? 0.24 : 0.11) : 0.81 + terrain * 0.22;
			const light = Math.min(255, Math.round(255 * shade));
			let rgb = [light, light, light];
			const u = x - 32;
			if (id === 'jupiter' && (u / 7) ** 2 + ((y - 25) / 3) ** 2 < 1) rgb = [241, 65, 36];
			if (id === 'mars')
				rgb =
					y < 7 + terrain || y > 57 + terrain ? [255, 245, 223] : [light * 0.82, light * 0.11, light * 0.036];
			if (id === 'pluto' && Math.hypot(Math.abs(u) - 4, y - 34 - Math.abs(u) * 0.52) < 6) rgb = [255, 255, 255];
			if (id === 'moon' || id === 'mercury') {
				for (let k = 1; k <= 18; k++) {
					const d = Math.hypot(x - ((k * 47) % 128), y - ((k * 23) % 52) - 6) / (2 + (k % 5));
					if (d < 1.2) rgb = rgb.map((c) => Math.min(255, c * (d < 1 ? 0.56 : 1.24)));
				}
			}
			pixels.set([...rgb, 255], (y * 128 + x) * 4);
		}
	}
	const map = new THREE.DataTexture(pixels, 128, 64);
	map.magFilter = THREE.LinearFilter;
	map.minFilter = THREE.LinearMipmapLinearFilter;
	map.generateMipmaps = true;
	map.needsUpdate = true;
	return map;
}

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

export function createOrrery(canvas: HTMLCanvasElement, invalidate: () => void) {
	const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
	if (!context) return;
	const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
	const scene = new THREE.Scene();
	// The focal plane spans the same 1000 units as the SVG wheel.
	const camera = new THREE.PerspectiveCamera((2 * Math.atan(500 / distance) * 180) / Math.PI, 1, 10, 2500);
	camera.position.z = distance;
	const light = new THREE.DirectionalLight(0xffedcf, 2.4);
	light.position.set(-3, 5, 3);
	const rim = new THREE.DirectionalLight(0xffdda5, 2);
	rim.position.set(2, -1, -2);
	scene.add(light, rim, new THREE.HemisphereLight(0xfff2df, 0x514567, 1.2));
	const glow = new THREE.PointLight(0xffe7c9, 9000, 800);
	scene.add(glow);
	const front = new THREE.Vector3(0, 0, 1);
	const normal = new THREE.Vector3();
	// One point per degree. The star field gathers on the dial as the rings straighten.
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
	const planets = bodies.map(([id, size, color, radius]) => {
		const material =
			id === 'sun'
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
				: new THREE.MeshPhongMaterial({
						color: id === 'mars' ? 0xffffff : color,
						map: surface(id, invalidate),
						shininess: 12,
						specular: 0x484030
					});
		const mesh = new THREE.Mesh(sphere, material);
		if (id === 'saturn') {
			for (const [inner, outer, color] of [
				[1.22, 1.57, 0xe9cb91],
				[1.63, 1.83, 0xc39e64],
				[1.86, 1.91, 0xffe3a8]
			]) {
				const belt = new THREE.Mesh(
					new THREE.RingGeometry(inner, outer, 96),
					new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
				);
				belt.rotation.set(1.22, -0.32, 0);
				mesh.add(belt);
			}
		}
		scene.add(mesh);
		return { mesh, size, id, radius };
	});
	const axis = new THREE.Quaternion();
	const spin = new THREE.Euler();
	function draw(seconds: number, t: number, targets: Target[], skyPoints: SkyPoint[]) {
		const width = Math.min(1600, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
		if (width < 1) return;
		if (width !== canvas.width) renderer.setSize(width, width, false);

		const time = seconds + coastSeconds(t);
		spin.set(homeTilt(time), 0, 0);
		axis.setFromEuler(spin);
		const gather = phase(t, coast, 2300);
		sky.visible = gather < 1;
		sky.material.opacity = 0.62 * (1 - gather);
		if (sky.visible) {
			const star = new THREE.Vector3();
			for (let j = 0; j < 360; j++) {
				const a = (j * tau) / 360;
				const z = 2 * ((j * 0.618034) % 1) - 1;
				const r = Math.sqrt(1 - z * z);
				star.set(Math.cos(a) * r, Math.sin(a) * r, z)
					.multiplyScalar(380)
					.applyQuaternion(axis);

				const radius = j % 5 === 0 ? 399 : 411;
				dust.setXYZ(
					j,
					blend(star.x, radius * Math.cos(a), gather),
					blend(star.y, radius * Math.sin(a), gather),
					star.z * (1 - gather)
				);
			}
			dust.needsUpdate = true;
		}

		normal.copy(front).applyQuaternion(axis);
		planets.forEach(({ mesh, size, id, radius }) => {
			if (id !== 'earth') {
				const point = skyPoints.find((p) => p.id === id)!;
				const start = skyPosition(point.lon, radius, normal);
				mesh.position.set(start.x, start.y, start.z);
			}
			const target = targets.find((d) => d.id === id);
			let scale = size;
			if (id === 'earth') {
				// Spin about local north while keeping the axial tilt fixed in screen space.
				mesh.rotation.set(0.08, earthSpin(seconds, t), -0.28, 'ZXY');

				scale *= 1 - phase(t, 2300, 1550);
			} else if (target) {
				const flight = orbitFlight(mesh.position, target, t);
				mesh.position.set(flight.x, flight.y, flight.z);
				scale = blend(size, 8, flight.p) * (1 - pointFrame(t, target.index).opacity);
			} else if (targets.length) scale *= 1 - phase(t, 0, 1900);
			mesh.scale.setScalar(scale);
			mesh.visible = scale > 0.01;
			if (id === 'sun') {
				mesh.rotation.y = seconds * 0.26 + t * 0.0007;
				halo.position.copy(mesh.position);
				halo.scale.setScalar(scale * 5.3);
				glow.position.copy(mesh.position);
				glow.intensity = (9000 * scale) / size;
			}
		});
		renderer.render(scene, camera);
	}
	function dispose() {
		scene.traverse((obj) => {
			if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
				if (obj.material instanceof THREE.MeshPhongMaterial) obj.material.map?.dispose();
				obj.geometry.dispose();
				obj.material.dispose();
			}
		});
		haloTexture.dispose();
		renderer.dispose();
	}
	return { draw, dispose };
}
