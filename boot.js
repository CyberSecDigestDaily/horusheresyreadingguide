/* Horus Heresy Reading Guide 4.0.0: runs before the page draws. */
(function () {
  'use strict';
  // Use the saved theme straight away, so the page never flashes the wrong one.
  try {
    var theme = localStorage.getItem('hh-theme');
    if (theme === 'dark' || theme === 'light') document.documentElement.setAttribute('data-theme', theme);
    // Readers with ticks get the shorter header on phones, from the first frame.
    if (/\["[dl]",/.test(localStorage.getItem('hhrg-log') || '')) document.documentElement.classList.add('has-ticks');
  } catch (e) {}

  // The guide used to live on github.io. Send people to the new address, and take this browser's ticks along
  // in the link (after the #, so they never reach a server).
  if (!/\.github\.io$/.test(location.hostname)) return;
  var hash = location.hash;
  if (!/^#p=/.test(hash)) {
    hash = '';
    try {
      var log = JSON.parse(localStorage.getItem('hh-sync-v3') || 'null'), old = JSON.parse(localStorage.getItem('hh-progress-v2') || 'null'), ticks = [];
      var map = log && log.m ? log.m : {}, out = (log && log.out) || {};
      Object.keys(out).forEach(function (id) { if (!map[id] || out[id][1] > map[id][1]) map[id] = out[id]; });
      Object.keys(map).forEach(function (id) { if (map[id][0]) ticks.push(id + '.' + map[id][0] + '.' + (+map[id][1]).toString(36)); });
      if (!ticks.length && old && old.s) Object.keys(old.s).forEach(function (id) { if (old.s[id]) ticks.push(id + '.' + old.s[id] + '.' + (+old.updated || 0).toString(36)); });
      if (ticks.length) hash = '#move=' + ticks.join('_');
    } catch (e) {}
  }
  location.replace('https://horusheresyreadingguide.co.uk/' + hash);
})();
