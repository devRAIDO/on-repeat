// The owner's Studio is a separate entry: listeners never download it.
const studio = new URLSearchParams(location.search).has('studio');
import(studio ? './studio.js' : './main.js').catch(() => { document.getElementById('main').innerHTML = '<p class="none">ON:repeat could not start. Close it and open again.</p>'; });
