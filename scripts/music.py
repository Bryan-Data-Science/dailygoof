"""Render original arrangements locally with libfluidsynth, TimGM6mb and ffmpeg."""
import ctypes as c
from pathlib import Path
import subprocess

lib=c.CDLL('libfluidsynth.so.3')
ptr=c.c_void_p
lib.new_fluid_settings.restype=lib.new_fluid_synth.restype=ptr
settings=ptr(lib.new_fluid_settings())
synth=ptr(lib.new_fluid_synth(settings))
font=lib.fluid_synth_sfload(synth,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)
assert font>=0
rate=44100
events=[]

def note(at,key,duration,velocity=90,channel=0):
    events.append((at,velocity,channel,key))
    events.append((at+duration,0,channel,key))

def render(game,bpm,beats,programs):
    lib.fluid_synth_system_reset(synth)
    for ch,program in enumerate(programs):
        lib.fluid_synth_program_select(synth,ch,font,0,program)
    pcm=bytearray()
    pos=0
    for at,vel,ch,key in sorted(events)+[(beats,0,0,0)]:
        n=round(rate*60*at/bpm)-pos
        if n>0:
            data=(c.c_short*(2*n))()
            lib.fluid_synth_write_s16(synth,n,data,0,2,data,1,2)
            pcm.extend(bytes(data))
            pos+=n
        if vel: lib.fluid_synth_noteon(synth,ch,key,vel)
        else: lib.fluid_synth_noteoff(synth,ch,key)
    events.clear()
    out=Path('public/games')/game/'theme.mp3'
    filters=f'loudnorm=I=-19:TP=-2:LRA=9,afade=t=out:st={beats*60/bpm-.12}:d=0.12'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','44100','-ac','2','-i','-','-af',filters,'-ar','44100','-b:a','128k',out],input=pcm,check=True)

# A syncopated two-step, alternating stride bass and short piano chords.
C=(36,[52,55,60])
F=(41,[53,57,60])
G=(43,[53,55,59,62])
A=(45,[52,55,57,61])
D=(38,[50,54,57,60])
for bar,((bass,chord),melody) in enumerate([
 (C,[76,79,0,81,0,79,76,72]),(C,[75,76,79,0,84,0,79,76]),
 (G,[74,77,0,79,0,77,74,71]),(G,[73,74,77,0,83,0,81,79]),
 (C,[76,79,0,81,0,79,76,72]),(A,[73,76,0,79,81,0,79,76]),
 (D,[74,78,81,0,84,0,81,78]),(G,[79,0,0,74,0,77,76,74]),
 (C,[72,76,79,84,0,79,81,84]),(C,[88,0,84,79,0,76,79,82]),
 (F,[81,84,0,86,0,84,81,77]),(F,[76,77,81,0,84,0,86,84]),
 (C,[83,84,0,79,0,76,79,72]),(D,[74,78,81,0,84,0,81,78]),
 (G,[79,0,83,0,86,84,83,79]),(C,[84,0,0,79,84,0,0,0])]):
    start=bar*2
    for j,k in enumerate([bass,bass+7]):
        note(start+j,k,.34,91)
        for i,n in enumerate(chord):note(start+j+.5+.007*i,n,.18,67+i*3)
    for j,n in enumerate(melody):
        if n:
            t=start+j*.25+(.027 if j%2 else 0)
            length=.38 if j<7 and not melody[j+1] else .18
            note(t,n,length,101 if j%2 else 96)
            if j in (0,3,6):note(t,n-12,length*.82,69)
render('hotdog-boy',108,32,[0,0])

# The 1908 public-domain chorus opening, with an original organ turnaround.
for bar,((bass,chord),notes) in enumerate([
 (C,[60,72,69]),(C,[67,64,67]),(G,[62,0,0]),(G,[0,0,0]),
 (C,[60,72,69]),(C,[67,64,67]),(G,[67,0,0]),(G,[0,0,0]),
 (F,[69,72,77]),(C,[76,72,67]),(D,[66,69,74]),(G,[71,0,67]),
 (C,[72,0,67]),(F,[69,72,77]),(G,[76,74,71]),(C,[72,0,0])]):
    start=bar*3
    note(start,bass,1.55,90,2)
    for j in [1,2]:
        for n in chord:note(start+j,n,.48,63,1)
    for j,n in enumerate(notes):
        if not n:continue
        length=2.72 if notes[1:]==[0,0] else 1.84 if j==0 and not notes[1] else .89
        note(start+j,n+12,length,96)
        note(start+j,n,length,74,3)
    if bar in (3,7):
        for j,n in enumerate([67,71,74,77,76,74]):note(start+j*.5,n,.38,76,1)
render('homerundle',155,48,[16,17,32,16])
