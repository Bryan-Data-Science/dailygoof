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

# A breezy marimba melody over nylon guitar, acoustic bass and brushed percussion.
for bar,(root,chord,melody) in enumerate([
 (41,[57,60,64,67],[72,0,69,72,76,0,74,0]),
 (43,[55,58,62,65],[70,74,0,77,0,74,72,0]),
 (45,[57,60,64,67],[69,0,72,76,79,0,76,0]),
 (38,[54,60,64,69],[78,0,0,74,0,72,69,0]),
 (43,[55,58,62,65],[70,0,74,77,81,0,79,0]),
 (36,[55,58,62,64],[76,79,0,76,0,74,0,70]),
 (41,[57,60,62,65],[69,0,72,0,77,0,0,0]),
 (36,[55,58,62,64],[0,0,67,70,72,0,76,0]),
 (41,[57,60,64,67],[81,0,79,76,0,72,69,0]),
 (43,[55,58,62,65],[70,0,74,77,0,79,77,0]),
 (45,[57,60,64,67],[76,0,72,0,69,72,0,76]),
 (38,[54,60,64,69],[78,0,81,0,0,78,74,0]),
 (43,[55,58,62,65],[77,0,74,70,0,67,69,70]),
 (36,[55,58,62,64],[72,0,76,0,79,0,82,0]),
 (41,[57,60,62,65],[81,0,77,72,0,69,0,0]),
 (36,[55,58,62,64],[0,67,70,0,74,0,0,0])]):
    start=bar*4
    note(start,root,1.52,82,2)
    note(start+2,root+7,1.33,74,2)
    for beat in [0,1.5,2.5,3.5] if bar%2==0 else [.5,1,2,3]:
        for i,k in enumerate(chord):
            note(start+beat+.014*i,k,.32,62-i*3,1)
    for j,n in enumerate(melody):
        if n: note(start+j*.5,n,.44,89 if j%2==0 else 78)
        note(start+j*.5,42,.11,33 if j%2==0 else 47,9)
    for beat in [1,3]: note(start+beat,37,.11,53,9)
render('half-empty',116,64,[12,24,32])

# High Moon. A minor-key fairground waltz with a descending bass and distant bells.
for bar,(root,chord,melody) in enumerate([
 (38,[53,57,62],[74,0,69,72,70,69]),(38,[53,57,62],[65,0,62,0,0,0]),
 (34,[53,58,62],[70,0,65,69,67,65]),(33,[52,55,61],[64,0,61,0,0,0]),
 (38,[53,57,62],[62,65,69,0,74,0]),(36,[52,55,60],[72,0,67,0,64,0]),
 (34,[53,58,62],[65,0,70,69,67,65]),(33,[52,55,61],[64,0,0,0,61,0]),
 (38,[53,57,62],[74,0,77,76,74,69]),(41,[53,57,60],[72,0,69,0,65,0]),
 (43,[55,58,62],[70,0,74,72,70,67]),(33,[52,55,61],[69,0,64,0,61,0]),
 (34,[53,58,62],[62,65,70,0,74,0]),(31,[50,55,58],[79,0,77,0,74,0]),
 (33,[52,55,61],[76,0,73,69,67,64]),(38,[53,57,62],[62,0,0,0,0,0])]):
    start=bar*3
    note(start,root,2.86,75,0)
    note(start,root+12,.6,88,1)
    for beat in (1,2):
        for k in chord: note(start+beat,k,.28,61 if beat==1 else 48,1)
    for j,n in enumerate(melody):
        if n:
            note(start+j*.5,n,.86 if j<5 and not melody[j+1] else .42,77,2)
            if j==0:note(start,n+12,1.46,54,3)
    if bar%4==3:note(start+2,root+12,.82,74,4)
    note(start,41,.5,54,9)
    if bar%2: note(start+2.5,37,.14,39,9)
render('high-moon',112,48,[43,45,71,8,47])

# Christmas Drive-By. A sleigh ride in G with glockenspiel, flute and pizzicato strings.
for bar,(bass,chord,tune) in enumerate([
 (43,[55,59,62],[71,74,79,0,78,76,74,0]),(40,[55,59,64],[71,74,76,0,74,0,71,0]),
 (36,[55,60,64],[72,76,79,0,81,0,79,76]),(38,[54,57,62],[78,0,74,0,69,71,72,0]),
 (43,[55,59,62],[71,74,79,0,78,76,74,0]),(35,[54,59,62],[83,0,81,79,78,0,74,0]),
 (36,[55,60,64],[76,0,72,0,71,72,74,76]),(38,[54,57,60],[74,0,0,0,69,0,71,0]),
 (40,[55,59,64],[79,0,79,81,83,0,79,76]),(35,[54,59,62],[78,0,78,79,81,0,78,74]),
 (36,[55,60,64],[76,0,76,78,79,0,76,72]),(38,[54,57,60],[74,0,0,0,72,71,69,0]),
 (43,[55,59,62],[71,74,79,0,78,76,74,0]),(36,[55,60,64],[72,76,81,0,79,0,76,0]),
 (38,[54,57,60],[74,0,78,0,81,79,78,74]),(43,[55,59,62],[79,0,0,0,0,0,74,0])]):
    start=bar*4
    for i in range(2):
        note(start+i*2,bass+7*i,.65,76,0)
        for n in chord:note(start+i*2+1,n,.34,66,1)
    for j,k in enumerate(tune):
        if k:
            length=.73 if j<7 and not tune[j+1] else .34
            note(start+j*.5,k,length,75,2)
            if j%2==0:note(start+j*.5,k,.88,61,3)
        note(start+j*.5,54,.14,37 if j%2 else 49,9)
    if bar%4==3:note(start+3,81,.32,43,9)
render('christmas-drive-by',142,64,[43,45,73,9])

# Fishin and Hoop Shot share a sixteen-bar form with two different grooves.
for fishing in (True,False):
    for bar,(root,chord) in enumerate([
        (41,[57,60,64]),(41,[57,60,62]),(43,[55,58,62]),(36,[55,58,64]),
        (41,[57,60,64]),(38,[53,57,60]),(43,[53,58,62]),(36,[55,58,64]),
        (34,[53,57,62]),(33,[52,55,60]),(38,[53,57,60]),(43,[53,58,62]),
        (34,[53,57,62]),(36,[55,58,62]),(41,[57,60,64]),(36,[55,58,64])]):
        start=bar*4
        for j in (0,2):
            note(start+j,root+(7 if j==2 and fishing else 0),1.35,78,0)
            for k in chord:
                note(start+j+(.5 if fishing else .78),k,.5,60,1)
        if fishing:
            lead=([2,1,None,0,1,None,2,None],[1,None,0,None,None,1,None,0],
                  [0,1,2,None,None,2,1,None],[0,None,None,None,1,0,None,None])[bar%4]
            for i,v in enumerate(lead):
                if v is not None:note(start+i*.5,chord[v]+12,.42,69,2)
            for i in range(8):note(start+i*.5,70,.12,37+i%2*11,9)
            note(start+3,37,.13,51,9)
        else:
            for i in (0,1.75,2.5):note(start+i,36,.22,96,9)
            for i in (1,3):note(start+i,38,.15,86,9)
            for i in range(8):note(start+i*.5+(i%2)*.04,42,.08,50+i%2*20,9)
            for i,j in enumerate(([0,2,1,0],[2,1,0,2],[1,0,1,2],[0,1,0,1])[bar%4]):
                note(start+[0,.75,1.5,2.75][i],chord[j]+12,.24 if i!=3 else .7,69,2)
    if fishing:render('fishin',116,64,[32,24,114])
    else:render('hoop-shot',98,64,[33,4,26])

# Cat Burglar, a tiptoeing pizzicato line answered by a low reed.
for bar,root in enumerate([45,45,50,52,45,48,47,40]):
    start=bar*4
    for i,pitch in enumerate([0,7,12,7]):
        note(start+i,root+pitch,.34,80,1)
    for i,pitch in enumerate([12,15,19,18,19,15] if bar%2==0 else [19,18,15,14,12,7]):
        note(start+[0,.75,1.25,2,2.5,3.5][i],root+pitch,.29,86)
    note(start+1.5,root+3,.31,65,2)
    note(start+3,root+7,.31,65,2)
render('cat-burglar',112,32,[45,32,71])

# Wave Jumper, bright steel drums over offbeat guitar.
for bar,root in enumerate([48,53,48,55,48,53,55,48]):
    start=bar*4
    for i in range(4):
        note(start+i,root-12+7*(i%2),.54,84,1)
        for n in [4,7,12]:note(start+i+.5,root+n,.28,66,2)
    for i,n in enumerate(([16,19,21,19,16,12],[12,14,16,19,14,12])[bar%2]):
        note(start+[0,.5,1.25,2,2.75,3.5][i],root+n,.34,82)
render('wave-jumper',124,32,[114,33,24])

# Hypnotize, long overlapping chords without a competing rhythmic pulse.
for bar,root in enumerate([50,46,48,45,50,53,48,45]):
    for i,n in enumerate([0,7,15 if root==50 else 16,24]):
        note(bar*4+i*.16,root+n,3.4,55,1)
    note(bar*4+.25,root+19,3,56)
render('hypnotize',69,32,[10,89])
