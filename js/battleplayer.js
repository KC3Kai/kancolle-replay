// fleet heading, e.g. "Battle 1 - N - Enemy"
function battleLabel(k, what) {
  return `Battle ${k + 1} - ${nodeLetter(API, k)} - ${what}`;
}

// equipment slot: icon (own icon, else the icon of its type) and name; an unknown ID shows only the number
function setEq(sel, id) {
  const li = $(sel).empty().attr('title', id);
  const eq = EQDATA[id];
  if (!eq) {
    li.text(id);
    return;
  }
  const icon = eq.image || EQTDATA[eq.type].image;
  li.append($('<img class="eq-icon" alt="">').attr('src', `assets/items/${icon}.png`), $('<span></span>').text(eq[$('#radJP').prop('checked') ? 'nameJP' : 'name']));
}

function makeTable(root, name, num, islbas, label, kind) {
  if (!num) {
    num = 6;
  }
  const group = $(`<div class="fleet-group fleet-${kind || 'friend'}" id="T${name}"></div>`);
  if (label) {
    // the count is drawn by CSS ::after, so the heading text stays the fleet name
    group.append($('<h4></h4>').text(label).attr('data-count', `${num} ${islbas ? 'bases' : 'ships'}`));
  }
  // --n: columns in the row: at least 6 for ships, 3 for land bases, so small groups keep the same card size
  const cols = Math.max(num, islbas ? 3 : 6);
  const grid = $(`<div class="fleet-grid" style="--n: ${cols}"></div>`);
  const stat = (s, i) => `<span><img src="assets/stats/${s}.png"/> <span id="${s === 'lv' ? 'lvl' : s}${name}${i}"></span></span>`;

  for (let i = 0; i < num; i++) {
    let html = `<div class="ship"><div class="ship-name" id="name${name}${i}"></div><img class="ship-img" id="img${name}${i}"/>`;
    if (!islbas) {
      html += '<div class="ship-stats">' + ['lv', 'hp', 'fp', 'tp', 'aa', 'ar'].map((s) => stat(s, i)).join('') + '</div>';
    }
    html += '<ul class="ship-eq">';
    for (let j = 0; j < (islbas ? 4 : 6); j++) {
      html += `<li id="eq${j}${name}${i}"></li>`;
    }
    grid.append($(html + '</ul></div>'));
  }

  $('#' + root).append(group.append(grid));
}

function fillTableF(API, num, combined, translate) {
	var fleet = API['fleet' + num];
	for (var i = 0; i < fleet.length; i++) {
		var b = API.battles[0].data;
		if (!Object.keys(b).length) b = API.battles[0].yasen;
		if (SHIPDATA[fleet[i].mst_id]) {
			if ($('#radJP').prop('checked')) $('#name' + num + i).text(fleet[i].mst_id + '. ' + SHIPDATA[fleet[i].mst_id].nameJP);
			else $('#name' + num + i).text(fleet[i].mst_id + '. ' + SHIPDATA[fleet[i].mst_id].name);
		} else $('#name' + num + i).text(fleet[i].mst_id + '.');
		if (!translate) {
			if (SHIPDATA[fleet[i].mst_id]) $('#img' + num + i).attr('src', 'assets/icons/' + SHIPDATA[fleet[i].mst_id].image);
			var maxhp;
			if (b.api_maxhps) {
				var key = (combined) ? 'api_maxhps_combined' : 'api_maxhps';
				maxhp = b[key][i+1];
			} else { //new format
				var key = (combined) ? 'api_f_maxhps_combined' : 'api_f_maxhps';
				maxhp = b[key][i];
			}
			var fparam = (combined) ? 'api_fParam_combined' : 'api_fParam';
			$('#lvl' + num + i).text(fleet[i].level); $('#hp' + num + i).text(maxhp);
			$('#fp' + num + i).text(b[fparam][i][0]); $('#tp' + num + i).text(b[fparam][i][1]); $('#aa' + num + i).text(b[fparam][i][2]); $('#ar' + num + i).text(b[fparam][i][3]);
		}
		for (var j = 0; j < 6; j++) {
			if (!fleet[i].equip[j]) continue;
			setEq('#eq' + j + num + i, fleet[i].equip[j]);
		}
	}
}

function fillTableLBAS(API, num, translate) {
	for (let i=0; i<API.lbas.length; i++) {
		if (!translate) {
			$('#img' + num + i).attr('src', 'assets/icons/LBAS'+(i+1)+'.png');
		}
		let isJP = $('#radJP').prop('checked');
		let name;
		switch(API.lbas[i].action) {
			case 0: name = (isJP)? '待機' : 'Waiting'; break;
			case 1: name = (isJP)? '出撃' : 'Sortie'; break;
			case 2: name = (isJP)? '防空' : 'Defend'; break;
			case 3: name = (isJP)? '退避' : 'Retreat'; break;
			case 4: name = (isJP)? '休息' : 'Rest'; break;
			default: name = '';
		}
		$('#name' + num + i).text(name);
		for (var j = 0; j < 4; j++) {
			if (!API.lbas[i].planes[j]) continue;
			let eqid = API.lbas[i].planes[j].mst_id;
			setEq('#eq' + j + num + i, eqid);
		}
	}
}

function loadFleetInfo(API, translate) {
	if (!started) return;
	var combined = API.fleetnum == 1 ? API.combined : 0;
	if (!translate) {
		makeTable('friendfleetspace', API.fleetnum, API['fleet' + API.fleetnum].length, false, combined ? 'Main fleet' : 'Fleet', 'friend');
		if (combined) makeTable('friendfleetspace', 2, API.fleet2.length, false, 'Escort fleet', 'friend');
		if (API.lbas && API.lbas.length) makeTable('lbasspace', 5, API.lbas.length, true, 'Land bases', 'friend');
	}
	fillTableF(API, API.fleetnum, false, translate);
	if (combined) fillTableF(API, 2, true, translate);
	if (API.lbas && API.lbas.length) fillTableLBAS(API, 5, translate);

	for (var k = 0; k < API.battles.length; k++) {
		var b = API.battles[k].data;
		if (!b.api_ship_ke) b = API.battles[k].yasen;
		if (!translate) {
			var numships = 0; for (var i = 0; i < b.api_ship_ke.length; i++) if (b.api_ship_ke[i] > 0) numships++;
			makeTable('enemyfleetspace', '2' + k, numships, false, battleLabel(k, 'Enemy'), 'enemy');
		}
		for (var i = 0; i < b.api_ship_ke.length; i++) {
			var mid = b.api_ship_ke[i];
			if (mid <= 0) continue;
			if (SHIPDATA[mid]) {
				if ($('#radJP').prop('checked')) $('#name2' + k + i).text(mid + '. ' + SHIPDATA[mid].nameJP);
				else $('#name2' + k + i).text(mid + '. ' + SHIPDATA[mid].name);
			} else $('#name2' + k + i).text(mid + '.');
			if (!translate) {
				if (SHIPDATA[mid]) $('#img2' + k + i).attr('src', 'assets/icons/' + SHIPDATA[mid].image);
				var maxhp = (b.api_maxhps)? b.api_maxhps[i + 7] : b.api_e_maxhps[i];
				var level = (b.api_ship_lv[0] == -1)? b.api_ship_lv[i + 1] : b.api_ship_lv[i];
				$('#lvl2' + k + i).text(level); $('#hp2' + k + i).text(maxhp);
				$('#fp2' + k + i).text(b.api_eParam[i][0]); $('#tp2' + k + i).text(b.api_eParam[i][1]); $('#aa2' + k + i).text(b.api_eParam[i][2]); $('#ar2' + k + i).text(b.api_eParam[i][3]);
			}
			for (var j = 0; j < 6; j++) {
				if (b.api_eSlot[i][j] <= 0) continue;
				setEq('#eq' + j + '2' + k + i, b.api_eSlot[i][j]);
			}
		}
		if (b.api_ship_ke_combined) {
			if (!translate) {
				var numships = 0; for (var i = 0; i < b.api_ship_ke_combined.length; i++) if (b.api_ship_ke_combined[i] > 0) numships++;
				makeTable('enemyfleetspace', '2c' + k, numships, false, battleLabel(k, 'Enemy escort'), 'enemy');
			}
			for (var i = 0; i < b.api_ship_ke_combined.length; i++) {
				var mid = b.api_ship_ke_combined[i];
				if (mid <= 0) continue;
				if (SHIPDATA[mid]) {
					if ($('#radJP').prop('checked')) $('#name2c' + k + i).text(mid + '. ' + SHIPDATA[mid].nameJP);
					else $('#name2c' + k + i).text(mid + '. ' + SHIPDATA[mid].name);
				} else $('#name2c' + k + i).text(mid + '.');
				if (!translate) {
					if (SHIPDATA[mid]) $('#img2c' + k + i).attr('src', 'assets/icons/' + SHIPDATA[mid].image);
					var maxhp = (b.api_maxhps_combined)? b.api_maxhps_combined[i + 7] : b.api_e_maxhps_combined[i];
					var level = (b.api_ship_lv_combined[0] == -1)? b.api_ship_lv_combined[i + 1] : b.api_ship_lv_combined[i];
					$('#lvl2c' + k + i).text(level); $('#hp2c' + k + i).text(maxhp);
					$('#fp2c' + k + i).text(b.api_eParam_combined[i][0]); $('#tp2c' + k + i).text(b.api_eParam_combined[i][1]); $('#aa2c' + k + i).text(b.api_eParam_combined[i][2]); $('#ar2c' + k + i).text(b.api_eParam_combined[i][3]);
				}
				for (var j = 0; j < 6; j++) {
					if (b.api_eSlot_combined[i][j] <= 0) continue;
					setEq('#eq' + j + '2c' + k + i, b.api_eSlot_combined[i][j]);
				}
			}
		}
		let friendFleets = [];
		if (API.battles[k].data && API.battles[k].data.api_friendly_info) {
			friendFleets.push({ id: '2fd'+k, info: API.battles[k].data.api_friendly_info });
		}
		if (API.battles[k].yasen && API.battles[k].yasen.api_friendly_info) {
			friendFleets.push({ id: '2f'+k, info: API.battles[k].yasen.api_friendly_info });
		}
		for (let ff of friendFleets) {
			var d = ff.info;
			if (!translate) {
				makeTable('enemyfleetspace', ff.id, d.api_ship_id.length, false, battleLabel(k, 'Friend fleet'), 'npc');
			}
			for (var i=0; i<d.api_ship_id.length; i++) {
				var mid = d.api_ship_id[i];
				if (mid <= 0) continue;
				if (SHIPDATA[mid]) {
					if ($('#radJP').prop('checked')) $('#name' + ff.id + i).text(mid + '. ' + SHIPDATA[mid].nameJP);
					else $('#name' + ff.id + i).text(mid + '. ' + SHIPDATA[mid].name);
				} else $('#name' + ff.id + i).text(mid + '.');
				if (!translate) {
					if (SHIPDATA[mid]) $('#img'+ ff.id + i).attr('src', 'assets/icons/' + SHIPDATA[mid].image);
					$('#lvl' + ff.id + i).text(d.api_ship_lv[i]); $('#hp' + ff.id + i).text(d.api_nowhps[i]+'/'+d.api_maxhps[i]);
					$('#fp' + ff.id + i).text(d.api_Param[i][0]); $('#tp' + ff.id + i).text(d.api_Param[i][1]); $('#aa' + ff.id + i).text(d.api_Param[i][2]); $('#ar' + ff.id + i).text(d.api_Param[i][3]);
				}
				let items = d.api_Slot[i].map(id => id);
				// some replays have no api_slot_ex for friend fleets
				if (d.api_slot_ex && d.api_slot_ex[i] > 0) {
					items.push(d.api_slot_ex[i]);
				}
				for (var j = 0; j < 6; j++) {
					if (items[j] <= 0) continue;
					setEq('#eq' + j + ff.id + i, items[j]);
				}
			}
		}
	}
}

function translateTable(lang) {
	localStorage.replay_lang = lang;
	loadFleetInfo(API, true);
}

function clearTables() {
	$('#friendfleetspace').html('');
	$('#lbasspace').html('');
	$('#enemyfleetspace').html('');
}

function showBattleText() {
	var popup = window.open("battleText.html", "battle", "width=640,height=480,resizeable,scrollbars");
	popup.document.close();
	if (window.focus)
		popup.focus();
}

var uri = new URI(window.location.href);
var qs = uri.search(true);
if (qs.r) {
	// short replay link, same as index.html?r=
	$('#error').text('Loading');
	fetch('https://kcrdb.hitomaru.dev/replays/' + encodeURIComponent(qs.r) + '/data').then(async (res) => {
		if (!res.ok) {
			throw new Error(res.status);
		}
		document.getElementById('code').value = await res.text();
		loadCode();
	}).catch((e) => {
		console.error(e);
		$('#error').text('Invalid replay link');
	});
} else if (qs.fromImg) {
	loadImgURL(qs.fromImg);
} else if (qs.fromLZString) {
	/*
		- LZString.compressToEncodedURIComponent(str) to encode strings
		- LZString.decompressFromEncodedURIComponent(str) to decode from LZString-encoded strings
		- deprecated: don't use ?fromLZString=, long qs -> 414 error, use #fromLZString= instead
     */
	try {
		var decompressed = LZString.decompressFromEncodedURIComponent(qs.fromLZString);
		document.getElementById('code').value = decompressed;
		loadCode();
	} catch (e) {
		console.error('error while processing lz-string data', e)
	}
} else if (window.location.hash.length > 5) {
	let hash = window.location.hash.substr(1);
	let doLoadCode = true;
	if (hash.indexOf('fromLZString=') == 0) {
		document.getElementById('code').value = LZString.decompressFromEncodedURIComponent(hash.substr('fromLZString='.length));
	} else if (hash.indexOf('fromLZMA=') == 0) {
		doLoadCode = false;
		let ab = null;
		try {
			ab = base64ToArrayBuffer(hash.substr('fromLZMA='.length));
		} catch(e) {
			console.error(e);
			document.getElementById('error').innerText = 'Error';
		}
		if (ab) {
			LZMA.decompress(ab, (dataStr) => {
				document.getElementById('code').value = dataStr;
				loadCode();
			});
		}
	} else {
		document.getElementById('code').value = decodeURIComponent(hash);
	}
	if (doLoadCode) loadCode();
	window.location.hash = '';
}

$('#textimgurl').on('keypress', function (e) {
	if (e.keyCode === 13 && this.value) loadImgURL(this.value);
});

$('#rad' + (localStorage.replay_lang || 'EN')).prop('checked', true);

if (renderer instanceof PIXI.CanvasRenderer) $('#warningwebgl').show();

document.body.onclick = function() {
	if (Howler.ctx.state == 'suspended') {
		Howler.ctx.resume();
	}
}
Howler.ctx.onstatechange = function() {
	if (Howler.ctx.state == 'running') {
		hideOverlaySuspend();
	}
}

function arrayBufferToBase64(buffer) {
	let binary = '';
	let bytes = new Uint8Array(buffer);
	let len = bytes.byteLength;
	for (let i = 0; i < len; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return window.btoa(binary);
}
function base64ToArrayBuffer(base64) {
	let binary_string = window.atob(base64);
	let len = binary_string.length;
	let bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) {
		bytes[i] = binary_string.charCodeAt(i);
	}
	return bytes;
}
function onclickCreateSharedLinkTinyURL() {
	if (!API || Object.keys(API).length <= 0) return;
	LZMA.compress(JSON.stringify(API), 9, (ab) => {
		let url = 'https://kc3kai.github.io/kancolle-replay/battleplayer.html#fromLZMA=' + arrayBufferToBase64(ab);
		fetch('https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url)).then(async(res) => {
			let txt = await res.text();
			console.log(txt);
			if (!res.ok) {
				throw new Error('tinyurl: ' + txt);
				return;
			}
			navigator.clipboard.writeText(txt + '+');
			document.getElementById('error').innerText = 'Copied to Clipboard';
		}).catch(error => {
			document.getElementById('error').innerText = 'Error';
		});
	});
}
function onclickCreateSharedLink() {
	if (!API || Object.keys(API).length <= 0) return;
	if (!API_TXT_ORIG) return;
	fetch('https://kcrdb.hitomaru.dev/replays', {
		method: 'POST',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json',
			'Data-Origin': 'replayer',
		},
		body: '{"data":' + API_TXT_ORIG + '}',
	}).then(async(res) => {
		let txt = await res.text();
		if (!res.ok) {
			throw new Error('kcrdb: ' + txt);
			return;
		}
		let data = JSON.parse(txt);
		let url = 'https://kc3kai.github.io/kancolle-replay/?r=' + data.id;
		navigator.clipboard.writeText(url);
		console.log(url);
		document.getElementById('error').innerText = 'Copied to Clipboard';
	}).catch(error => {
		document.getElementById('error').innerText = 'Error';
	});
}