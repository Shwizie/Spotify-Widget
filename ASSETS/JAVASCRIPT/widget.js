let widgetSettings, customizeSettings, chatSettings, commandSettings;

if (window.location.search.length > 0) {
	const urlParams = new URLSearchParams(window.location.search);
	widgetSettings = JSON.parse(atob(urlParams.get('widgetSettings')));
	customizeSettings = JSON.parse(atob(urlParams.get('customizeSettings')));
	chatSettings = JSON.parse(atob(urlParams.get('chatSettings')));
	commandSettings = JSON.parse(urlParams.get('commandSettings'));
}

const ver = 1.1;
const spot_client_id = widgetSettings.spotClientID;
const spot_client_secret = widgetSettings.spotClientSecret;
const twitch_client_id = 'y0kya9mjg3ff7xdvq8y9fxqw99p123';

let title = document.getElementById('title');
let artist = document.getElementById('artist');
let art = document.getElementById('art');
let artHalo = document.getElementById('artHalo');
let bgaart = document.getElementById('bgart');
let line = document.querySelector('.line');
let scroller1 = document.querySelectorAll('.scroller')[0];
let scroller2 = document.querySelectorAll('.scroller')[1];
let wrapper = document.getElementById('wrapper');
let widget = document.getElementById('widget');
let img = document.getElementById('img');
let track = document.getElementById('track');
let info = document.getElementById('info');
let durTime = document.getElementById('duration');
let progTime = document.getElementById('progress');
let prog = document.getElementById('prog');
let rangeLine = document.getElementById('range-line');
let rangeInput = document.getElementById('range-input');
let r = document.querySelector(':root');

let song,
	isAuthed,
	isCalling,
	interval,
	current,
	timeout,
	displayUpdates,
	link,
	prevLink,
	prevTitle,
	prevArtist,
	isPremium;

let isRunningAd = false;
let isPlayingPod = false;
let songPlaying = false;
let isAnimating = false;
let isCalled1 = false;
let isCalled2 = false;
let isCalled3 = true;
let showAd = true;
let showPod = true;
let songRequests = false;
let myBool = 'true';
let playlist = { id: '', name: '' };

let onlyOnChange = customizeSettings.onlyOnChange;
let visDur = customizeSettings.visDur;
let hideOnPause = customizeSettings.hideOnPause;
let hideDelay = customizeSettings.hideDelay;
let hideArt = customizeSettings.hideArt;
let hideBg = customizeSettings.hideBg;
let smartColors = customizeSettings.smartColors;
let coverGlow = customizeSettings.coverGlow;
let formfactor = customizeSettings.formFactor;
let popupLoc = customizeSettings.popupLoc;

let spot_access_token = widgetSettings.spotAccessToken;
let spot_refresh_token = widgetSettings.spotRefreshToken;
displayUpdates = true;

if (displayUpdates) checkUpdates();
userColors();
loadForm();
loadLoc();
startCalling();

// CONNECT TO STREAMERBOT
const client = new StreamerbotClient({
	password: 'shwizie',
	onConnect: onConnect,
	onDisconnect: onDisconnect,
});

function onConnect() {
	console.log('Connected');
}

function onDisconnect() {
	console.log('Disconnected');
}

// Prepping Refresh Access Token Link
async function refreshAccessToken() {
	let url = 'https://accounts.spotify.com/api/token';

	let payload = {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Authorization: 'Basic ' + btoa(spot_client_id + ':' + spot_client_secret),
		},
		body: new URLSearchParams({
			grant_type: 'refresh_token',
			refresh_token: spot_refresh_token,
			client_id: spot_client_id,
		}),
	};

	let res = await fetch(url, payload);
	if (res.ok) {
		res = await res.json();
		spot_access_token = res.access_token;
		if (res.refresh_token) {
			spot_refresh_token = res.refresh_token;
		}
		startCalling();
	} else if (res.status == 400) {
		title.innerHTML = 'Something went wrong..🤒';
		artist.innerHTML = 'Try authorizing again.';
		stopCalling();
		goDefault();
	} else {
		console.error(res);
	}
}

function startCalling() {
	if (isCalling !== true) {
		isCalling = true;
		interval = setInterval(getCurrent, 1000);
		console.log('started');

		connectFunc('Connected!', '#6bc06b');
	}
	getProfile();
}

function stopCalling() {
	isCalling = false;
	clearInterval(interval);
	console.log('stopped');

	connectFunc('Stopped', 'red');
}

function connectFunc(message, color) {
	let cEl = document.createElement('div');
	cEl.className = 'connect';
	let container = document.querySelector('.container');
	cEl.innerHTML = message;
	cEl.style.backgroundColor = color;
	container.append(cEl);
	cEl.className = 'connect fade-in-out';

	setTimeout(() => {
		cEl.classList.remove('fade-in-out');
	}, 500);
	setTimeout(() => {
		cEl.classList.add('fade-in-out', 'reverse');
	}, 1000);
}

function goDefault() {
	durTime.innerHTML = '💜';
	progTime.innerHTML = '🤍';
	rangeLine.style.width = 100 + '%';

	// Change Widget Colors
	if (smartColors) {
		r.style.setProperty('--color-original', '#a793c5');
		r.style.setProperty('--color-lighter', '#bbb3c7');
	}

	// Change Widget Images
	art.src = '/ASSETS/IMAGES/Crown-(purple).png';
	artHalo.src = art.src;
	bgaart.src = '/ASSETS/IMAGES/plugging.jpg';
}

function userColors() {
	r.style.setProperty('--color-bg', customizeSettings.bgColor);

	if (!smartColors) {
		r.style.setProperty('--color-original', customizeSettings.mainColor);
		r.style.setProperty('--color-lighter', customizeSettings.accentColor);
	}

	if (!coverGlow) {
		artHalo.style.display = 'none';
	}

	if (hideBg) {
		bgart.style.display = 'none';
		wrapper.style.overflow = 'visible';
	}

	if (hideArt) {
		art.style.display = 'none';
		artHalo.style.display = 'none';
	}
}

// Prep Playback Conrol Api links
function playbackControl(interaction) {
	if (interaction == 'play') {
		var PLAYBACK = `https://api.spotify.com/v1/me/player/play`;
		var METHOD = 'PUT';
	} else if (interaction == 'pause') {
		var PLAYBACK = `https://api.spotify.com/v1/me/player/pause`;
		var METHOD = 'PUT';
	} else if (interaction == 'prev') {
		var PLAYBACK = `https://api.spotify.com/v1/me/player/previous`;
		var METHOD = 'POST';
	} else if (interaction == 'next') {
		var PLAYBACK = `https://api.spotify.com/v1/me/player/next`;
		var METHOD = 'POST';
	} else if (interaction == 'like') {
		var METHOD = 'PUT';
		var PLAYBACK = `https://api.spotify.com/v1/me/tracks?ids=${current}`;
	}
	callApi(METHOD, PLAYBACK, null, handlePlaybackResponce);
}

// Calling Api for Requested Info
async function callApi(method, url, body) {
	let res = await fetch(url, {
		method: method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: 'Bearer ' + spot_access_token,
		},
		body: body,
	});
	return res;
}

async function getCurrent() {
	var CURRENT = `https://api.spotify.com/v1/me/player/currently-playing`;
	let data = await callApi('GET', CURRENT, null);

	if (data.status == 401) refreshAccessToken();

	if (data.status == 400) refreshAccessToken();

	if (data.status == 200) addInfo(await data.json());

	if (data.status == 429) limitHit();

	if (data.status == 204) silence();
}

function addInfo(data) {
	if (data.currently_playing_type == 'track') {
		isRunningAd = false;
		isPlayingPod = false;

		// Check if song has changed
		if (data.item.id !== current) {
			client.doAction('2c0dc236-8627-4196-95dd-45107b03791a');
			// console.log(data);

			songPlaying = true;
			song = data.item;
			if (link !== null) {
				prevLink = link;
				prevTitle = title.innerHTML;
				prevArtist = artist.innerText.split(',')[0];
			}
			link = data.item.external_urls.spotify;
			fadeIn();

			// Update song info
			current = data.item.id;

			// Generating Song Title
			title.innerHTML = data.item.name;

			// Generating Song artists
			if (data.item.artists.length > 1) {
				let i = 0;
				let artistsNames = [];
				while (i < data.item.artists.length) {
					let artistNode = document.createTextNode(data.item.artists[i].name);
					artistsNames.push(artistNode.data);
					i++;
				}
				artist.innerHTML = artistsNames.join(', ');
			} else {
				artist.innerHTML = data.item.artists[0].name;
			}

			title.classList.remove('animate-title');
			artist.classList.remove('animate-artist');
			setTimeout(infoOverflow(), 250);

			// Generating Song Art
			(async () => {
				art.src = data.item.album.images[1].url;
				artHalo.src = art.src;
				bgaart.src = art.src;

				await waitForImage(art);
				getColors(art);
			})();

			// Calculate Duration
			let duration = data.item.duration_ms;

			let dminsCalc = duration / 60000;
			let dmins = Math.floor(dminsCalc);
			let dsecsCalc = (dminsCalc - dmins) * 60;
			let dsecs = Math.floor(dsecsCalc);

			if (dsecs < 10) dsecs = '0' + dsecs;

			durTime.innerHTML = dmins + ':' + dsecs;

			hideFuncOnce();
		}

		// Calculating Progress
		let progress = data.progress_ms;

		let pminsCalc = progress / 60000;
		let pmins = Math.floor(pminsCalc);
		let psecsCalc = (pminsCalc - pmins) * 60;
		let psecs = Math.floor(psecsCalc);

		if (psecs < 10) psecs = '0' + psecs;

		progTime.innerHTML = pmins + ':' + psecs;

		// Grenerating Progress Bar
		rangeInput.max = 500;
		let rangeLineValue = (data.progress_ms / data.item.duration_ms) * rangeInput.max;
		rangeInput.value = rangeLineValue;
		rangeLine.style.width = rangeInput.value / 5 + '%';
	} else if (data.currently_playing_type == 'ad' && isRunningAd == false) {
		isRunningAd = true;
		isPlayingPod = false;
		client.doAction('f2a3dc92-d4fa-4c6f-842c-47cc9e095d83');

		fadeIn();
		// Change Text Elements
		title.innerHTML = 'Ad Break';
		artist.innerHTML = '・ Music will resume shortly ・';
		durTime.innerHTML = '🤍';
		progTime.innerHTML = '🤍';
		rangeLine.style.width = 100 + '%';

		// Change Widget Colors
		if (smartColors) {
			r.style.setProperty('--color-original', '#fff');
			r.style.setProperty('--color-lighter', '#fff');
		}

		// Change Widget Images
		art.src = '/ASSETS/IMAGES/Ad icon.jpg';
		artHalo.src = art.src;
		bgaart.src = '';
	} else if (data.currently_playing_type == 'episode' && isPlayingPod == false) {
		isPlayingPod = true;
		isRunningAd = false;

		fadeIn();
		// Change Text Elements
		title.innerHTML = 'Podcast';
		artist.innerHTML = '・ Listening to an Episode ・';
		durTime.innerHTML = '🤍';
		progTime.innerHTML = '🤍';
		rangeLine.style.width = 100 + '%';

		// Change Widget Colors
		if (smartColors) {
			r.style.setProperty('--color-original', '#fff');
			r.style.setProperty('--color-lighter', '#fff');
		}

		// Change Widget Images
		art.src = '/ASSETS/IMAGES/Podcast icon.jpg';
		artHalo.src = art.src;
		bgaart.src = art.src;
	}

	hideFuncRepeat(data);
}

function limitHit() {
	// Change Text Elements
	title.innerHTML = 'I gotta cool off a lil bit 🥵';
	artist.innerHTML = '・ Limit has been reached ・';
	durTime.innerHTML = '🤍';
	progTime.innerHTML = '🤍';
	rangeLine.style.width = 100 + '%';

	// Change Widget Colors
	if (smartColors) {
		r.style.setProperty('--color-original', '#fff');
		r.style.setProperty('--color-lighter', '#fff');
	}

	// Change Widget Images
	art.src = '/ASSETS/IMAGES/Warning icon.jpg';
	artHalo.src = art.src;
	bgaart.src = art.src;

	stopCalling();
	console.log(data);
}

function silence() {
	if (songPlaying) {
		fadeIn();

		songPlaying = false;
		isRunningAd = false;
		isPlayingPod = false;
		current = '';

		// Change Text Elements
		title.innerHTML = 'Silence... 😶';
		artist.innerHTML = "・ It's so quiet in here.. ・";
		durTime.innerHTML = '🤍';
		progTime.innerHTML = '🤍';
		rangeLine.style.width = 100 + '%';

		// Change Widget Colors
		if (smartColors) {
			r.style.setProperty('--color-original', '#fff');
			r.style.setProperty('--color-lighter', '#fff');
		}

		// Change Widget Images
		art.src = '/ASSETS/IMAGES/note icon.jpg';
		artHalo.src = art.src;
		bgaart.src = art.src;
	}
}

function fadeIn() {
	let content = document.querySelector('.contents');
	content.classList.add('fade-in');
	setTimeout(() => {
		content.classList.remove('fade-in');
	}, 650);
}

function waitForImage(art) {
	return new Promise((res) => {
		if (art.complete) {
			return res();
		}
		art.onload = () => res();
		art.onerror = () => res();
	});
}

function loadForm() {
	switch (formfactor) {
		case 'small':
			let contents = document.querySelector('.contents');

			wrapper.style.width = 22.5 + 'vw';
			wrapper.style.borderRadius = '3.63vw';
			line.style.display = 'none';
			track.classList.add('hide');
			contents.style.justifyContent = 'center';
			art.style.height = '110%';

			if (hideArt) {
				art.style.display = '';
			}
			break;

		case 'normal':
			wrapper.style.width = 90 + 'vw';
			img.style.transform = 'translate(0px)';
			line.style.opacity = 1;
			break;

		case 'minimal':
			let rangeSlider = document.querySelector('.range-slider');
			let time = document.querySelectorAll('.time');

			widget.style.height = '15vw';
			wrapper.style.borderRadius = '2.13vw';
			img.style.display = 'none';
			track.style.textAlign = 'center';
			info.style.display = 'inline-block';
			info.style.width = '70%';
			scroller1.style.justifyContent = 'center';
			scroller2.style.justifyContent = 'center';
			prog.style.gridTemplateColumns = 'auto';
			prog.style.marginRight = '0';
			prog.style.paddingInline = '0';
			prog.style.position = 'absolute';
			prog.style.width = '100%';
			prog.style.bottom = '-0.11vw';
			rangeSlider.style.height = '2.13vw';
			rangeSlider.style.borderRadius = '0';
			rangeLine.style.borderRadius = '0';
			time[0].style.display = 'none';
			time[1].style.display = 'none';
	}
}

function loadLoc() {
	switch (popupLoc) {
		case 'left':
			widget.style.transformOrigin = '11vw';
			widget.style.justifyContent = 'start';
			break;

		case 'center':
			widget.style.transformOrigin = 'center';
			widget.style.justifyContent = 'center';
			break;

		case 'right':
			widget.style.transformOrigin = '79.88vw';
			widget.style.justifyContent = 'end';
			break;
	}
}

function hideFuncRepeat(data) {
	if (hideOnPause == true) {
		if (data.is_playing == false) {
			if (
				widget.getAttribute('data-expanded') == 'true' &&
				isAnimating == false &&
				isCalled1 == false
			) {
				isCalled1 = true;
				isCalled2 = false;
				isCalled3 = false;
				clearTimeout(timeout);
				animationFunnel(hideDelay, false);
			}
		} else if (data.is_playing == true) {
			if (
				widget.getAttribute('data-expanded') == 'false' &&
				isAnimating == false &&
				isCalled2 == false
			) {
				isCalled2 = true;
				isCalled1 = false;
				isCalled3 = true;
				clearTimeout(timeout);
				animationFunnel(visDur, true);
			} else if (
				widget.getAttribute('data-expanded') == 'true' &&
				isAnimating == false &&
				isCalled3 == false
			) {
				isCalled3 = true;
				isCalled2 = false;
				isCalled1 = false;
				clearTimeout(timeout);
				animationFunnel(visDur, true);
			}
		}
	}
}

function hideFuncOnce() {
	if (onlyOnChange == true) {
		if (widget.getAttribute('data-expanded') == 'false' && isAnimating == false) {
			isAnimating = true;
			clearTimeout(timeout);
			animationFunnel(visDur, true);
		} else if (widget.getAttribute('data-expanded') == 'true' && isAnimating == false) {
			isAnimating = true;
			clearTimeout(timeout);
			animationFunnel(2000, false);
		}
	}
}

// Handle overflowing song information
function infoOverflow() {
	let titleW = title.getBoundingClientRect().width;
	let artistW = artist.getBoundingClientRect().width;
	let scrollerW = scroller1.getBoundingClientRect().width;
	let percent = 0.75;

	let movePercent = (a) => {
		let x = a - scrollerW;
		let y = x / a;
		return Math.floor(y * 100 + 2);
	};

	if (titleW > scrollerW) {
		r.style.setProperty('--title-move-amount', `-${movePercent(titleW)}%`);
		r.style.setProperty('--title-move-time', `${movePercent(titleW) * percent}s`);
		title.classList.add('animate-title');
		if (formfactor == 'minimal') {
			scroller1.style.justifyContent = 'start';
		}
	}

	if (artistW > scrollerW) {
		r.style.setProperty('--artist-move-amount', `-${movePercent(artistW)}%`);
		r.style.setProperty('--artist-move-time', `${movePercent(artistW) * percent}s`);
		artist.classList.add('animate-artist');
		if (formfactor == 'minimal') {
			scroller2.style.justifyContent = 'start';
		}
	}
}

// Decide what animation plays based on widget forfactor
function animationFunnel(time, widgetState) {
	switch (formfactor) {
		case 'small':
			addAnimationS(time, widgetState);
			break;

		case 'normal':
			addAnimationN(time, widgetState);
			break;

		case 'minimal':
			addAnimationM(time, widgetState);
			break;
	}
}

// Animate widget to open
function addAnimationN(time, widgetState) {
	if (widgetState == true) {
		isAnimating = true;
		widget.classList.add('show-hide');

		setTimeout(function () {
			wrapper.classList.add('expand-collapse');
			img.classList.add('img-move');
			line.classList.add('fade-in-out');
		}, 750);

		setTimeout(function () {
			track.classList.remove('hide');
			track.classList.add('fade-in-out');
		}, 1500);

		setTimeout(function () {
			widget.style.transform = 'scale(1) rotate(0)';
			widget.style.opacity = 1;
			wrapper.style.width = 90 + 'vw';
			img.style.transform = 'translate(0px)';
			track.style.opacity = 1;
			track.style.transform = 'translate(0px)';
			line.style.opacity = 1;

			widget.classList.remove('show-hide');
			wrapper.classList.remove('expand-collapse');
			img.classList.remove('img-move');
			track.classList.remove('fade-in-out');
			line.classList.remove('fade-in-out');

			widget.setAttribute('data-expanded', true);
			isAnimating = false;

			if (onlyOnChange == true) {
				timeout = setTimeout(function () {
					removeAnimationN();
				}, time);
			}
		}, 2000);
	} else if (widgetState == false) {
		timeout = setTimeout(function () {
			removeAnimationN();
		}, time);
	}
}

// Animate widget to close
function removeAnimationN() {
	isAnimating = true;
	track.classList.add('fade-in-out', 'reverse');

	setTimeout(function () {
		track.classList.add('hide');
		line.classList.add('fade-in-out', 'reverse');
		img.classList.add('img-move', 'reverse');
		wrapper.classList.add('expand-collapse', 'reverse');
	}, 500);

	setTimeout(function () {
		//line.classList.add('hide');
		widget.classList.add('show-hide', 'reverse');
	}, 1250);

	setTimeout(function () {
		widget.style.transform = 'scale(0) rotate(20deg)';
		widget.style.opacity = 0;
		wrapper.style.width = 22.5 + 'vw';
		img.style.transform = 'translate(-2.81vw)';
		track.style.opacity = 0;
		track.style.transform = 'translate(0px, 1.13vw)';
		line.style.opacity = 0;

		widget.classList.remove('show-hide', 'reverse');
		wrapper.classList.remove('expand-collapse', 'reverse');
		img.classList.remove('img-move', 'reverse');
		track.classList.remove('fade-in-out', 'reverse');
		line.classList.remove('fade-in-out', 'reverse');

		widget.setAttribute('data-expanded', false);
		isAnimating = false;
	}, 2000);
}

function addAnimationS(time, widgetState) {
	if (widgetState == true) {
		isAnimating = true;
		widget.classList.add('show-hide');

		setTimeout(function () {
			widget.style.opacity = 1;

			widget.classList.remove('show-hide');

			widget.setAttribute('data-expanded', true);
			isAnimating = false;

			if (onlyOnChange == true) {
				timeout = setTimeout(function () {
					removeAnimationS();
				}, time);
			}
		}, 750);
	} else if (widgetState == false) {
		timeout = setTimeout(function () {
			removeAnimationS();
		}, time);
	}
}

function removeAnimationS() {
	isAnimating = true;
	widget.classList.add('show-hide', 'reverse');

	setTimeout(function () {
		widget.style.opacity = 0;

		widget.classList.remove('show-hide', 'reverse');

		widget.setAttribute('data-expanded', false);
		isAnimating = false;
	}, 500);
}

function addAnimationM(time, widgetState) {
	if (widgetState == true) {
		isAnimating = true;
		widget.classList.add('fade-in-out');

		setTimeout(function () {
			widget.style.opacity = 1;

			widget.classList.remove('fade-in-out');

			widget.setAttribute('data-expanded', true);
			isAnimating = false;

			if (onlyOnChange == true) {
				timeout = setTimeout(function () {
					removeAnimationM();
				}, time);
			}
		}, 650);
	} else if (widgetState == false) {
		timeout = setTimeout(function () {
			removeAnimationM();
		}, time);
	}
}

function removeAnimationM() {
	isAnimating = true;

	widget.classList.add('fade-in-out', 'reverse');

	setTimeout(function () {
		widget.style.opacity = 0;
		widget.classList.remove('fade-in-out', 'reverse');
		widget.setAttribute('data-expanded', false);
		isAnimating = false;
	}, 650);
}

function pad(number, length) {
	let str = number.toString();
	while (str.length < length) {
		str = '0' + str;
	}
	return str;
}

const rgbToHex = (rgb) => intToHex(rgb.red) + intToHex(rgb.green) + intToHex(rgb.blue);

const intToHex = (rgbint) => pad(Math.min(Math.max(Math.round(rgbint), 0), 255).toString(16), 2);

function calculate(rgb, shadeOrTint) {
	const shadeValues = [];

	if (shadeOrTint == 'rgbShade') {
		for (let i = 0; i < 2; i++) {
			let rgbValue = rgbShade(rgb, i);
			shadeValues[i] = `#${rgbToHex(rgbValue)}`;
		}
	} else if (shadeOrTint == 'rgbTint') {
		for (let i = 0; i < 3; i++) {
			let rgbValue = rgbTint(rgb, i);
			shadeValues[i] = `#${rgbToHex(rgbValue)}`;
		}
		return shadeValues;
	}
	return shadeValues;
}

const rgbShade = (rgb, i) => ({
	red: rgb.r * (1 - 0.5 * i),
	green: rgb.g * (1 - 0.5 * i),
	blue: rgb.b * (1 - 0.5 * i),
});

const rgbTint = (rgb, i) => ({
	red: rgb.r + (255 - rgb.r) * i * 0.35,
	green: rgb.g + (255 - rgb.g) * i * 0.35,
	blue: rgb.b + (255 - rgb.b) * i * 0.35,
});

function getColors(art) {
	var hex, lighter, darker, swatch, swatches, vibrant, results, rgb, ending;
	vibrant = new Vibrant(art, 256, 1);
	swatches = vibrant.swatches();
	results = [];

	for (swatch in swatches) {
		if (swatches.hasOwnProperty(swatch) && swatches[swatch]) {
			rgb = { r: 0, g: 0, b: 0 };
			rgb.r = swatches[swatch].getRgb()[0];
			rgb.g = swatches[swatch].getRgb()[1];
			rgb.b = swatches[swatch].getRgb()[2];
			hex = swatches[swatch].getHex();
			lighter = calculate(rgb, 'rgbTint');
			darker = calculate(rgb, 'rgbShade');
			ending = {
				swatch: swatch,
				original: hex,
				lighter: lighter[1],
				evenlighter: lighter[2],
				darker: darker[1],
			};
			results.push(ending);
		}
	}
	if (smartColors) {
		setColors(results);
	}
}

function setColors(colors) {
	// console.log(colors);
	if (colors.length == 5) {
		r.style.setProperty('--color-original', colors[4].original);
		r.style.setProperty('--color-lighter', colors[4].lighter);
		r.style.setProperty('--color-evenlighter', colors[4].evenlighter);
		r.style.setProperty('--color-darker', colors[4].darker);
	} else if (colors.length == 4) {
		r.style.setProperty('--color-original', colors[1].original);
		r.style.setProperty('--color-lighter', colors[1].lighter);
		r.style.setProperty('--color-evenlighter', colors[1].evenlighter);
		r.style.setProperty('--color-darker', colors[1].darker);
	} else if (colors.length == 3 || colors.length == 1 || colors.length == 2) {
		r.style.setProperty('--color-original', colors[0].lighter);
		r.style.setProperty('--color-lighter', colors[0].evenlighter);
		r.style.setProperty('--color-evenlighter', colors[0].evenlighter);
		r.style.setProperty('--color-darker', colors[0].darker);
	}
}

// CHAT SECTION
function startSocket() {
	if (chatSettings.userToken && chatSettings.userID && chatSettings.allowMsgs) {
		let socket = new WebSocket('wss://eventsub.wss.twitch.tv/ws');
		socket.onmessage = (data) => {
			let msg = JSON.parse(data.data);
			let msgType = msg.metadata.message_type;
			switch (msgType) {
				case 'session_welcome':
					let sessionID = msg.payload.session.id;
					subToChat(sessionID);
					break;

				case 'notification':
					if (msg.payload.event.message.text.startsWith('!')) {
						handleCommands(msg.payload.event);
					}
					break;

				default:
					break;
			}
		};

		socket.onclose = (data) => {
			console.log(data);
		};
	}
}
startSocket();

async function subToChat(sessionID) {
	let data = {
		type: 'channel.chat.message',
		version: '1',
		condition: {
			broadcaster_user_id: `${chatSettings.userID}`,
			user_id: `${chatSettings.userID}`,
		},
		transport: {
			method: 'websocket',
			session_id: `${sessionID}`,
		},
	};
	data = JSON.stringify(data);

	let res = await fetch('https://api.twitch.tv/helix/eventsub/subscriptions', {
		method: 'POST',
		headers: {
			Authorization: 'Bearer ' + chatSettings.userToken,
			'Client-Id': twitch_client_id,
			'content-type': 'application/json',
		},
		body: data,
	});
	res = await res.json();
}

async function sendMsg(id, message, token) {
	let data = {
		broadcaster_id: chatSettings.userID,
		sender_id: id,
		message: message,
	};
	data = JSON.stringify(data);

	let res = await fetch('https://api.twitch.tv/helix/chat/messages', {
		method: 'POST',
		headers: {
			Authorization: 'Bearer ' + token,
			'Client-Id': twitch_client_id,
			'Content-Type': 'application/json',
		},
		body: data,
	});

	// console.log(res);
	res = await res.json();
	// console.log(res);
}

async function handleCommands(data) {
	let command = data.message.text.toLowerCase();

	let id, token;
	let role = check_roles(data);
	let perms = false;
	let needPrem = `/me you need premium for that feature..`;

	if (role == 'broadcaster' || role == 'moderator') {
		perms = true;
	}

	if (chatSettings.botID) {
		id = chatSettings.botID;
		token = chatSettings.botToken;
	} else {
		id = chatSettings.userID;
		token = chatSettings.userToken;
	}
	let prefix = command.split(' ')[0];

	if (prefix == '!np' || prefix == '!song') {
		sendMsg(id, getSong(), token);
		return;
	}

	if (prefix == '!link' || prefix == '!prevlink') {
		sendMsg(id, getLinks(prefix), token);
		return;
	}

	if (prefix == '!add') {
		sendMsg(id, await addSong(command), token);
		return;
	}

	if (prefix == '!sr') {
		if (songRequests) {
			if (isPremium) {
				sendMsg(id, await requestSong(command), token);
				return;
			} else {
				sendMsg(id, needPrem, token);
				return;
			}
		} else {
			let message = '/me Song Requests are Disabled';
			sendMsg(id, message, token);
			return;
		}
	}

	if (prefix == '!q' || prefix == '!queue') {
		if (isPremium) {
			sendMsg(id, await getQueue(), token);
			return;
		} else {
			sendMsg(id, needPrem, token);
			return;
		}
	}

	if (prefix == '!create' && perms) {
		sendMsg(id, await createPlaylist(command), token);
		return;
	}

	if (prefix == '!select' && perms) {
		sendMsg(id, await selectPlaylist(command), token);
		return;
	}

	switch (prefix) {
		case '!play':
		case '!pause':
		case '!next':
		case '!skip':
		case '!prev':
		case '!previous':
		case '!like':
		case '!unlike':
			if (isPremium && perms) {
				sendMsg(id, await playback(prefix), token);
				return;
			} else {
				sendMsg(id, needPrem, token);
				return;
			}
			break;
	}

	if (prefix == '!srs' && perms) {
		if (songRequests) {
			let message = '/me Song Requests are On';
			sendMsg(id, message, token);
			return;
		} else {
			let message = '/me Song Requests are Off';
			sendMsg(id, message, token);
			return;
		}
	}

	if (prefix == '!esr' && perms) {
		songRequests = true;
		let message = '/me Song Requests Enabled';
		sendMsg(id, message, token);
		return;
	}

	if (prefix == '!dsr' && perms) {
		songRequests = false;
		let message = '/me Song Requests Disabled';
		sendMsg(id, message, token);
		return;
	}

	if (prefix == '!swc') {
		let message = '/me Spotify Widget Commands: https://shorturl.at/U6nsE';
		sendMsg(id, message, token);
		return;
	}
}

// Send currently playing song
function getSong() {
	if (!isCalling) {
		let message = `/me the widget isn't running rn, idk what's playing..`;
		return message;
	}

	if (!songPlaying && !isRunningAd && !isPlayingPod) {
		let message = commandSettings.nosongmsg;
		return message;
	}

	if (isRunningAd == true) {
		let message = commandSettings.adplayingmsg;
		return message;
	}

	if (isPlayingPod == true) {
		let message = commandSettings.podcastmsg;
		return message;
	}

	let songTitle = title.innerHTML;
	let songArtist = artist.innerHTML.split(',')[0];
	let message = commandSettings.npmsg;
	message = message.replace(/{songTitle}/gi, songTitle);
	message = message.replace(/{songArtist}/gi, songArtist);
	return message;
}

// Get & send song links to chat
function getLinks(type) {
	if (!isCalling) {
		let message = `/me the widget isn't running rn, idk what's playing..`;
		return message;
	}

	if (type == '!link') {
		if (link == null) {
			let message = commandSettings.nosongmsg;
			return message;
		}

		let songTitle = title.innerText;
		let songArtist = artist.innerText.split(',')[0];
		let message = commandSettings.linkmsg;
		message = message.replace(/{songTitle}/gi, songTitle);
		message = message.replace(/{songArtist}/gi, songArtist);
		message = message.replace(/{link}/gi, link);
		return message;
	}

	if (type == '!prevlink') {
		if (prevLink == null) {
			let message = `/me there is no previous link.`;
			return message;
		}

		let message = commandSettings.prevlinkmsg;
		message = message.replace(/{songTitle}/gi, prevTitle);
		message = message.replace(/{songArtist}/gi, prevArtist);
		message = message.replace(/{link}/gi, prevLink);
		return message;
	}
}

// Add song to selected playlist
async function addSong(command) {
	let query = command.split('!add ')[1];

	if (query == undefined) {
		return "/me You haven't given me a song to add";
	}

	let song = await searchSong(query);
	let url = `https://api.spotify.com/v1/playlists/${playlist.id}/tracks?uris=${song.uri}`;
	let res = await callApi('POST', url, null);

	if (res.status == 400) {
		return '/me No playlist selected';
	} else if (res.ok) {
		let message = commandSettings.addmsg;
		message = message.replace(/{songTitle}/gi, song.name);
		message = message.replace(/{songArtist}/gi, song.artists[0].name);
		message = message.replace(/{playlist}/gi, playlist.name);
		return message;
	}
}

// Request song and add to queue
async function requestSong(command) {
	let query = command.split('!sr ')[1];

	if (query == undefined) {
		return "/me You haven't given me a song to add";
	}

	let song = await searchSong(query);
	let url = `https://api.spotify.com/v1/me/player/queue?uri=${song.uri}`;
	let res = await callApi('POST', url, null);

	if (res.ok) {
		let message = commandSettings.srmsg;
		message = message.replace(/{songTitle}/gi, song.name);
		message = message.replace(/{songArtist}/gi, song.artists[0].name);
		return message;
	}
}

// Get current queue
async function getQueue() {
	let url = 'https://api.spotify.com/v1/me/player/queue';
	let res = await callApi('GET', url, null);
	let data = await res.json();
	let i = 0;
	let queue = [];
	while (i < Number(commandSettings.qlen)) {
		let song = data.queue[i].name;
		queue.push(song);
		i++;
	}
	return `/me ${queue.join(` ${commandSettings.qsep} `)}`;
}

// Create a playlist
async function createPlaylist(command) {
	let playlistName = command.split('!create ')[1];

	if (playlistName == undefined) {
		let message = "/me Don't forget the name";
		return message;
	}
	let body = { name: playlistName };
	body = JSON.stringify(body);
	let cPlaylist = `https://api.spotify.com/v1/me/playlists`;
	let data = await callApi('POST', cPlaylist, body);
	let res = await data.json();

	playlist.id = res.id;
	playlist.name = res.name;

	let message = commandSettings.createmsg;
	return message;
}

// Select a playlist
async function selectPlaylist(command) {
	let playlistName = command.split('!select ')[1];

	if (playlistName == undefined) {
		let message = "/me Don't forget the name";
		return message;
	}
	let gPlaylist = `https://api.spotify.com/v1/me/playlists?limit=50`;
	let data = await callApi('GET', gPlaylist, null);
	let count = 0;
	let res = await data.json();
	let message = await searchLists(res);

	async function searchLists(res) {
		for (let i = 0; i < res.items.length; i++) {
			let list = res.items[i].name.toLowerCase();
			if (list == playlistName.toLowerCase()) {
				playlist.id = res.items[i].id;
				playlist.name = res.items[i].name;

				let message = commandSettings.selectmsg;
				message = message.replace(/{playlist}/gi, res.items[i].name);
				count = 0;
				return message;
			}
		}

		if (res.items.length !== 50) {
			let message = `/me Couldn't find playlist`;
			count = 0;
			return message;
		}

		count += 1;
		let offset = 50 * count;
		let ggPlaylist = `https://api.spotify.com/v1/me/playlists?limit=50&offset=${offset}`;
		data = await callApi('GET', ggPlaylist, null);
		res = await data.json();
		let message = await searchLists(res);
		return message;
	}
	return message;
}

// Handle playback commands
async function playback(prefix) {
	switch (prefix) {
		case '!play':
			var url = 'https://api.spotify.com/v1/me/player/play';
			var data = await callApi('PUT', url, null);

			if (data.ok) {
				return 'playing';
			}
			break;

		case '!pause':
			var url = 'https://api.spotify.com/v1/me/player/pause';
			var data = await callApi('PUT', url, null);

			if (data.ok) {
				return 'paused';
			}
			break;

		case '!next':
		case '!skip':
			var url = 'https://api.spotify.com/v1/me/player/next';
			var data = await callApi('POST', url, null);

			if (data.ok) {
				return 'skipped';
			}
			break;

		case '!prev':
		case '!previous':
			var url = 'https://api.spotify.com/v1/me/player/previous';
			var data = await callApi('POST', url, null);

			if (data.ok) {
				return 'going back';
			}
			break;

		case '!like':
			var url = `https://api.spotify.com/v1/me/tracks?ids=${current}`;
			var data = await callApi('PUT', url, null);

			if (data.ok) {
				return 'liked';
			}
			break;

		case '!unlike':
			var url = `https://api.spotify.com/v1/me/tracks?ids=${current}`;
			var data = await callApi('DELETE', url, null);

			if (data.ok) {
				return 'unliked';
			}
			break;
	}
}

// Search for a song
async function searchSong(query) {
	let song = encodeURIComponent(query);
	let url = `https://api.spotify.com/v1/search?q=${song}&type=track&limit=10&offset=0`;
	let data = await callApi('GET', url, null);

	if (data.ok) {
		data = await data.json();
		return data.tracks.items[0];
	}
}

// Get user spotify profile
async function getProfile() {
	let profile = `https://api.spotify.com/v1/me`;
	let data = await callApi('GET', profile, null);
	let spotUser = await data.json();
	if (spotUser.product == 'premium') {
		isPremium = true;
	} else {
		isPremium = false;
	}
}

// Check roles
function check_roles(data) {
	let role;
	let badges = [];

	for (let i = 0; i < data.badges.length; i++) {
		badges.push(data.badges[i].set_id);
	}

	if (badges.includes('broadcaster')) {
		role = 'broadcaster';
	} else if (badges.includes('moderator')) {
		role = 'moderator';
	} else if (badges.includes('vip')) {
		role = 'vip';
	} else if (badges.includes('artist-badge')) {
		role = 'artist';
	} else if (badges.includes('subscriber')) {
		role = 'subscriber';
	}
	return role;
}

// Check for updates
async function checkUpdates() {
	let res = await fetch(
		'https://raw.githubusercontent.com/Shwizie/spotify-app/refs/heads/master/ASSETS/Spot_widget.txt',
	);
	res = await res.text();
	let recent_ver = Number(res.split('=')[1]);

	if (ver !== recent_ver) {
		title.innerHTML = 'UPDATE AVAILABLE';

		let el = document.createElement('div');
		el.className = 'badge';
		el.innerHTML = `<i class="fa-solid fa-arrow-up update_icon"></i>`;
		widget.append(el);

		setTimeout(function () {
			if (songPlaying) {
				title.innerHTML = song.name;
			}

			if (isRunningAd) {
				title.innerHTML = 'Ad Break';
			}

			if (isPlayingPod) {
				title.innerHTML = 'Podcast';
			}
		}, 5000);
		setTimeout(function () {
			el.classList.add('fade-out');
		}, 15000);
		setTimeout(function () {
			el.remove();
		}, 15500);
	}
}
