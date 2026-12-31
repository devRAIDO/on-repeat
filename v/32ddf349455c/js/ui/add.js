// Adding music: one link, or any number of files.
import {el} from '../core/dom.js';
export function addPanel({link, files}) {
  const url = el('input', {id: 'url', inputMode: 'url', placeholder: 'YouTube link', autocomplete: 'off', 'aria-label': 'YouTube link'}), note = el('p', {className: 'dim', role: 'status'});
  const pick = el('input', {id: 'files', type: 'file', multiple: true, accept: 'audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav'}); pick.onchange = () => { const fs = [...pick.files]; pick.value = ''; if (fs.length) files(fs); };
  return el('div', {className: 'panel'}, el('h2', {textContent: 'Add music'}),
    el('form', {className: 'line', onsubmit: async e => { e.preventDefault(); note.textContent = await link(url.value) || ''; }}, url, el('button', {className: 'btn main', textContent: 'Add'})), note,
    el('label', {className: 'btn wide'}, pick, 'Choose audio files'), el('p', {className: 'dim', textContent: 'Pick as many as you like. Files stay on this device and are never uploaded.'}));
}
