let lastImplyBetsData = null;
let lastImplyBetsUrl = null;
let lastImplyBetsHeaders = {};
let loopStarted = false;
let intervalId = null;

function beep() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, ctx.currentTime); // Hz
    oscillator.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.3); // beep duration
}

const originalSend = XMLHttpRequest.prototype.send;
const originalOpen = XMLHttpRequest.prototype.open;
const originalSetHeader = XMLHttpRequest.prototype.setRequestHeader;

XMLHttpRequest.prototype.open = function(method, url, ...args) {
    this._url = url;
    this._method = method;
    return originalOpen.call(this, method, url, ...args);
};

XMLHttpRequest.prototype.setRequestHeader = function(header, value) {
    if (this._url && this._url.includes("implyBets")) {
        if (!this._headers) this._headers = {};
        this._headers[header] = value;
    }
    return originalSetHeader.call(this, header, value);
};

XMLHttpRequest.prototype.send = function(data) {
    if (this._url && this._url.includes("implyBets") && !loopStarted) {
        lastImplyBetsData = data;
        lastImplyBetsUrl = this._url;
        lastImplyBetsHeaders = this._headers || {};

        console.log("✅ implyBets payload captured. Starting auto loop...");

        loopStarted = true;
        intervalId = setInterval(() => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", lastImplyBetsUrl);

            for (const [key, value] of Object.entries(lastImplyBetsHeaders)) {
                xhr.setRequestHeader(key, value);
            }

            xhr.onload = function () {
                try {
                    const responseData = JSON.parse(xhr.responseText);
                    const firstArrayKey = Object.keys(responseData).find(key => Array.isArray(responseData[key]));
                    const length = responseData[firstArrayKey]?.length;

                    if (length === 0) {
                        console.log("🛑 Prvi niz array: 0");
                        beep(); // 🔊 Play beep
                        clearInterval(intervalId);
                        loopStarted = false;
                    }
                } catch (e) {
                    console.warn("⚠️ Failed to parse response");
                }
            };

            xhr.send(lastImplyBetsData);
        }, 333);
    }

    return originalSend.call(this, data);
};

console.log("👂 Waiting for implyBets request...");
