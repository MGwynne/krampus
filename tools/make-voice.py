"""Record Master Santa's and Krampus's lines for the films in Pip & Pom.

    python3 tools/make-voice.py path/to/espeak-ng [more espeak-ng options, such as --path=...]

Needs espeak-ng (a free speaking program), numpy and scipy. The game does not need any of them:
it only plays the finished files in pip-and-pom/sound/. If you change a line here, change its
words and times in pip-and-pom/js/ending.js, darkfilm.js, finalfilm.js or pet.js too.
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample, stft, istft, fftconvolve, resample_poly

OUT, RATE = Path(__file__).resolve().parent.parent / 'pip-and-pom' / 'sound', 16000
LINES = {                                        # words, speed, pitch (0 is the deepest)
    'santa-1': ('No! [[_:300]] Beaten! [[_:200]] By little elves!', 125, 8),
    'santa-2': ('Hoe. [[_:120]] Hoe. [[_:120]] Hoe. [[_:350]] You think this is the end?', 112, 0),
    'santa-3': ('I will return! [[_:400]] When the snow falls again, [[_:150]] I will rise! [[_:150]] again!', 108, 0),
    'santa-4': ('Wait. [[_:150]] What are you doing? [[_:250]] No! No! Not the candy canes!', 150, 22),
    'santa-5': ('Hoe hoe! [[_:200]] What a cute [[_:80]] little cat! [[_:350]] When I win, [[_:150]] that cat is mine!', 122, 4),
    'santa-6': ('Oh no! [[_:250]] Not you [[_:80]] again!', 125, 8),
    'santa-7': ('Beaten! [[_:250]] And I had a new plan [[_:80]] and everything!', 135, 8),
    'santa-8': ('I will be back! [[_:350]] With a much, [[_:80]] much [[_:80]] bigger hat!', 108, 0),
    'santa-9': ('I will be back! [[_:450]] Right after [[_:100]] my nap!', 108, 0),
    'santa-10': ('Wait! [[_:150]] Can we talk about this? [[_:250]] Have a mince pie!', 150, 22),
    'santa-11': ('No! No! [[_:200]] I have only just washed [[_:60]] this coat!', 145, 22),
    'krampus-8': ('Surprise! [[_:250]] Me again! [[_:250]] Did you miss me?', 122, 0),
    'krampus-9': ('Ta-dah! [[_:250]] It is always me! [[_:250]] You never learn!', 125, 0),
    'krampus-10': ('This time [[_:150]] I brought snacks!', 116, 0),
    'krampus-11': ('I really need [[_:120]] a better hobby!', 118, 0),
    'krampus-12': ('Oh no. [[_:200]] Not the floating again!', 130, 8),
    'krampus-13': ('Stop! [[_:200]] I get so dizzy up here!', 140, 22),
    'krampus-1': ('You broke [[_:350]] my mask.', 100, 12),
    'krampus-2': ('Surprise! [[_:250]] It was me, [[_:80]] all along. [[_:250]] Kram-puss!', 122, 0),
    'krampus-3': ('Hah! [[_:80]] Hah! [[_:200]] I always [[_:80]] come back!', 116, 0),
    'krampus-4': ('You can not [[_:80]] stop me!', 118, 0),
    'krampus-5': ('Hey! [[_:200]] Put me down!', 135, 22),
    'krampus-7': ('Aww! [[_:200]] A fluffy kitty! [[_:350]] I want it. [[_:200]] It will sleep on my throne!', 122, 4),
    'krampus-6': ('[[n@U::::::::]]!', 80, 60),
}

def speak(words, speed, pitch):
    with tempfile.TemporaryDirectory(dir=OUT) as d:
        subprocess.run([*sys.argv[1:], '-v', 'en-gb', '-s', str(speed), '-p', str(pitch), '-a', '180', '-w', d + '/v.wav', words], check=True)
        rate, a = wavfile.read(d + '/v.wav')
    return resample_poly(a.astype(float) / 32768, RATE, rate)

def deeper(a, by, longer=False):
    """Lower the pitch but keep the timing: stretch the sound, then play it faster."""
    n, hop = 1024, 128
    _, _, S = stft(a, nperseg=n, noverlap=n - hop); at = np.arange(0, S.shape[1] - 1, 1 / by); phase = np.angle(S[:, 0]); turn = 2 * np.pi * hop * np.arange(S.shape[0]) / n; out = []
    for t in at:
        i, f = int(t), t % 1; out.append(((1 - f) * abs(S[:, i]) + f * abs(S[:, i + 1])) * np.exp(1j * phase)); d = np.angle(S[:, i + 1]) - np.angle(S[:, i]) - turn; phase = phase + turn + d - 2 * np.pi * np.round(d / 2 / np.pi)
    _, b = istft(np.array(out).T, nperseg=n, noverlap=n - hop)
    if longer: return b                            # the same pitch, but it lasts `by` times as long
    return resample(b, len(a))                     # by < 1: a shorter stretch, played slower, is deeper

for name, (words, speed, pitch) in LINES.items():
    if (OUT / f'{name}.wav').exists(): continue                       # delete a file to record it again
    a = speak(words, speed, pitch); a = deeper(a, 2.9, True) if name == 'krampus-6' else a; low = 0.84 if name not in ('santa-4', 'santa-10', 'santa-11') else 0.95
    v = deeper(a, low) + 0.55 * deeper(a, low * 0.75); v /= abs(v).max(); v = np.tanh(v * 2.2)                       # two throats and a growl
    v = np.concatenate([v, np.zeros(RATE)]); t = np.arange(int(RATE * 1.3)) / RATE; room = np.random.default_rng(1).normal(size=len(t)) * np.exp(-t * 4.5); room[:200] = 0; echo = fftconvolve(v, room)[:len(v)]; echo /= abs(echo).max()
    v = sosfilt(butter(2, [60, 6000], 'band', fs=RATE, output='sos'), v / abs(v).max() + 0.28 * echo); v *= 0.9 / abs(v).max(); v[-3000:] *= np.linspace(1, 0, 3000)
    wavfile.write(OUT / f'{name}.wav', RATE, (v * 32767).astype(np.int16))
    e = np.array([np.sqrt((v[i:i + 1600] ** 2).mean()) for i in range(0, len(v), 1600)]); f = np.fft.rfftfreq(len(v), 1 / RATE); P = abs(np.fft.rfft(v)) ** 2
    print(f'{name}: {len(v) / RATE:.2f} s, words end at {np.nonzero(e > 0.1)[0].max() / 10:.1f} s, middle pitch {f[(P * f).cumsum().searchsorted((P * f).sum() / 2)]:.0f} Hz', ''.join(' .:-=+*#'[min(7, int(x * 16))] for x in e))
