import * as THREE from 'three';
import earthMap from './earth.jpg';
import cloudMap from './clouds.jpg';

// NASA Earth Observatory, Blue Marble (2002), Reto Stöckli and Robert Simmon.
// land_ocean_ice_2048.jpg and cloud_combined_2048.jpg, resized for the wheel.
// https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/
export function earthMaterial(invalidate: () => void) {
	const loader = new THREE.TextureLoader();
	const surface = loader.load(earthMap, invalidate);
	surface.colorSpace = THREE.SRGBColorSpace;
	const clouds = loader.load(cloudMap, invalidate);
	clouds.wrapS = surface.wrapS = THREE.RepeatWrapping;
	const material = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		uniforms: {
			opacity: { value: 1 },
			surface: { value: surface },
			clouds: { value: clouds },
			drift: { value: 0 }
		},
		vertexShader: `
 varying vec2 coord;
 varying vec3 facing;
 void main(){
   coord=uv;
   facing=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
		fragmentShader: `
 uniform sampler2D surface;
 uniform sampler2D clouds;
 uniform float drift;
 uniform float opacity;
 varying vec2 coord;
 varying vec3 facing;
 void main(){
   vec3 n=normalize(facing);
   vec3 light=normalize(vec3(-.48,.58,.72));
   float daylight=smoothstep(-.35,1.,dot(n,light));
   vec3 land=texture2D(surface,coord).rgb;
   float sea=smoothstep(.005,.045,land.b-land.r);
   vec3 color=mix(land*1.25,land+vec3(.005,.05,.19),sea);
   vec2 sky=coord+vec2(drift,0.);
   float cover=texture2D(clouds,sky).r;
   float shadow=texture2D(clouds,sky+vec2(-.003,.004)).r;
   color*=1.-.45*shadow;
   float glint=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),44.);
   color+=sea*glint*vec3(.25,.38,.52);
   color=mix(color,vec3(.95,.98,1.),smoothstep(.06,.84,cover));
   color*=.16+1.05*daylight;
   float rim=pow(1.-clamp(n.z,0.,1.),2.6);
   color+=vec3(.13,.48,1.)*rim*(.42+daylight);
   gl_FragColor=vec4(color,opacity);
   #include <colorspace_fragment>
 }`
	});
	material.addEventListener('dispose', () => {
		surface.dispose();
		clouds.dispose();
	});
	return material;
}
