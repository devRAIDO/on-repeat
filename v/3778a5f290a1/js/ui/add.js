// Adding music: a whole folder, any number of files, or one link.
import {el} from '../core/dom.js';
const picker = (files, props) => { const i = el('input', {type: 'file', multiple: true, ...props}); i.onchange = () => { const fs = [...i.files]; i.value = ''; if (fs.length) files(fs, !!props.webkitdirectory); }; return i; };
export const folderInput = (files, text) => el('label', {className: 'btn main wide'}, picker(files, {id: 'folder-input', webkitdirectory: true}), text);
export function addPanel({link, files, folder, again, guide}) {
  const url = el('input', {id: 'url', inputMode: 'url', placeholder: 'YouTube link', autocomplete: 'off', 'aria-label': 'YouTube link'}), note = el('p', {className: 'dim', role: 'status'});
  return el('div', {className: 'panel'}, el('h2', {textContent: 'Add music'}),
    again ? el('button', {className: 'btn main wide', type: 'button', textContent: `Look for new songs in “${again.name}”`, onclick: again.go}) : null,
    again?.auto ? el('p', {className: 'dim', textContent: 'The app also looks there by itself every time you open it.'}) : null,
    el('button', {className: 'btn wide' + (again ? '' : ' main'), type: 'button', textContent: 'Music from Telegram, step by step', onclick: guide}),
    folder ? el('button', {className: 'btn wide', type: 'button', textContent: 'Add a whole folder', onclick: folder}) : null,
    el('label', {className: 'btn wide'}, picker(files, {id: 'files', accept: 'audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav'}), 'Choose audio files'),
    el('p', {className: 'dim', textContent: 'Songs you already have are skipped. Files stay on this device.'}),
    el('form', {className: 'line', onsubmit: async e => { e.preventDefault(); note.textContent = await link(url.value) || ''; }}, url, el('button', {className: 'btn', textContent: 'Add'})), note);
}
