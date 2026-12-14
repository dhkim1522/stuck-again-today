import assert from 'node:assert/strict';

export const effects = {
  notebookOpen: { kind: 'effect', rate: 290 },
  lifeTab: { kind: 'effect', rate: 730 },
  shopClose: { kind: 'effect', rate: 180, to: 65 },
  savingPlan: { kind: 'effect', rate: 988 },
  driveStart: { kind: 'effect', wave: 'triangle', rate: 112, to: 174 },
  driveRain: { kind: 'effect', wave: 'noise', filter: ['lowpass', 1350] },
  raceCrowd: { kind: 'effect', wave: 'triangle', rate: 339, to: 310 },
  gallop: { kind: 'effect', wave: 'triangle', rate: 158, to: 71 },
  raceFinish: { kind: 'effect', wave: 'triangle', rate: 587 },
  hanger: { kind: 'effect', wave: 'triangle', rate: 1396 },
  fitting: { kind: 'effect', wave: 'triangle', rate: 440 },
  shopPaid: { kind: 'effect', wave: 'triangle', rate: 622 },
};

export const raceMusic = { kind: 'music', wave: 'square', rate: 587.33, tolerance: 1.05 };
export const shopMusic = { kind: 'music', wave: 'triangle', rate: 523.25, tolerance: 0.95 };
export const musicOscillators = { kind: 'music', wave: ['sine', 'triangle', 'square'] };

function matchingNotes(signature, start, played) {
  const { rate, tolerance = 0, wave, filter, ...fields } = signature;
  const now = window.observedAudioContext?.currentTime ?? 0;
  return audioNotes.slice(start).filter(note =>
    Object.entries(fields).every(([key, value]) => note[key] === value) &&
    (rate === undefined || Math.abs(rate - note.rate) <= tolerance) &&
    (!wave || (Array.isArray(wave) ? wave.includes(note.wave) : note.wave === wave)) &&
    (!filter || filter.every((value, index) => value === note.filter?.[index])) &&
    (!played || (!note.hidden && note.when <= now && note.until > note.when)));
}

export function placeAudio(browser, waitFor) {
  const expression = (signature, from, played) =>
    `(${matchingNotes})(${JSON.stringify(signature)}, ${from}, ${played})`;
  return {
    mark: () => browser.eval('audioNotes.length'),
    notes: (signature, from = 0) => browser.eval(expression(signature, from, false)),
    async hear(signature, from, label, count = 1) {
      const matches = expression(signature, from, true);
      const notes = await waitFor(`(() => {
        const notes = ${matches};
        return notes.length >= ${count} && notes;
      })()`, label);
      assert.ok(notes.every(note => note.bus > 0), label);
      return notes;
    },
    async count(signature, from, expected, label) {
      assert.equal((await browser.eval(expression(signature, from, false))).length, expected, label);
    },
  };
}
