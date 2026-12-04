import { VocalSettings } from '../types/karaoke'

/**
 * Web Audio API vocal processing & recording engine for KTV Studio.
 * Handles microphone input, Echo (Delay + Lowpass Feedback), Studio Reverb (Convolver),
 * real-time VU metering, local music mixing, and MediaRecorder WebM capture.
 */
class VocalEngine {
  private ctx: AudioContext | null = null
  private micStream: MediaStream | null = null
  private micSource: MediaStreamAudioSourceNode | null = null

  // Vocal DSP Nodes
  private micGain: GainNode | null = null
  private dryGain: GainNode | null = null
  private echoDelay: DelayNode | null = null
  private echoFeedback: GainNode | null = null
  private echoFilter: BiquadFilterNode | null = null
  private echoWet: GainNode | null = null
  private reverbConvolver: ConvolverNode | null = null
  private reverbWet: GainNode | null = null
  private vocalBus: GainNode | null = null
  private monitorGain: GainNode | null = null
  private vocalAnalyser: AnalyserNode | null = null

  // Backing Music Nodes
  private musicGain: GainNode | null = null
  private connectedAudioEl: HTMLAudioElement | null = null
  private musicSource: MediaElementAudioSourceNode | null = null
  private musicAnalyser: AnalyserNode | null = null

  // Recording Destination
  private recordDest: MediaStreamAudioDestinationNode | null = null
  private mediaRecorder: MediaRecorder | null = null
  private recordedChunks: Blob[] = []
  private recordStartTime = 0

  // Demo Synth Scheduler
  private demoTimer: number | null = null
  private demoGain: GainNode | null = null
  private demoStep = 0

  private settings: VocalSettings = {
    micEnabled: false,
    monitorEnabled: false,
    selectedMicId: '',
    micVolume: 1.0,
    musicVolume: 0.8,
    echoAmount: 0.35,
    echoDelayMs: 240,
    reverbAmount: 0.3
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
      this.setupGraph(this.ctx)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private createImpulseResponse(ctx: AudioContext, duration = 2.1, decay = 2.6): AudioBuffer {
    const sampleRate = ctx.sampleRate
    const length = Math.floor(sampleRate * duration)
    const impulse = ctx.createBuffer(2, length, sampleRate)

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay)
        data[i] = (Math.random() * 2 - 1) * env
      }
    }
    return impulse
  }

  private setupGraph(ctx: AudioContext): void {
    this.micGain = ctx.createGain()
    this.dryGain = ctx.createGain()

    // Echo branch
    this.echoDelay = ctx.createDelay(1.0)
    this.echoDelay.delayTime.value = this.settings.echoDelayMs / 1000
    this.echoFeedback = ctx.createGain()
    this.echoFeedback.gain.value = 0.36
    this.echoFilter = ctx.createBiquadFilter()
    this.echoFilter.type = 'lowpass'
    this.echoFilter.frequency.value = 2800
    this.echoWet = ctx.createGain()

    // Reverb branch
    this.reverbConvolver = ctx.createConvolver()
    this.reverbConvolver.buffer = this.createImpulseResponse(ctx)
    this.reverbWet = ctx.createGain()

    // Vocal bus & monitor
    this.vocalBus = ctx.createGain()
    this.monitorGain = ctx.createGain()
    this.vocalAnalyser = ctx.createAnalyser()
    this.vocalAnalyser.fftSize = 256
    this.vocalAnalyser.smoothingTimeConstant = 0.78

    // Music bus
    this.musicGain = ctx.createGain()
    this.musicAnalyser = ctx.createAnalyser()
    this.musicAnalyser.fftSize = 256
    this.musicAnalyser.smoothingTimeConstant = 0.8

    // Demo synth bus
    this.demoGain = ctx.createGain()
    this.demoGain.gain.value = 0.35

    // Recording mix bus
    this.recordDest = ctx.createMediaStreamDestination()

    // Wire Vocal Dry
    this.micGain.connect(this.dryGain)
    this.dryGain.connect(this.vocalBus)

    // Wire Vocal Echo Loop
    this.micGain.connect(this.echoDelay)
    this.echoDelay.connect(this.echoFilter)
    this.echoFilter.connect(this.echoFeedback)
    this.echoFeedback.connect(this.echoDelay)
    this.echoFilter.connect(this.echoWet)
    this.echoWet.connect(this.vocalBus)

    // Wire Vocal Reverb
    this.micGain.connect(this.reverbConvolver)
    this.reverbConvolver.connect(this.reverbWet)
    this.reverbWet.connect(this.vocalBus)

    // Vocal outputs
    this.vocalBus.connect(this.vocalAnalyser)
    this.vocalBus.connect(this.monitorGain)
    this.monitorGain.connect(ctx.destination)
    this.vocalBus.connect(this.recordDest)

    // Music outputs
    this.musicGain.connect(this.musicAnalyser)
    this.musicGain.connect(ctx.destination)
    this.musicGain.connect(this.recordDest)

    // Demo synth outputs -> Music bus
    this.demoGain.connect(this.musicGain)

    this.applySettings(this.settings)
  }

  public async listMicrophones(): Promise<MediaDeviceInfo[]> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      return devices.filter((d) => d.kind === 'audioinput')
    } catch {
      return []
    }
  }

  public async enableMic(deviceId?: string): Promise<boolean> {
    const ctx = this.ensureContext()
    this.disableMic()

    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: false,
          noiseSuppression: true,
          autoGainControl: false
        }
      }
      this.micStream = await navigator.mediaDevices.getUserMedia(constraints)
      this.micSource = ctx.createMediaStreamSource(this.micStream)
      if (this.micGain) {
        this.micSource.connect(this.micGain)
      }
      this.settings.micEnabled = true
      if (deviceId) this.settings.selectedMicId = deviceId
      return true
    } catch (err) {
      console.error('Failed to enable microphone:', err)
      this.settings.micEnabled = false
      return false
    }
  }

  public disableMic(): void {
    if (this.micSource) {
      try {
        this.micSource.disconnect()
      } catch {
        // ignore
      }
      this.micSource = null
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop())
      this.micStream = null
    }
    this.settings.micEnabled = false
  }

  public applySettings(next: VocalSettings): void {
    this.settings = { ...next }
    if (!this.ctx) return
    const now = this.ctx.currentTime

    this.micGain?.gain.setTargetAtTime(next.micVolume, now, 0.02)
    this.dryGain?.gain.setTargetAtTime(1.0, now, 0.02)
    this.echoDelay?.delayTime.setTargetAtTime(next.echoDelayMs / 1000, now, 0.03)
    this.echoWet?.gain.setTargetAtTime(next.echoAmount * 0.75, now, 0.02)
    this.echoFeedback?.gain.setTargetAtTime(0.15 + next.echoAmount * 0.42, now, 0.02)
    this.reverbWet?.gain.setTargetAtTime(next.reverbAmount * 0.85, now, 0.02)
    this.monitorGain?.gain.setTargetAtTime(next.monitorEnabled ? 1.0 : 0.0, now, 0.02)
    this.musicGain?.gain.setTargetAtTime(next.musicVolume, now, 0.02)
  }

  public connectAudioElement(audioEl: HTMLAudioElement): void {
    if (this.connectedAudioEl === audioEl) return
    const ctx = this.ensureContext()
    if (this.musicSource) {
      try {
        this.musicSource.disconnect()
      } catch {
        // ignore
      }
    }
    this.connectedAudioEl = audioEl
    this.musicSource = ctx.createMediaElementSource(audioEl)
    if (this.musicGain) {
      this.musicSource.connect(this.musicGain)
    }
  }

  /**
   * Gentle acoustic-electric piano chord backing for built-in offline LRC demo tracks
   */
  public startDemoBacking(bpm = 84): void {
    const ctx = this.ensureContext()
    this.stopDemoBacking()
    this.demoStep = 0

    // Warm ballad progression: Cmaj7 - Am7 - Fmaj7 - G6
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63]
    ]

    const beatMs = (60 / bpm) * 1000

    const triggerBeat = (): void => {
      if (!this.ctx || !this.demoGain) return
      const now = this.ctx.currentTime
      const chordIdx = Math.floor(this.demoStep / 4) % chords.length
      const beatInBar = this.demoStep % 4
      const notes = chords[chordIdx]

      if (beatInBar === 0) {
        // Warm pad chord
        notes.forEach((freq) => {
          if (!this.ctx || !this.demoGain) return
          const osc = this.ctx.createOscillator()
          const env = this.ctx.createGain()
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(freq, now)
          env.gain.setValueAtTime(0.0001, now)
          env.gain.exponentialRampToValueAtTime(0.11, now + 0.08)
          env.gain.exponentialRampToValueAtTime(0.0001, now + (beatMs * 3.8) / 1000)
          osc.connect(env)
          env.connect(this.demoGain)
          osc.start(now)
          osc.stop(now + (beatMs * 3.9) / 1000)
        })
      } else {
        // Soft arpeggio note
        const freq = notes[beatInBar % notes.length] * 2
        const osc = ctx.createOscillator()
        const env = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        env.gain.setValueAtTime(0.0001, now)
        env.gain.exponentialRampToValueAtTime(0.06, now + 0.03)
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55)
        osc.connect(env)
        env.connect(this.demoGain)
        osc.start(now)
        osc.stop(now + 0.6)
      }

      this.demoStep++
    }

    triggerBeat()
    this.demoTimer = window.setInterval(triggerBeat, beatMs)
  }

  public stopDemoBacking(): void {
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer)
      this.demoTimer = null
    }
  }

  public getLevels(): { micLevel: number; musicLevel: number; spectrum: Uint8Array } {
    const empty = new Uint8Array(32)
    if (!this.vocalAnalyser || !this.musicAnalyser) {
      return { micLevel: 0, musicLevel: 0, spectrum: empty }
    }

    const vData = new Uint8Array(this.vocalAnalyser.frequencyBinCount)
    this.vocalAnalyser.getByteFrequencyData(vData)
    let vSum = 0
    for (let i = 0; i < vData.length; i++) vSum += vData[i]
    const micLevel = Math.min(1, (vSum / vData.length / 255) * 2.2)

    const mData = new Uint8Array(this.musicAnalyser.frequencyBinCount)
    this.musicAnalyser.getByteFrequencyData(mData)
    let mSum = 0
    for (let i = 0; i < mData.length; i++) mSum += mData[i]
    const musicLevel = Math.min(1, (mSum / mData.length / 255) * 2.0)

    const spectrum = new Uint8Array(32)
    for (let i = 0; i < 32; i++) {
      spectrum[i] = Math.min(255, Math.max(vData[i] || 0, mData[i] || 0))
    }

    return { micLevel, musicLevel, spectrum }
  }

  public startRecording(): boolean {
    this.ensureContext()
    if (!this.recordDest) return false
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') return true

    this.recordedChunks = []
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm'

    this.mediaRecorder = new MediaRecorder(this.recordDest.stream, { mimeType })
    this.mediaRecorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) this.recordedChunks.push(ev.data)
    }
    this.recordStartTime = Date.now()
    this.mediaRecorder.start(250)
    return true
  }

  public stopRecording(): Promise<{ buffer: Uint8Array; durationSec: number } | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        resolve(null)
        return
      }
      const durationSec = Math.max(1, (Date.now() - this.recordStartTime) / 1000)
      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm' })
        const ab = await blob.arrayBuffer()
        this.recordedChunks = []
        resolve({ buffer: new Uint8Array(ab), durationSec })
      }
      this.mediaRecorder.stop()
    })
  }
}

export const vocalEngine = new VocalEngine()
