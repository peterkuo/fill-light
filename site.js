'use strict';

// Keep website-only services out of the portable file.
const siteRoot = 'https://peterkuo.github.io/webFillLight/';
const canonical = document.createElement('link');
canonical.rel = 'canonical';
document.head.append(canonical);
function updateCanonical() {
  const lang = matchLanguage(new URLSearchParams(location.search).get('lang'));
  canonical.href = lang ? siteRoot + '?lang=' + lang : siteRoot;
}
updateCanonical();
document.getElementById('language').addEventListener('change', updateCanonical);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  button.hidden = false;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}
