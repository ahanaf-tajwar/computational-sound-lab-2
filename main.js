document.addEventListener("DOMContentLoaded", function(event) {

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // -------------------------------------------------------
    // UI ELEMENTS
    // -------------------------------------------------------
    const waveformSelect = document.getElementById('waveform');
    const synthModeSelect = document.getElementById('synthMode');

    // Slider elements
    const sliders = {
        attack:      document.getElementById('attack'),
        decay:       document.getElementById('decay'),
        sustain:     document.getElementById('sustain'),
        release:     document.getElementById('release'),
        lfoRate:     document.getElementById('lfoRate'),
        lfoDepth:    document.getElementById('lfoDepth'),
        numPartials: document.getElementById('numPartials'),
        amModFreq:   document.getElementById('amModFreq'),
        amDepth:     document.getElementById('amDepth'),
        fmRatio:     document.getElementById('fmRatio'),
        fmIndex:     document.getElementById('fmIndex'),
    };

    // Value display elements
    const displays = {
        attack:      document.getElementById('attackVal'),
        decay:       document.getElementById('decayVal'),
        sustain:     document.getElementById('sustainVal'),
        release:     document.getElementById('releaseVal'),
        lfoRate:     document.getElementById('lfoRateVal'),
        lfoDepth:    document.getElementById('lfoDepthVal'),
        numPartials: document.getElementById('numPartialsVal'),
        amModFreq:   document.getElementById('amModFreqVal'),
        amDepth:     document.getElementById('amDepthVal'),
        fmRatio:     document.getElementById('fmRatioVal'),
        fmIndex:     document.getElementById('fmIndexVal'),
    };

    // Formatters for each slider's display
    const formatters = {
        attack:      v => parseFloat(v).toFixed(2) + 's',
        decay:       v => parseFloat(v).toFixed(2) + 's',
        sustain:     v => parseFloat(v).toFixed(2),
        release:     v => parseFloat(v).toFixed(2) + 's',
        lfoRate:     v => parseFloat(v).toFixed(1) + ' Hz',
        lfoDepth:    v => parseInt(v) + ' Hz',
        numPartials: v => parseInt(v),
        amModFreq:   v => parseInt(v) + ' Hz',
        amDepth:     v => parseFloat(v).toFixed(2),
        fmRatio:     v => '1:' + parseFloat(v).toFixed(1),
        fmIndex:     v => parseInt(v),
    };

    // Wire up live value display for every slider
    for (const key in sliders) {
        sliders[key].addEventListener('input', () => {
            displays[key].textContent = formatters[key](sliders[key].value);
        });
    }

    // -------------------------------------------------------
    // MODE PANEL SHOW/HIDE
    // -------------------------------------------------------
    const modePanels = {
        additive: document.getElementById('additiveParams'),
        am:       document.getElementById('amParams'),
        fm:       document.getElementById('fmParams'),
    };

    function updateModePanel() {
        const mode = synthModeSelect.value;
        for (const key in modePanels) {
            modePanels[key].classList.toggle('active', key === mode);
        }
    }
    synthModeSelect.addEventListener('change', updateModePanel);

    // -------------------------------------------------------
    // PARAMETER GETTERS (read live from sliders)
    // -------------------------------------------------------
    function getADSR() {
        return {
            attack:  parseFloat(sliders.attack.value),
            decay:   parseFloat(sliders.decay.value),
            sustain: parseFloat(sliders.sustain.value),
            release: parseFloat(sliders.release.value),
        };
    }

    function getLFO() {
        return {
            rate:  parseFloat(sliders.lfoRate.value),
            depth: parseFloat(sliders.lfoDepth.value),
        };
    }

    // -------------------------------------------------------
    // AUDIO INFRASTRUCTURE
    // -------------------------------------------------------
    const maxVoices = 10;
    const baseGain = 1.0 / maxVoices;
    
    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.8, audioCtx.currentTime);

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-6, audioCtx.currentTime);
    compressor.knee.setValueAtTime(10, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(12, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.25, audioCtx.currentTime);
    
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    
    masterGain.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(audioCtx.destination);
    
    // -------------------------------------------------------
    // VISUALIZER
    // -------------------------------------------------------
    const canvas = document.getElementById('visualizer');
    const canvasCtx = canvas.getContext('2d');
    
    function resizeCanvas() {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    function draw() {
        requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);
        
        canvasCtx.fillStyle = '#0f0f1a';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
        
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;
        
        for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * canvas.height;
            const hue = (i / bufferLength) * 60 + 220;
            const saturation = 70;
            const lightness = 50 + (dataArray[i] / 255) * 20;
            
            canvasCtx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
            canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            x += barWidth + 1;
        }
    }
    draw();

    // -------------------------------------------------------
    // KEYBOARD MAP
    // -------------------------------------------------------
    const keyboardFrequencyMap = {
        '90': 261.625565300598634,  //Z - C
        '83': 277.182630976872096,  //S - C#
        '88': 293.664767917407560,  //X - D
        '68': 311.126983722080910,  //D - D#
        '67': 329.627556912869929,  //C - E
        '86': 349.228231433003884,  //V - F
        '71': 369.994422711634398,  //G - F#
        '66': 391.995435981749294,  //B - G
        '72': 415.304697579945138,  //H - G#
        '78': 440.000000000000000,  //N - A
        '74': 466.163761518089916,  //J - A#
        '77': 493.883301256124111,  //M - B
        '81': 523.251130601197269,  //Q - C
        '50': 554.365261953744192,  //2 - C#
        '87': 587.329535834815120,  //W - D
        '51': 622.253967444161821,  //3 - D#
        '69': 659.255113825739859,  //E - E
        '82': 698.456462866007768,  //R - F
        '53': 739.988845423268797,  //5 - F#
        '84': 783.990871963498588,  //T - G
        '54': 830.609395159890277,  //6 - G#
        '89': 880.000000000000000,  //Y - A
        '55': 932.327523036179832,  //7 - A#
        '85': 987.766602512248223,  //U - B
    };

    // -------------------------------------------------------
    // VOICE TRACKING & KEY EVENTS
    // -------------------------------------------------------
    let activeOscillators = {};

    window.addEventListener('keydown', keyDown, false);
    window.addEventListener('keyup', keyUp, false);

    function keyDown(event) {
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && !activeOscillators[key]) {
            playNote(key);
        }
    }

    function keyUp(event) {
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && activeOscillators[key]) {
            const { oscillators, noteGain } = activeOscillators[key];
            const adsr = getADSR();
            const now = audioCtx.currentTime;
            
            noteGain.gain.cancelScheduledValues(now);
            noteGain.gain.setValueAtTime(noteGain.gain.value, now);
            noteGain.gain.exponentialRampToValueAtTime(0.001, now + adsr.release);
            
            oscillators.forEach(osc => osc.stop(now + adsr.release));
            
            delete activeOscillators[key];
        }
    }

    // -------------------------------------------------------
    // ADSR HELPER
    // -------------------------------------------------------
    function applyADSR(gainNode, peakLevel) {
        const adsr = getADSR();
        const now = audioCtx.currentTime;
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.exponentialRampToValueAtTime(peakLevel, now + adsr.attack);
        gainNode.gain.exponentialRampToValueAtTime(adsr.sustain * peakLevel, now + adsr.attack + adsr.decay);
    }

    // -------------------------------------------------------
    // LFO HELPER
    // -------------------------------------------------------
    function createVibratoLFO(targetFreqParams) {
        const lfoParams = getLFO();
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(lfoParams.rate, audioCtx.currentTime);
        lfoGain.gain.setValueAtTime(lfoParams.depth, audioCtx.currentTime);

        lfo.connect(lfoGain);
        targetFreqParams.forEach(param => lfoGain.connect(param));

        lfo.start();
        return lfo;
    }

    // -------------------------------------------------------
    // ADDITIVE SYNTHESIS
    // -------------------------------------------------------
    function playAdditive(freq) {
        const noteGain = audioCtx.createGain();
        noteGain.connect(masterGain);

        const numPartials = parseInt(sliders.numPartials.value);
        const oscillators = [];
        const waveform = waveformSelect.value;

        let totalWeight = 0;
        for (let n = 1; n <= numPartials; n++) {
            totalWeight += 1 / n;
        }

        for (let n = 1; n <= numPartials; n++) {
            const osc = audioCtx.createOscillator();
            const partialGain = audioCtx.createGain();

            osc.type = waveform;
            osc.frequency.setValueAtTime(freq * n, audioCtx.currentTime);
            partialGain.gain.setValueAtTime((1 / n) / totalWeight, audioCtx.currentTime);

            osc.connect(partialGain);
            partialGain.connect(noteGain);
            osc.start();
            oscillators.push(osc);
        }

        applyADSR(noteGain, baseGain);

        const lfo = createVibratoLFO(oscillators.map(o => o.frequency));
        oscillators.push(lfo);

        return { oscillators, noteGain };
    }

    // -------------------------------------------------------
    // AM SYNTHESIS
    // -------------------------------------------------------
    function playAM(freq) {
        const noteGain = audioCtx.createGain();
        noteGain.connect(masterGain);

        const waveform = waveformSelect.value;
        const modFreq = parseFloat(sliders.amModFreq.value);
        const depth = parseFloat(sliders.amDepth.value);

        const carrier = audioCtx.createOscillator();
        carrier.type = waveform;
        carrier.frequency.setValueAtTime(freq, audioCtx.currentTime);

        const modulator = audioCtx.createOscillator();
        modulator.type = 'sine';
        modulator.frequency.setValueAtTime(modFreq, audioCtx.currentTime);

        const depthGain = audioCtx.createGain();
        depthGain.gain.setValueAtTime(depth, audioCtx.currentTime);

        const modulatedGain = audioCtx.createGain();
        modulatedGain.gain.setValueAtTime(1.0 - depth, audioCtx.currentTime);

        modulator.connect(depthGain);
        depthGain.connect(modulatedGain.gain);

        carrier.connect(modulatedGain);
        modulatedGain.connect(noteGain);

        applyADSR(noteGain, baseGain);

        carrier.start();
        modulator.start();

        const lfo = createVibratoLFO([carrier.frequency]);

        return { oscillators: [carrier, modulator, lfo], noteGain };
    }

    // -------------------------------------------------------
    // FM SYNTHESIS
    // -------------------------------------------------------
    function playFM(freq) {
        const noteGain = audioCtx.createGain();
        noteGain.connect(masterGain);

        const waveform = waveformSelect.value;
        const cmRatio = parseFloat(sliders.fmRatio.value);
        const modIndex = parseFloat(sliders.fmIndex.value);
        const modFreq = freq * cmRatio;

        const carrier = audioCtx.createOscillator();
        carrier.type = waveform;
        carrier.frequency.setValueAtTime(freq, audioCtx.currentTime);

        const modulator = audioCtx.createOscillator();
        modulator.type = 'sine';
        modulator.frequency.setValueAtTime(modFreq, audioCtx.currentTime);

        const indexGain = audioCtx.createGain();
        indexGain.gain.setValueAtTime(modIndex, audioCtx.currentTime);

        modulator.connect(indexGain);
        indexGain.connect(carrier.frequency);

        carrier.connect(noteGain);

        applyADSR(noteGain, baseGain);

        carrier.start();
        modulator.start();

        const lfo = createVibratoLFO([carrier.frequency]);

        return { oscillators: [carrier, modulator, lfo], noteGain };
    }

    // -------------------------------------------------------
    // PLAY NOTE: dispatches to active synthesis mode
    // -------------------------------------------------------
    function playNote(key) {
        const freq = keyboardFrequencyMap[key];
        const mode = synthModeSelect.value;

        let voice;
        if (mode === 'additive') {
            voice = playAdditive(freq);
        } else if (mode === 'am') {
            voice = playAM(freq);
        } else if (mode === 'fm') {
            voice = playFM(freq);
        }

        activeOscillators[key] = voice;
    }

});