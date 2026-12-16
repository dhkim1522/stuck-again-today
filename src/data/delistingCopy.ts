export const DELISTING_CLOSED = '거래 종료';
export const DELISTING_LEDGER_LABEL = '상장폐지 정산';
export const DELISTING_ORDER_BLOCKED = '상장폐지로 거래가 종료됐어요.';

export function delistingDeadline(exitDate: string): string {
  const date = exitDate.replace(/^\d{4}-(\d{2})-(\d{2})$/, '$1월 $2일');
  return `${date} 20:00 거래 종료 · 남은 주식 0원`;
}

export function delistingCopy(
  stage: 'warning' | 'clear' | 'risk' | 'revive' | 'decision' | 'exit',
  stock: string,
  exitDate: string,
): { title: string; body: string } {
  const date = exitDate.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1년 $2월 $3일');
  switch (stage) {
    case 'warning':
      return { title: `${stock}, 감사자료 제출 지연`, body: '감사에 필요한 자료 제출이 늦어지고 있다. 감사가 끝나지 않으면 상장폐지 위험이 커질 수 있다.' };
    case 'clear':
      return { title: `${stock}, 감사자료 제출 완료`, body: '늦어졌던 감사자료가 제출됐다. 이번 제출 지연에 따른 우려는 해소됐다.' };
    case 'risk':
      return { title: `${stock}, 감사의견 거절`, body: '감사인이 충분한 자료를 확보하지 못해 의견을 거절했다. 상장폐지 위기에 놓였다.' };
    case 'revive':
      return { title: `${stock}, 상장폐지 위기 해소`, body: '추가 자료를 확인한 감사인이 감사의견을 냈다. 상장폐지 위기는 해소됐다.' };
    case 'decision':
      return { title: `${stock}, 상장폐지 확정`, body: `청산이 확정됐다. 최종 거래일은 ${date}이며, 이날 20:00에 거래가 종료된다. 잔여재산이 없어 남은 주식은 0원으로 처리된다.` };
    case 'exit':
      return { title: `${stock}, 거래 종료`, body: `최종 거래일 ${date} 20:00에 거래가 종료됐다. 잔여재산이 없어 보유 주식은 0원으로 처리됐다.` };
  }
}
