const params = new URLSearchParams(location.search);
const outfits = ['puffer', 'suit', 'cardigan'];
const accessories = ['headset', 'none', 'scarf'];
const state = {
  outfit: outfits.includes(params.get('outfit')) ? params.get('outfit') : 'puffer',
  accessory: accessories.includes(params.get('accessory')) ? params.get('accessory') : 'headset'
};
let draft = null;
const lobbyPatch = document.querySelector('#lobby-patch');
const reflectionPatch = document.querySelector('#reflection-patch');
const portrait = document.querySelector('.portrait');
const closet = document.querySelector('#closet');

function update() {
  const selection = draft ?? state;
  document.querySelectorAll('#outfits button').forEach(button => button.setAttribute('aria-pressed', button.dataset.value === state.outfit));
  document.querySelectorAll('#accessories button').forEach(button => button.setAttribute('aria-pressed', button.dataset.value === state.accessory));
  document.querySelectorAll('[data-outfit]').forEach(button => button.classList.toggle('active', button.dataset.outfit === selection.outfit));
  document.querySelectorAll('[data-accessory]').forEach(button => button.classList.toggle('active', button.dataset.accessory === selection.accessory));
  const position = item => ({headset:'0%', none:'50%', scarf:'100%'})[item.accessory] + ' ' + ({puffer:'0%', suit:'50%', cardigan:'100%'})[item.outfit];
  portrait.style.backgroundPosition = position(state);
  document.querySelector('.closet-portrait').style.backgroundPosition = position(selection);
  if (state.outfit === 'puffer') reflectionPatch.removeAttribute('href'); else reflectionPatch.setAttribute('href', `../../../../src/assets/wardrobe/lobby/reflection-${state.outfit}.webp`);
  if (state.outfit === 'puffer' && state.accessory === 'headset') lobbyPatch.removeAttribute('href'); else lobbyPatch.setAttribute('href', `../../../../src/assets/wardrobe/lobby/${state.outfit}-${state.accessory}.webp`);
}
document.querySelectorAll('#outfits button').forEach(button => button.addEventListener('click', () => { state.outfit = button.dataset.value; update(); }));
document.querySelectorAll('#accessories button').forEach(button => button.addEventListener('click', () => { state.accessory = button.dataset.value; update(); }));
document.querySelectorAll('[data-outfit]').forEach(button => button.addEventListener('click', () => { draft.outfit = button.dataset.outfit; update(); }));
document.querySelectorAll('[data-accessory]').forEach(button => button.addEventListener('click', () => { draft.accessory = button.dataset.accessory; update(); }));
document.querySelector('#openWardrobe').addEventListener('click', () => { draft = {...state}; closet.hidden = false; update(); });
document.querySelector('#closeWardrobe').addEventListener('click', () => { draft = null; closet.hidden = true; update(); });
document.querySelector('#doneWardrobe').addEventListener('click', () => { Object.assign(state, draft); draft = null; closet.hidden = true; update(); });
update();



if (params.get('closet') === '1') document.querySelector('#openWardrobe').click();
