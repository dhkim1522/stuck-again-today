// These functions run in the isolated Chrome document. The source page supplies the engine imports.
export async function recoverySlot(value) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open('stuck-again-today-chapters', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('progress');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('progress', value ? 'readwrite' : 'readonly');
      const store = tx.objectStore('progress');
      const request = value ? store.put(value, 'current') : store.get('current');
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function recoveryFixtures(real) {
  const [{ recoveryLifeMarkets, isRecoveryLifeMarket }, { RECOVERY }, { TIME }, { openChapterMarket },
    { chapterDeadline, LIFE_AGES }, { createChapterProgress, isChapterProgress },
    { newGame, playState }, { buy, CHAPTER_TRADE_RULES, portfolio, priceOf, sync }, { confirmRecoveryClose }, { weekday }, { retirementBudget }] = await Promise.all([
    import('/src/data/lifeMarkets.ts'), import('/src/data/recovery.ts'), import('/src/data/time.ts'),
    import('/src/engine/chapterMarket.ts'), import('/src/engine/chapterLife.ts'),
    import('/src/engine/chapterProgress.ts'), import('/src/ui/game.ts'), import('/src/engine/player.ts'),
    import('/src/engine/recovery.ts'), import('/src/engine/calendar.ts'), import('/src/ui/budget.ts'),
  ]);
  const cash = 5_000_000;
  const history = recoveryLifeMarkets.map((market, index) => {
    const { world, entryDay } = openChapterMarket(market);
    const at = chapterDeadline(world.calendar, entryDay);
    return {
      chapter: index + 1, age: LIFE_AGES[index], market, startCash: cash, target: 0,
      date: world.calendar.dateOf(at.day), reason: 'deadline', annual: true,
      quote: { at, target: 0, cashBefore: cash, cashAfter: cash, proceeds: 0, repaid: 0, realized: 0, sales: [] },
      choice: { id: 'keep', cost: 0 },
    };
  });

  function setup(chapter) {
    const market = recoveryLifeMarkets[chapter - 1];
    if (!isRecoveryLifeMarket(market)) throw new Error('새 재기 시장이 필요함');
    const { world } = openChapterMarket(market);
    const game = newGame('재기 검수', market.entryDate, world);
    const account = game.account;
    const age = LIFE_AGES[chapter - 1];
    account.cash = account.base = cash;
    account.lifeEventAge = age;
    account.lifeEventDays = chapterDeadline(world.calendar, account.startDay).day - account.startDay + 1;
    account.retired = age === 67;
    const progress = createChapterProgress('recovery-browser-' + age, { market, age, target: 0 }, account);
    const past = history.slice(0, chapter - 1);
    const stock = world.stocks[0].id;
    const orderAt = { day: account.startDay, minute: TIME.regularOpen };
    if (!buy(account, world, orderAt, stock, 2, 'cash', CHAPTER_TRADE_RULES).ok) throw new Error('검수용 보유 주식 마련 실패');

    function snapshot(at, marker, balanceAccount = account) {
      const assets = portfolio(balanceAccount, world, at);
      game.clock = { game: at, real, speed: 1, msPerMinute: TIME.chapterMsPerGameMinuteAt1x };
      game.lastSeen = { at, total: assets.total };
      game.seen = [
        ...balanceAccount.days.filter(day => day.day < at.day).map(day => 'settle:' + day.day),
        ...balanceAccount.cards.flatMap(card => ['card:' + card.key, 'alert:' + card.key]),
        ...world.day(at.day).news.map(item => item.id),
      ];
      const value = structuredClone({
        ...progress, runId: progress.runId + '-' + marker, chapter, revision: past.length * 3,
        history: past, account: balanceAccount, facts: [], play: playState(game),
      });
      if (!isChapterProgress(value)) throw new Error('2.0 저장 검증 실패: ' + marker);
      return value;
    }

    return { world, account, stock, snapshot };
  }

  const older = setup(4);
  const at55 = { day: older.account.startDay + 1, minute: 13 * 60 };
  sync(older.account, older.world, at55);
  const assets = portfolio(older.account, older.world, at55);
  const plan = older.snapshot(at55, 'plan');

  const elder = setup(5);
  const { world, account, stock } = elder;
  let first = account.startDay + 1;
  while (weekday(world.calendar.epochDayOf(first + RECOVERY.graceCloses)) !== 2 ||
    weekday(world.calendar.epochDayOf(first + RECOVERY.graceCloses + 1)) !== 3 ||
    weekday(world.calendar.epochDayOf(first + RECOVERY.graceCloses + 2)) !== 4) first++;
  const close = day => ({ day, minute: TIME.afterClose });
  account.cash -= 9_000_000;
  sync(account, world, close(first));
  const grace = elder.snapshot(close(first), 'grace');
  for (let offset = 0; offset < RECOVERY.graceCloses; offset++) {
    const at = close(first + offset);
    sync(account, world, at);
    if (!confirmRecoveryClose(account, world, at)) throw new Error('유예 결산 생성 실패: ' + offset);
  }
  const last = close(first + RECOVERY.graceCloses);
  const small = structuredClone(account);
  sync(account, world, last);
  if (account.recovery.remaining !== 1) throw new Error('마지막 유예 거래일이 필요함');
  const preview = elder.snapshot(last, 'preview');
  const before = -account.cash;
  const liquidated = world.day(last.day).stocks[stock].close * account.holdings[stock].qty;
  const adjusted = Math.floor((before - liquidated) / RECOVERY.adjustmentDivisor);
  const remaining = before - liquidated - adjusted;
  // Keep the confirmed grace history and vary the cash entering its final close.
  // Later repayment and the first purchase are both performed through the game.
  const smallRemaining = 15_000;
  const smallBefore = liquidated + smallRemaining * RECOVERY.adjustmentDivisor;
  small.cash += -smallBefore - account.cash;
  sync(small, world, last);
  if (small.cash !== -smallBefore) throw new Error('검수용 소액 미납 잔액이 다름');
  const smallPreview = elder.snapshot(last, 'small-preview', small);
  const buyAt = { day: last.day + 2, minute: TIME.regularOpen };
  const cheapest = world.stocks.map(({ id, name }) => ({ id, name, price: priceOf(world, id, buyAt) }))
    .filter(stock => stock.price > 0).sort((a, b) => a.price - b.price)[0];
  const racing = setup(5);
  let friday = racing.account.startDay + 1;
  while (weekday(racing.world.calendar.epochDayOf(friday)) !== 5) friday++;
  const fridayClose = close(friday);
  sync(racing.account, racing.world, fridayClose);
  const race = racing.snapshot(fridayClose, 'race');
  race.play.seen.push('settle:' + friday);
  return { plan, grace, preview, race, assets, retirement: retirementBudget(older.account, assets),
    expected: { before, liquidated, adjusted, remaining },
    rebuy: { preview: smallPreview, expected: { before: smallBefore, liquidated, adjusted: smallRemaining, remaining: smallRemaining }, cheapest, buyAt }
  };
}
