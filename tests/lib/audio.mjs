// Test observation only. Chrome still runs the game's real WebAudio graph.
export function observeAudio() {
  const connections = new WeakMap();
  const values = new WeakMap();
  const notes = [];
  const noteBySource = new WeakMap();
  const connect = AudioNode.prototype.connect;
  const setValue = AudioParam.prototype.setValueAtTime;
  const start = OscillatorNode.prototype.start;
  const stop = OscillatorNode.prototype.stop;

  window.audioNotes = notes;
  AudioNode.prototype.connect = function (next, ...args) {
    connections.set(this, next);
    return connect.call(this, next, ...args);
  };
  AudioParam.prototype.setValueAtTime = function (value, time) {
    values.set(this, value);
    return setValue.call(this, value, time);
  };
  OscillatorNode.prototype.start = function (...args) {
    let length = 0;
    for (let node = connections.get(this); node && length < 10; node = connections.get(node)) length++;
    const note = {
      rate: values.get(this.frequency),
      when: args[0],
      wave: this.type,
      kind: length > 3 ? 'music' : 'effect',
      scene: document.querySelector('.weekend-race')?.dataset.phase ??
        (document.querySelector('.designated-drive-scene') ? 'drive' :
          document.querySelector('.designated-drive-result') ? 'drive-receipt' : undefined),
      hidden: document.hidden,
      clock: this.context.currentTime,
    };
    window.observedAudioContext = this.context;
    notes.push(note);
    noteBySource.set(this, note);
    return start.apply(this, args);
  };
  OscillatorNode.prototype.stop = function (at) {
    const note = noteBySource.get(this);
    if (note) note.until = at ?? this.context.currentTime;
    return stop.call(this, at);
  };
}
