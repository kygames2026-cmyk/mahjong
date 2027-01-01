// Live voice between seated players (WebRTC). Speaker is on by default, mic is off by default.
type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement };
let send: (m: object) => void = () => {};
let mic: MediaStream | null = null;
let speaker = true;
let room = '';
let me = -1;
let bar: HTMLDivElement | null = null;
let micBtn: HTMLButtonElement;
let spkBtn: HTMLButtonElement;
const peers = new Map<number, Peer>();

const signal = (to: number, d: object) => send({ t: 'rtc', to, d });
const track = () => mic?.getAudioTracks()[0] ?? null;
// iOS only: the audio session must allow recording while the mic is on
const session = (type: string) => { try { const a = (navigator as any).audioSession; if (a) a.type = type; } catch { /* older iOS */ } };
const label = () => {
  micBtn.textContent = mic ? '🎤 麦克风开' : '🎤 麦克风关';
  spkBtn.textContent = speaker ? '🔊 喇叭开' : '🔈 喇叭关';
  micBtn.style.background = mic ? '#1a7f37' : '#000a';
};
const playAll = () => peers.forEach((p) => { void p.audio.play().catch(() => {}); });

function drop(seat: number) {
  const p = peers.get(seat);
  if (p) { peers.delete(seat); p.pc.close(); p.audio.remove(); }
}
function peer(seat: number) {
  drop(seat);
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] });
  const audio = document.createElement('audio');
  audio.autoplay = true;
  audio.muted = !speaker;
  document.body.appendChild(audio);
  pc.ontrack = (e) => { audio.srcObject = e.streams[0] ?? new MediaStream([e.track]); playAll(); };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { drop(seat); signal(seat, { kind: 'join' }); } };
  peers.set(seat, { pc, audio });
  return pc;
}
const gathered = (pc: RTCPeerConnection) => new Promise<void>((done) => {
  if (pc.iceGatheringState === 'complete') return done();
  pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') done(); });
  setTimeout(done, 3000);
});

async function handle(m: { from: number; d: { kind: string; sdp?: string } }) {
  if (me < 0) return;
  if (m.d.kind === 'leave') return drop(m.from);
  if (m.d.kind === 'join') {
    const pc = peer(m.from);
    const tx = pc.addTransceiver('audio', { direction: 'sendrecv' });
    await tx.sender.replaceTrack(track());
    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc);
    signal(m.from, { kind: 'offer', sdp: pc.localDescription!.sdp });
  } else if (m.d.kind === 'offer') {
    // both sides offered at once: the lower seat's offer wins
    if (peers.get(m.from)?.pc.signalingState === 'have-local-offer' && me < m.from) return;
    const pc = peer(m.from);
    await pc.setRemoteDescription({ type: 'offer', sdp: m.d.sdp! });
    const tx = pc.getTransceivers()[0];
    tx.direction = 'sendrecv';
    await tx.sender.replaceTrack(track());
    await pc.setLocalDescription(await pc.createAnswer());
    await gathered(pc);
    signal(m.from, { kind: 'answer', sdp: pc.localDescription!.sdp });
  } else if (m.d.kind === 'answer') {
    const pc = peers.get(m.from)?.pc;
    if (pc?.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: m.d.sdp! });
  }
}
export function onRtc(m: { from: number; d: { kind: string; sdp?: string } }) {
  void handle(m).catch((e) => console.warn('voice', e));
}

const setTracks = () => peers.forEach((p) => { void p.pc.getTransceivers()[0]?.sender.replaceTrack(track()); });
function micOff() {
  mic?.getTracks().forEach((t) => t.stop());
  mic = null;
  setTracks();
  session('playback');
}
async function toggleMic() {
  if (mic) micOff();
  else {
    session('play-and-record');
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { alert('Mic error: ' + (e as Error).name + ' - ' + (e as Error).message); session('playback'); return; }
    setTracks();
  }
  label();
  playAll();
}

function buttons() {
  const make = (click: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'padding:8px 10px;border-radius:20px;border:1px solid #fff8;background:#000a;color:#fff;font-size:14px';
    b.onclick = click;
    bar!.appendChild(b);
    return b;
  };
  bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:8px;top:42%;z-index:60;display:flex;flex-direction:column;gap:6px';
  spkBtn = make(() => { speaker = !speaker; peers.forEach((p) => { p.audio.muted = !speaker; }); label(); playAll(); });
  micBtn = make(() => void toggleMic());
  document.body.appendChild(bar);
  // iPhone and iPad may block sound until the screen is tapped
  document.addEventListener('click', playAll, true);
}

export function leaveVoice() {
  if (me >= 0) signal(-1, { kind: 'leave' });
  [...peers.keys()].forEach(drop);
  if (mic) micOff();
  me = -1;
  room = '';
  if (bar) { bar.style.display = 'none'; label(); }
}

export function initVoice(sender: (m: object) => void, code: string, seat: number) {
  send = sender;
  if (code === room && seat === me) return;
  if (me >= 0) leaveVoice();
  room = code;
  me = seat;
  if (!bar) buttons();
  bar!.style.display = seat >= 0 ? 'flex' : 'none';
  label();
  if (seat >= 0) signal(-1, { kind: 'join' });
}
