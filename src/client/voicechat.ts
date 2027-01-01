// Live voice between seated players (WebRTC). The room only passes the connection messages.
let send: (m: object) => void = () => {};
let mic: MediaStream | null = null;
let btn: HTMLButtonElement | null = null;
const peers = new Map<number, { pc: RTCPeerConnection; audio: HTMLAudioElement }>();

const label = () => { if (btn) btn.textContent = mic ? '🎤 语音开' : '🔇 语音关'; };
const signal = (to: number, d: object) => send({ t: 'rtc', to, d });

function drop(seat: number) {
  const p = peers.get(seat);
  if (p) { p.pc.close(); p.audio.remove(); peers.delete(seat); }
}
function peer(seat: number) {
  drop(seat);
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] });
  const audio = document.createElement('audio');
  audio.autoplay = true;
  document.body.appendChild(audio);
  mic!.getTracks().forEach((tr) => pc.addTrack(tr, mic!));
  pc.ontrack = (e) => { audio.srcObject = e.streams[0]; void audio.play().catch(() => {}); };
  peers.set(seat, { pc, audio });
  return pc;
}
// wait until the network addresses are collected, so one message carries everything
const gathered = (pc: RTCPeerConnection) => new Promise<void>((done) => {
  if (pc.iceGatheringState === 'complete') return done();
  pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') done(); });
  setTimeout(done, 3000);
});

// iOS only: the audio session must allow recording while the mic is on
const session = (type: string) => { try { const a = (navigator as any).audioSession; if (a) a.type = type; } catch { /* older iOS */ } };

async function toggle() {
  if (mic) {
    signal(-1, { kind: 'leave' });
    [...peers.keys()].forEach(drop);
    mic.getTracks().forEach((tr) => tr.stop());
    mic = null;
    session('playback');
  } else {
    session('play-and-record');
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
        catch (e) { alert('Mic error: ' + (e as Error).name + ' - ' + (e as Error).message); session('playback'); return; }
    signal(-1, { kind: 'join' });
  }
  label();
}

export async function onRtc(m: { from: number; d: { kind: string; sdp?: string } }) {
  if (m.d.kind === 'leave') return drop(m.from);
  if (!mic) return;
  if (m.d.kind === 'join') {
    const pc = peer(m.from);
    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc);
    signal(m.from, { kind: 'offer', sdp: pc.localDescription!.sdp });
  } else if (m.d.kind === 'offer') {
    const pc = peer(m.from);
    await pc.setRemoteDescription({ type: 'offer', sdp: m.d.sdp! });
    await pc.setLocalDescription(await pc.createAnswer());
    await gathered(pc);
    signal(m.from, { kind: 'answer', sdp: pc.localDescription!.sdp });
  } else if (m.d.kind === 'answer') {
    await peers.get(m.from)?.pc.setRemoteDescription({ type: 'answer', sdp: m.d.sdp! });
  }
}

export function initVoice(sender: (m: object) => void) {
  send = sender;
  if (btn) return;
  btn = document.createElement('button');
  btn.type = 'button';
  btn.style.cssText = 'position:fixed;left:8px;top:45%;z-index:60;padding:8px 10px;border-radius:20px;border:1px solid #fff8;background:#000a;color:#fff;font-size:14px';
  btn.onclick = () => void toggle();
  document.body.appendChild(btn);
  label();
}
