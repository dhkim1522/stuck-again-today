// Runs in the isolated fixture document, which serves the engine imports.
export async function seedDesignatedDriver(database, options, writeSlot) {
  const [{ lifeMarkets }, { HOLIDAYS }, { openChapterMarket }, { createChapterProgress },
    { newGame, playState }, { sync, conditionsFor }, { weekday }, { chapterDeadline, LIFE_AGES }, { completeDesignatedDrive }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/holidays.ts'), import('/src/engine/chapterMarket.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/calendar.ts'), import('/src/engine/chapterLife.ts'), import('/src/engine/designatedDriver.ts'),
  ]);
  const chapter = options.chapter ?? 1;
  const market = lifeMarkets[chapter - 1];
  const { world } = openChapterMarket(market, HOLIDAYS);
  const game = newGame('대리운전 검수', market.entryDate, world);
  const cutoff = chapterDeadline(world.calendar, game.account.startDay);
  const age = LIFE_AGES[chapter - 1];
  game.account.lifeEventAge = age;
  game.account.lifeEventDays = cutoff.day - game.account.startDay + 1;
  game.account.retired = chapter === 5;
  const minute = options.minute ?? 20 * 60;
  const weather = day => conditionsFor(game.account, world, { day, minute }).weather;
  let day = game.account.startDay;
  if (options.lastDay) day = cutoff.day;
  else if (!options.firstDay) {
    day++;
    if (options.weather === undefined) {
      while (weekday(world.calendar.epochDayOf(day)) !== 5 || !['rain', 'clear'].includes(weather(day))) day++;
    } else {
      while (weather(day) !== options.weather) day++;
    }
  } else game.firstDayPhase = 'settle';
  const at = { day, minute };
  sync(game.account, world, at);
  const start = createChapterProgress(options.runId, { market, age, target: 0 }, game.account);
  game.clock = { game: at, real: Date.now(), speed: options.speed ?? 1, msPerMinute: 1000 };
  const cash = game.account.cash;
  if (options.legacy) {
    const old = completeDesignatedDrive(game.account, at, cutoff);
    game.designatedDrive = at;
    game.clock.game = old.to;
    game.clock.real += 2_500;
    sync(game.account, world, old.to);
  }
  game.lastSeen = { at, total: game.account.cash };
  game.seen.push(...game.account.days.filter(rec => !options.showSettlement || rec.day < day).map(rec => 'settle:' + rec.day));
  const facts = options.appointment ? [{
    id: 'blind-date-offer-yes', storyId: 'blind-date', kind: 'choice', chapter, age,
    date: world.calendar.dateOf(day - 3), text: '소개팅을 하기로 했다.',
  }] : [];
  const history = lifeMarkets.slice(0, chapter - 1).map((previous, index) => {
    const opened = openChapterMarket(previous, HOLIDAYS);
    const at = chapterDeadline(opened.world.calendar, opened.entryDay);
    const cash = start.startCash;
    return {
      chapter: index + 1, age: LIFE_AGES[index], market: previous, startCash: cash, target: 0,
      date: opened.world.calendar.dateOf(at.day), reason: 'deadline', annual: true,
      quote: { at, target: 0, cashBefore: cash, cashAfter: cash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 },
    };
  });
  await writeSlot(database, { ...start, chapter, history, revision: 3 * history.length, account: game.account, facts, play: playState(game) });
  return { day, minute, cash, weather: weather(day), rain: weather(day) === 'rain' };
}
