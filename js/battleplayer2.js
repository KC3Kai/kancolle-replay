$(document).ready(() => {
  // GitHub Pages dates every file with the last deploy, which follows each push to the repo
  // local time, no time zone: 'sv-SE' gives "YYYY-MM-DD HH:mm:ss"
  $('#bp-title-upd').text(`(${new Date(document.lastModified).toLocaleString('sv-SE')})`);

  $('#btnBattle').click(function () {
    if (started) {
      showBattleText();
    }
  });

  $('#btnPause').click(function () {
    if (started) {
      PAUSE = !PAUSE;
      $(this).toggleClass('is-active', PAUSE);
    }
  });

  // space pauses / resumes everywhere, except in text fields; preventDefault also stops the page scroll and a click on the focused button
  // keyup too: a focused button clicks on the keyup of space
  $(document).on('keydown keyup', function (e) {
    if (e.key !== ' ' || e.ctrlKey || e.altKey || e.metaKey) {
      return;
    }
    if ($(e.target).is('textarea, input[type=text], input:not([type])')) {
      return;
    }
    e.preventDefault();
    if (e.type === 'keydown' && !e.originalEvent.repeat) {
      $('#btnPause').click();
    }
  });

  $('#btnFleet').click(function () {
    if (started) {
      SHOW = !SHOW;
      $(this).toggleClass('is-active', SHOW);
      if (SHOW) {
        $(this).text('Hide Fleet Details');
        loadFleetInfo(API);
      } else {
        $(this).text('Show Fleet Details');
        clearTables();
      }
    }
  });

  $('#btnReset').click(function () {
    if (started) {
      reset(function () {
        processAPI(API);
      });
    }
  });

  $('#rangeSpeed').on('input', function () {
    const num = $(this).val();
    RATE = (num < 40) ? num / 40 : (num - 40) / 10 + 1;
    // the text shows at most 2 decimals, so it fits the 4ch column; RATE stays exact
    $('#speednum').text('x' + Math.round(RATE * 100) / 100);
  });

  $('#switchSound').change(function () {
    if (!Howler._muted) {
      $(this).attr('checked', false);
      Howler.mute(true);
    } else {
      $(this).attr('checked', true);
      Howler.mute(false);
      Howler.volume($('#rangeVolume').val() / 100);
    }
    saveSetting('sound', !Howler._muted);
  });

  $('#rangeVolume').on('input', function () {
    const num = +$(this).val();
    saveSetting('volume', num);
    if (!Howler._muted) {
      Howler.volume(num / 100);
    }
  });

  $('#chkvoice').click(function () {
    saveSetting('voice', this.checked);
  });

  // restore saved sound settings; clicks reuse the handlers above
  const saved = loadSettings();
  if (saved.volume != null) {
    $('#rangeVolume').val(saved.volume).trigger('input');
  }
  if (saved.sound === false) {
    $('#switchSound').click();
  }
  if (saved.voice === false) {
    $('#chkvoice').click();
  }

  $('#btnImportSim').click(function () {
    const code = $('#code').val();
    if (code) {
      window.open('simulator.html#' + code, '_blank');
    }
  });
});

// sound settings live in one localStorage key: replay_settings = {sound, voice, volume}
function loadSettings() {
  try {
    return JSON.parse(localStorage.replay_settings) || {};
  } catch (e) {
    return {};
  }
}

function saveSetting(key, value) {
  const s = loadSettings();
  s[key] = value;
  localStorage.replay_settings = JSON.stringify(s);
}
