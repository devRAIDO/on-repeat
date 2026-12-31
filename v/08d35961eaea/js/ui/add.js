// Adding music: a whole folder, any number of files, or one link.
import {el} from '../core/dom.js';
const HOW = {
  android: ['In Telegram open a song, tap ⋮ and choose Save to Music. Telegram puts it into Music › Telegram.', 'Tap Add a whole folder. Open Music, then Telegram, and confirm.', 'Other music? Choose its folder, or the whole Music folder.'],
  apple: ['In Telegram hold a song, tap Share, then Save to Files. Put all songs into one folder.', 'Tap Add a whole folder and choose that folder. Older iPhones: choose the files instead.'],
  computer: ['Telegram on a computer saves music into Downloads › Telegram Desktop.', 'Tap Add a whole folder and choose it.'],
};
export function addPanel({link, files, folder, again, device, install}) {
  const url = el('input', {id: 'url', inputMode: 'url', placeholder: 'YouTube link', autocomplete: 'off', 'aria-label': 'YouTube link'}), note = el('p', {className: 'dim', role: 'status'});
  const picker = props => { const i = el('input', {type: 'file', multiple: true, ...props}); i.onchange = () => { const fs = [...i.files]; i.value = ''; if (fs.length) files(fs, !!props.webkitdirectory); }; return i; };
  return el('div', {className: 'panel'}, el('h2', {textContent: 'Add music'}),
    again ? el('button', {className: 'btn main wide', type: 'button', textContent: `Look for new songs in “${again.name}”`, onclick: again.go}) : null,
    folder ? el('button', {className: 'btn wide' + (again ? '' : ' main'), type: 'button', textContent: 'Add a whole folder', onclick: folder}) : el('label', {className: 'btn wide main'}, picker({id: 'folder', webkitdirectory: true}), 'Add a whole folder'),
    el('label', {className: 'btn wide'}, picker({id: 'files', accept: 'audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav'}), 'Choose audio files'),
    el('p', {className: 'dim', textContent: 'Only songs are taken: voice messages, ringtones and songs you already have are skipped. Files stay on this device.'}),
    el('details', {open: !again}, el('summary', {textContent: 'Music from Telegram'}), el('ol', {}, HOW[device].map(x => el('li', {textContent: x}))), install ? el('button', {className: 'btn', type: 'button', textContent: 'Install the app', onclick: install}) : null),
    el('form', {className: 'line', onsubmit: async e => { e.preventDefault(); note.textContent = await link(url.value) || ''; }}, url, el('button', {className: 'btn', textContent: 'Add'})), note);
}
