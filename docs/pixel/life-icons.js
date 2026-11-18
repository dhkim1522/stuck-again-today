// 생활 카드 32px 캔버스의 도트 기호. [색, x, y, 너비, 높이]는 16칸 격자 기준.
var LIFE_ICONS = (function () {
  const ink = '#182237', ash = '#66758d', paper = '#eee0c6', fold = '#bda98b';
  const blue = '#688bb4', glass = '#a6c2ba', leaf = '#658f7e';
  const ember = '#ad6546', rust = '#774534', honey = '#e2ad66', brass = '#ae7948';
  const coin = (x, y) => [[rust, x, y + 1, 6, 3], [brass, x, y + 1, 6, 2], [honey, x + 1, y, 4, 2], [paper, x + 1, y, 2, 1]];
  return {
    envelope: [
      [ink, 1, 4, 14, 9], [paper, 2, 5, 12, 7], [fold, 2, 5, 12, 1],
      [fold, 3, 6, 2, 1], [fold, 5, 7, 2, 1], [fold, 7, 8, 2, 1],
      [fold, 11, 6, 2, 1], [fold, 9, 7, 2, 1], [ember, 7, 8, 2, 2],
    ],
    phone: [
      [ink, 4, 1, 8, 14], [ash, 5, 2, 6, 12], [ink, 5, 3, 6, 9],
      [blue, 6, 4, 4, 7], [glass, 7, 4, 2, 1], [paper, 8, 5, 1, 2],
      [paper, 7, 7, 1, 2], [paper, 9, 7, 1, 1], [paper, 6, 9, 1, 1],
      [ink, 7, 13, 2, 1],
    ],
    coins: [...coin(2, 10), ...coin(2, 7), ...coin(8, 10), ...coin(8, 7), ...coin(8, 4), ...coin(8, 1)],
    mug: [
      [ink, 3, 4, 8, 10], [ink, 11, 6, 3, 6], [fold, 12, 7, 1, 4],
      [brass, 4, 5, 6, 8], [honey, 5, 7, 2, 5], [paper, 4, 5, 6, 2],
      [paper, 5, 3, 4, 2], [fold, 9, 5, 1, 2],
    ],
    gift: [
      [ink, 2, 5, 12, 9], [ember, 3, 7, 10, 6], [rust, 3, 7, 10, 1], [honey, 7, 5, 2, 8],
      [ember, 3, 6, 10, 1], [honey, 7, 6, 2, 1],
      [brass, 5, 2, 2, 3], [brass, 9, 2, 2, 3], [honey, 6, 3, 4, 2], [paper, 7, 4, 2, 1],
    ],
    cross: [
      [ink, 3, 3, 10, 10], [fold, 4, 4, 8, 8], [paper, 4, 4, 8, 7],
      [ember, 7, 5, 2, 5], [ember, 5, 7, 6, 2], [rust, 7, 9, 2, 1],
    ],
    bubble: [
      [ink, 2, 2, 12, 10], [paper, 3, 3, 10, 8], [ink, 4, 12, 4, 1], [ink, 4, 13, 2, 1],
      [fold, 3, 10, 10, 1], [ember, 7, 4, 2, 3], [rust, 7, 8, 2, 1],
    ],
    bill: [
      [ink, 3, 2, 10, 12], [paper, 4, 3, 8, 10], [fold, 11, 3, 1, 2],
      [ash, 5, 5, 5, 1], [ash, 5, 7, 6, 1], [fold, 5, 9, 4, 1],
      [ember, 8, 11, 3, 1], [ink, 5, 13, 1, 1], [ink, 9, 13, 1, 1],
    ],
    meal: [
      [fold, 6, 10, 6, 2], [paper, 10, 9, 2, 4], [ink, 2, 3, 8, 7], [ink, 3, 2, 6, 1],
      [ember, 3, 3, 6, 6], [honey, 4, 4, 4, 2], [brass, 4, 7, 5, 2], [rust, 6, 6, 1, 1],
    ],
    umbrella: [
      [ink, 3, 3, 10, 2], [ink, 2, 5, 12, 2], [ink, 1, 7, 14, 2], [ink, 7, 2, 2, 1],
      [blue, 4, 4, 8, 2], [blue, 3, 6, 10, 2], [glass, 4, 5, 3, 1], [glass, 3, 6, 2, 1],
      [fold, 8, 9, 1, 5], [fold, 6, 13, 2, 1], [blue, 2, 10, 1, 2], [blue, 13, 12, 1, 2],
    ],
    ticket: [
      [ink, 1, 4, 14, 8], [brass, 2, 5, 12, 6], [honey, 2, 5, 12, 5],
      [ink, 1, 7, 2, 2], [ink, 13, 7, 2, 2], [paper, 5, 6, 1, 1], [paper, 5, 9, 1, 1],
      [rust, 8, 6, 3, 1], [rust, 8, 8, 3, 1],
    ],
    box: [
      [ink, 2, 5, 12, 9], [brass, 3, 6, 10, 7], [honey, 3, 6, 10, 2],
      [fold, 7, 6, 2, 6], [paper, 7, 6, 2, 2], [rust, 4, 11, 2, 1],
      [honey, 1, 3, 6, 2], [honey, 9, 3, 6, 2], [ink, 1, 5, 6, 1], [ink, 9, 5, 6, 1],
    ],
    car: [
      [ink, 3, 4, 10, 5], [ash, 4, 5, 8, 3], [glass, 5, 5, 5, 2],
      [ink, 1, 8, 14, 5], [ember, 2, 8, 12, 4], [rust, 2, 11, 12, 1],
      [honey, 3, 9, 3, 1], [honey, 10, 9, 3, 1], [paper, 7, 11, 2, 1],
      [ink, 2, 12, 3, 2], [ink, 11, 12, 3, 2],
    ],
    mask: [
      [ash, 1, 6, 3, 4], [ash, 12, 6, 3, 4], [ink, 3, 5, 10, 6],
      [glass, 4, 6, 8, 4], [leaf, 4, 9, 8, 1], [paper, 5, 7, 6, 1],
      [paper, 5, 8, 6, 1],
    ],
  };
})();

function drawLifeIcon(g, name) {
  g.clearRect(0, 0, 32, 32);
  for (const [color, x, y, w, h] of LIFE_ICONS[name] || []) {
    g.fillStyle = color;
    g.fillRect(x * 2, y * 2, w * 2, h * 2);
  }
}
