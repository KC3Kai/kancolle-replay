// shared theme: load in <head> before the CSS, so the theme applies before the first paint
// dark unless the user chose light; storage can be blocked (private mode)
document.documentElement.dataset.theme = 'dark';
try {
  if (localStorage.getItem('theme') === 'light') {
    document.documentElement.dataset.theme = 'light';
  }
} catch (e) { }

function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('theme', t);
  } catch (e) { }
}


// other open pages (player, battle log popup) follow a theme change
window.addEventListener('storage', (e) => {
  if (e.key === 'theme' || e.key === null) {
    document.documentElement.dataset.theme = e.newValue === 'light' ? 'light' : 'dark';
  }
});
