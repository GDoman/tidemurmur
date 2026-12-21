"""Original algorithmic Stillwave scores. Python 3 + numpy, scipy, ffmpeg with libmp3lame.
Run from project root to regenerate the audio and measured waveform envelopes."""
import json, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

RATE=32000
PI2=np.pi*2
out=Path('assets')
rng=np.random.default_rng(411)
waveforms={}
def freq(note): return 440*2**((note-69)/12)
# Each scene: name, beats in seconds, four voicings, scale pattern, surf filter.
songs=[
 ('lunar',1.125,[[38,45,52,53,60,64,69],[34,41,48,53,57,62,69],[41,48,55,57,60,65,69],[36,43,50,52,55,62,67]], [4,6,5,4,3,5,4,6], 630),
 ('water',1.25,[[45,52,56,59,61,64,68],[40,47,54,56,59,63,68],[42,49,56,57,61,64,71],[38,45,52,57,61,66,69]], [5,4,3,6,5,3,4,3], 1450),
 ('pine',1.5,[[35,42,49,50,54,61,66],[31,38,45,47,50,57,62],[38,45,52,54,57,61,66],[33,40,47,49,52,59,64]], [3,4,5,4,6,5,4,3], 880)]
for name,beat,chords,pattern,cutoff in songs:
    length=int(64*beat*RATE)
    time=np.arange(length)/RATE
    audio=np.zeros((length,2))
    def note(midi,at,level,pad=False):
        start=int(at*RATE)
        t=np.arange(min(length-start,int(beat*(12 if pad else 7)*RATE)))/RATE
        f=freq(midi)
        pan=rng.uniform(-.75,.75)
        for channel in [0,1]:
            phase=PI2*(t*f*(1+(channel-.5)*.00096)+.018*np.sin(PI2*t*.41))
            if pad:
                envelope=np.sin(np.minimum(1,t/beat/2)*np.pi/2)**2*np.exp(-t/beat/9)*np.minimum(1,(len(t)/RATE-t)/beat/3)
                sound=np.sin(phase)+.17*np.sin(phase*2)+.066*np.sin(phase*3)
            else:
                envelope=(1-np.exp(-t/.016))*np.exp(-t/beat/1.53)*np.minimum(1,(len(t)/RATE-t)*4)
                sound=np.sin(phase)+np.exp(-t*1.3)*(.34*np.sin(phase*2.002)+.085*np.sin(phase*4.09))
            audio[start:start+len(t),channel]+=level*(1+pan*(channel-.5))*sound*envelope
    for bar,chord in enumerate(chords+chords):
        for i,k in enumerate(chord[:4]): note(k,(bar*8+i*.25)*beat,.117 if i==0 else .089,True)
        for j,k in enumerate([0,2.5,4,6.5] if name!='pine' else [0,3.5,7]):
            if bar==7 and j>1: continue
            note(chord[pattern[(bar*3+j)%8]]+(12 if bar in [2,5] and j==2 else 0),(bar*8+k)*beat,rng.uniform(.077,.163))
    for channel in [0,1]:
        breeze=sosfilt(butter(3,[110,cutoff],btype='bandpass',fs=RATE,output='sos'),rng.normal(size=length))
        swell=.1+.9*(.5+.5*np.sin(time*PI2/(7*beat)+channel*.31-.5))**2
        audio[:,channel]+=breeze/np.std(breeze)*.038*swell
    for delay,vol in [(.75,.22),(1.5,.12),(.063,.13),(.136,.07)]:
        n=int(delay*beat*RATE)
        audio[n:]+=audio[:-n,::-1]*vol
    audio*=np.minimum(1,np.minimum(time, (length/RATE-time)/3))[:,None]
    audio*=.83/np.max(np.abs(audio))
    dest=out/(name+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ac','2','-ar',str(RATE),'-i','-','-codec:a','libmp3lame','-b:a','112k',str(dest)],input=audio.astype('<f4').tobytes(),check=True)
    raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(dest),'-ac','1','-f','f32le','-'])
    mono=np.frombuffer(raw,dtype='<f4')
    rms=np.array([np.sqrt(np.mean(chunk**2)) for chunk in np.array_split(mono,86)])
    waveforms[name]=np.round((rms/rms.max())**1.65*100).astype(int).tolist()
    print(name,len(mono)/RATE,round(20*np.log10(np.sqrt(np.mean(mono**2))),2),'dBFS')
(out/'waves.json').write_text(json.dumps(waveforms,indent=2))
