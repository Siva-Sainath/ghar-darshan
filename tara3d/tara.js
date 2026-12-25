// Tara as a live 3D character: she lip-syncs to any audio, blinks, breathes, emotes and gestures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const $ = s => document.querySelector(s);
const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
const key = new THREE.DirectionalLight(0xfff1e4, 2.2); key.position.set(1, 1.6, 2);
const rim = new THREE.DirectionalLight(0x6f9bff, 2.6); rim.position.set(-1.5, 1.8, -1.5);
scene.add(key, rim, new THREE.AmbientLight(0xbfc8ff, 0.7));

const loader = new GLTFLoader();
loader.register(parser => new VRMLoaderPlugin(parser));
const { userData: { vrm } } = await loader.loadAsync('models/sample.vrm');
VRMUtils.rotateVRM0(vrm);
vrm.scene.traverse(o => { o.frustumCulled = false; });
scene.add(vrm.scene);
const gazeTarget = new THREE.Object3D(); camera.add(gazeTarget); scene.add(camera);
if (vrm.lookAt) vrm.lookAt.target = gazeTarget;
vrm.update(0);
const headY = vrm.humanoid.getNormalizedBoneNode('head').getWorldPosition(new THREE.Vector3()).y;

// Frame her from the waist up, leaving room for the headline underneath.
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  const tall = camera.aspect < 0.8;
  camera.position.set(0, headY - (tall ? 0.22 : 0.17), tall ? 2.9 : 2.1);
  camera.lookAt(0, headY - (tall ? 0.26 : 0.19), 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// Each pose is a set of bone angles. Mirrored arms share one description: [forward, turn, down], elbow bend.
const arm = (side, [fwd, turn, down], bend, wrist = 0) => {
  const s = side === 'left' ? -1 : 1;
  return { [`${side}UpperArm`]: [fwd, turn * s, -down * s], [`${side}LowerArm`]: [0, bend * s, 0], [`${side}Hand`]: [0, 0, wrist * s] };
};
const POSES = {
  rest: { ...arm('left', [0, 0.2, -1.25], 0.55), ...arm('right', [0, 0.2, -1.25], 0.55) },
  explain: { ...arm('left', [0, 0.2, -1.25], 0.55), ...arm('right', [-0.25, 0.5, -1.05], 1.75, 0.25) },
  open: { ...arm('left', [-0.2, 0.35, -1.05], 1.45, 0.3), ...arm('right', [-0.2, 0.35, -1.05], 1.45, 0.3) },
  wow: { ...arm('left', [-0.45, 0.5, -0.8], 2.0, 0.2), ...arm('right', [-0.45, 0.5, -0.8], 2.0, 0.2) },
  wave: { ...arm('left', [0, 0.2, -1.25], 0.55), ...arm('right', [-0.2, 0.2, -0.35], 2.0) },
  soft: { ...arm('left', [-0.3, 0.8, -1.2], 1.5), ...arm('right', [-0.3, 0.8, -1.2], 1.5) },
};
const MOODS = { happy: { happy: 0.7 }, surprised: { surprised: 0.8 }, sad: { sad: 0.65 }, calm: { relaxed: 0.35 } };

const show = { pose: 'rest', mood: 'calm', talking: false };
let analyser, bins, wave, audioContext;

// Mouth shape from the sound itself, so it works for recordings and for lines generated live.
function mouth() {
  if (!show.talking || !analyser) return { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
  analyser.getByteTimeDomainData(wave); analyser.getByteFrequencyData(bins);
  const loud = Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / wave.length) * 6);
  let weighted = 0, total = 0;
  for (let i = 1; i < 100; i++) { weighted += i * bins[i]; total += bins[i]; }
  const bright = total ? weighted / total : 0;
  const shape = bright < 14 ? 'ou' : bright < 22 ? 'oh' : bright < 32 ? 'aa' : bright < 42 ? 'ee' : 'ih';
  return { aa: loud * 0.35, ih: 0, ou: 0, ee: 0, oh: 0, [shape]: loud };
}

const clock = new THREE.Clock(), weights = {};
const blend = (name, goal, speed, dt) => {
  weights[name] = THREE.MathUtils.damp(weights[name] ?? 0, goal, speed, dt);
  vrm.expressionManager.setValue(name, weights[name]);
};
let nextBlink = 1.5;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  for (const [bone, angles] of Object.entries(POSES[show.pose])) {
    const node = vrm.humanoid.getNormalizedBoneNode(bone);
    if (!node) continue;
    const beat = show.talking && /LowerArm/.test(bone) && angles[1] ? Math.sin(t * 3.1) * 0.07 : 0;
    ['x', 'y', 'z'].forEach((axis, i) => { node.rotation[axis] = THREE.MathUtils.damp(node.rotation[axis], angles[i] + (i === 1 ? beat : 0), 5, dt); });
  }
  const talk = show.talking ? 1 : 0.3;
  const bone = name => vrm.humanoid.getNormalizedBoneNode(name);
  bone('spine').rotation.set(Math.sin(t * 1.4) * 0.008, Math.sin(t * 0.45) * 0.05, 0);
  bone('chest').rotation.x = Math.sin(t * 1.9) * 0.014;
  bone('neck').rotation.set(Math.sin(t * 2.3) * 0.035 * talk, Math.sin(t * 0.8) * 0.07 * talk, 0);
  bone('head').rotation.set(show.mood === 'sad' ? 0.12 : Math.sin(t * 3.4) * 0.025 * talk, 0, Math.sin(t * 0.63) * 0.05 + (show.mood === 'happy' ? 0.04 : 0));

  if (t > nextBlink) { nextBlink = t + 2 + Math.random() * 3; }
  const blinking = nextBlink - t < 0.13;
  blend('blink', blinking ? 1 : 0, 30, dt);
  const mood = MOODS[show.mood];
  for (const name of ['happy', 'surprised', 'sad', 'relaxed']) blend(name, (mood[name] ?? 0) * (show.talking && name !== 'sad' ? 0.6 : 1), 5, dt);
  for (const [name, value] of Object.entries(mouth())) blend(name, value, 28, dt);

  vrm.update(dt);
  renderer.render(scene, camera);
});

function play(src) {
  audioContext ||= new AudioContext(); audioContext.resume();
  const audio = new Audio(src), source = audioContext.createMediaElementSource(audio);
  analyser = audioContext.createAnalyser(); analyser.fftSize = 1024;
  bins = new Uint8Array(analyser.frequencyBinCount); wave = new Uint8Array(analyser.fftSize);
  source.connect(analyser).connect(audioContext.destination);
  return new Promise(done => {
    const end = () => { show.talking = false; done(); };
    audio.onended = audio.onerror = end; show.talking = true; audio.play().catch(end);
  });
}
const pause = ms => new Promise(done => setTimeout(done, ms));

// A rundown: what she says, how she feels and what her hands do.
const stories = FAMILIES.raichand.STORIES, story = id => stories.find(s => s.id === id);
const RUNDOWN = [
  { id: 'auto', tag: 'Delhi · Rahul', photo: 'arrival', moods: ['surprised', 'happy'], poses: ['wow', 'explain'] },
  { id: 'marathon', tag: 'Delhi · Anjali', photo: 'marathon', moods: ['happy', 'happy'], poses: ['open', 'explain'] },
  { id: 'letters', tag: 'Delhi · Dadi', photo: 'letters', moods: ['calm', 'calm'], poses: ['soft', 'explain'] },
];
let run = 0;
async function broadcast() {
  const mine = ++run;
  show.pose = 'wave'; show.mood = 'happy'; await pause(1600);
  for (const item of RUNDOWN) {
    const s = story(item.id);
    if (!s || mine !== run) continue;
    $('#tag').textContent = item.tag; $('#head').textContent = s.en.head;
    $('#lower').hidden = false;
    $('#insetimg').src = `../photos/web/${item.photo}.jpg`;
    $('#insetimg').onload = () => { $('#inset').hidden = false; };
    $('#insetimg').onerror = () => { $('#inset').hidden = true; };
    for (let i = 0; i < 2 && mine === run; i++) {
      $('#line').textContent = s.en.lines[i];
      show.mood = item.moods[i]; show.pose = item.poses[i];
      await play(`../prototype/assets/audio/en-${item.id}-${i + 1}.mp3`);
      await pause(350);
    }
    show.pose = 'rest'; show.mood = 'calm'; await pause(900);
  }
}

$('#try').append(...[['Play the news', null], ['Happy', ['happy', 'open']], ['Surprised', ['surprised', 'wow']], ['Explaining', ['calm', 'explain']], ['Gentle', ['sad', 'soft']], ['Wave', ['happy', 'wave']]].map(([label, act]) => {
  const b = document.createElement('button'); b.textContent = label;
  b.onclick = () => { if (!act) return broadcast(); run++; [show.mood, show.pose] = act; };
  return b;
}));
$('#go').disabled = false; $('#go').textContent = 'Start the news';
$('#go').onclick = () => { $('#start').hidden = true; $('#try').hidden = false; document.documentElement.requestFullscreen?.().catch(() => {}); broadcast(); };
window.tara = show;
