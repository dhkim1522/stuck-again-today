// Run inside the fixture document so beginChapter generates the same market and life events.
export async function withChapterFixtureSeed(createFixture) {
  const getRandomValues = crypto.getRandomValues;
  crypto.getRandomValues = target => {
    if (!(target instanceof Uint8Array) || target.length !== 16) return getRandomValues.call(crypto, target);
    target.set([1, 35, 69, 103, 137, 171, 205, 239, 1, 35, 69, 103, 137, 171, 205, 239]);
    return target;
  };
  try {
    return await createFixture();
  } finally {
    crypto.getRandomValues = getRandomValues;
  }
}
