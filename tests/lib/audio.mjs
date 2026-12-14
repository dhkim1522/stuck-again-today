// Test observation only. Chrome still runs the game's real WebAudio graph.
export function observeAudio() {
  const connections = new WeakMap();
  const values = new WeakMap();
  const ramps = new WeakMap();
  const noteBySource = new WeakMap();
  const busIds = new WeakMap();
  const notes = [];
  let nextBus = 0;
  const connect = AudioNode.prototype.connect;
  const setValue = AudioParam.prototype.setValueAtTime;
  const linearRamp = AudioParam.prototype.linearRampToValueAtTime;

  window.audioNotes = notes;
  AudioNode.prototype.connect = function (next, ...args) {
    connections.set(this, next);
    return connect.call(this, next, ...args);
  };
  AudioParam.prototype.setValueAtTime = function (value, time) {
    values.set(this, value);
    return setValue.call(this, value, time);
  };
  AudioParam.prototype.linearRampToValueAtTime = function (value, time) {
    ramps.set(this, { value, time });
    return linearRamp.call(this, value, time);
  };

  function observeSource(prototype) {
    const start = prototype.start;
    const stop = prototype.stop;
    prototype.start = function (...args) {
      const path = [];
      for (let node = connections.get(this); node && path.length < 10; node = connections.get(node)) path.push(node);
      const gains = path.filter(node => node instanceof GainNode);
      const filter = path.find(node => node instanceof BiquadFilterNode);
      const bus = gains[1];
      if (bus && !busIds.has(bus)) busIds.set(bus, ++nextBus);
      const note = {
        rate: this.frequency ? values.get(this.frequency) : undefined,
        to: this.frequency ? ramps.get(this.frequency)?.value : undefined,
        when: args[0],
        wave: this instanceof OscillatorNode ? this.type : 'noise',
        filter: filter ? [filter.type, values.get(filter.frequency) ?? filter.frequency.value] : undefined,
        kind: gains.length >= 3 ? 'music' : gains.length === 2 ? 'effect' : 'unlock',
        bus: busIds.get(bus),
        scene: document.querySelector('.weekend-race')?.dataset.phase ??
          (document.querySelector('.shift-scene[data-side-job=designatedDrive], .designated-drive-scene') ? 'drive' :
            document.querySelector('.side-job-completion[data-side-job=designatedDrive]') ? 'drive-receipt' : undefined),
        at: performance.now(),
        hidden: document.hidden,
        clock: this.context.currentTime,
      };
      window.observedAudioContext = this.context;
      notes.push(note);
      noteBySource.set(this, note);
      return start.apply(this, args);
    };
    prototype.stop = function (...args) {
      const note = noteBySource.get(this);
      if (note) note.until = args[0] ?? this.context.currentTime;
      return stop.apply(this, args);
    };
  }

  observeSource(OscillatorNode.prototype);
  observeSource(AudioBufferSourceNode.prototype);
}
