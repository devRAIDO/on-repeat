// How to bring music from Telegram, in three steps, for the device in the person's hands.
import {el} from '../core/dom.js';
const SAVE = {
  android: ['Save it from Telegram', 'In a chat with music hold one song, then tap the others. Tap the download arrow at the top. Telegram puts them all into Music › Telegram.'],
  apple: ['Save it from Telegram', 'Hold a song, tap Share, then Save to Files. Put all songs into one folder.'],
  computer: ['Take it out of Telegram Desktop', 'Settings › Advanced › Export Telegram data. Tick only Files and raise the size limit. This takes the music from all your chats at once.'],
};
const NAME = {android: 'Android', apple: 'iPhone', computer: 'Computer'};
export function guidePanel({device, show, pick, watches, files, install}) {
  const step = (n, title, text, ...more) => el('li', {}, el('i', {textContent: n}), el('div', {}, el('b', {textContent: title}), el('p', {className: 'dim', textContent: text}), more));
  const choose = pick ? el('button', {className: 'btn main', type: 'button', textContent: 'Choose the folder', onclick: pick}) : files();
  return el('div', {className: 'panel'}, el('h2', {textContent: 'Your Telegram music, here'}),
    el('div', {className: 'wrap', role: 'group', 'aria-label': 'Your device'}, Object.keys(NAME).map(d => el('button', {className: 'chip', type: 'button', 'aria-pressed': d === device, textContent: NAME[d], onclick: () => show(d)}))),
    el('ol', {className: 'steps'}, step(1, ...SAVE[device]),
      step(2, 'Show that folder once', device === 'android' && pick ? 'Open Music, then Telegram, and confirm. Songs play right from there and take no extra space, so keep the files.' : 'Voice messages, pictures and everything that is not a song are left out.', choose),
      watches ? step(3, 'That is all', 'Songs you save there later appear in My tracks by themselves when you open the app.') : step(3, 'Next time', 'Do the same: songs you already have are skipped.', install ? el('p', {className: 'dim', textContent: 'The installed app looks into the folder for you.'}) : null, install ? el('button', {className: 'btn', type: 'button', textContent: 'Install the app', onclick: install}) : null)),
    el('p', {className: 'dim', textContent: 'We never ask for your Telegram password or code. Files stay on this device.'}));
}
