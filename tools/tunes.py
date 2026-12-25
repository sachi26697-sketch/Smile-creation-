# Makes the three built-in tunes from scratch (no samples, no recordings). "Happy Birthday" is in the public domain.
import numpy as np, sys
R=44100; rng=np.random.default_rng(3)
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def f(n): return 440*2**((N[n[:-1]]+12*(int(n[-1])+1)-69)/12)
def put(b,t,x,g=1,pan=.5):
    i=int(t*R); L=b.shape[1]; idx=(np.arange(len(x))+i)%L  # tails wrap, so the loop has no gap
    np.add.at(b[0],idx,x*g*np.cos(pan*np.pi/2)); np.add.at(b[1],idx,x*g*np.sin(pan*np.pi/2))
def box(n,d=1.9):
    t=np.arange(int(R*d))/R; w=f(n); return sum(a*np.sin(2*np.pi*w*m*t)*np.exp(-t*k) for a,m,k in[(1,1,2.4),(.42,2,3.6),(.3,4.07,7),(.12,6.8,13)])*np.minimum(1,t*400)
def pluck(n,d=1.6,br=.5):
    w=f(n); p=int(R/w); x=rng.uniform(-1,1,p); out=np.empty(int(R*d)); x=np.convolve(np.r_[x,x[:4]],np.ones(5)/5,'valid')
    for i in range(0,len(out),p):
        k=min(p,len(out)-i); out[i:i+k]=x[:k]; x=.997*((1-br)*x+br*np.roll(x,1))
    return out*np.minimum(1,np.arange(len(out))/60)*np.linspace(1,0,len(out))**.6
def reed(n,d):
    t=np.arange(int(R*d))/R; w=f(n); v=1+.004*np.sin(2*np.pi*5.2*t)*np.minimum(1,t*2); ph=2*np.pi*w*np.cumsum(v)/R
    e=np.minimum(1,t/.07)*np.minimum(1,(d-t)/.12); return sum(np.sin(ph*k*(1+dt))/k**1.15 for k in range(1,9) for dt in(0,.0022))*e*.5
def save(b,name,peak=.82):
    # soft room, wrapped
    for ms,g in((61,.16),(97,.12),(143,.08)): b=b+np.roll(b[::-1],int(R*ms/1000),1)*g
    b=np.tanh(b/np.abs(b).max()*1.25)*peak; (b.T*32767).astype('<i2').tofile(name+'.raw'); print(name,b.shape[1]/R,'s',np.sqrt((b**2).mean()).round(3))
# birthday, music box, 3/4
q=60/104; M=[('C5',.75),('C5',.25),('D5',1),('C5',1),('F5',1),('E5',2),('C5',.75),('C5',.25),('D5',1),('C5',1),('G5',1),('F5',2),('C5',.75),('C5',.25),('C6',1),('A5',1),('F5',1),('E5',1),('D5',1),('A#5',.75),('A#5',.25),('A5',1),('F5',1),('G5',1),('F5',2)]
ch=[('F3','A3','C4'),('C3','G3','A#3'),('C3','G3','A#3'),('F3','A3','C4'),('F3','A3','C4'),('A#3','D4','F4'),('F3','A3','C4'),('F3','A3','C4')]
b=np.zeros((2,int(R*q*50)))
for rep in(0,1):
    t=(rep*25)*q
    for n,d in M:
        put(b,t,box(n),.5,.55)
        if rep: put(b,t,box(n[:-1]+str(int(n[-1])+1),1.2),.13,.25)
        t+=d*q
    for i,c in enumerate(ch):
        for k in range(3): put(b,(rep*25+1+i*3+k)*q,box(c[0] if k==0 else c[k],1.6),.24 if k==0 else .15,.4)
save(b,'birthday')
# waltz, old-film mood: reed melody, plucked bass and chords (own melody)
q=60/126; bars=[('A2','C4','E4'),('A2','C4','E4'),('D3','F4','A4'),('D3','F4','A4'),('G2','B3','F4'),('G2','B3','F4'),('C3','E4','G4'),('C3','E4','G4'),('F2','A3','C4'),('F2','A3','C4'),('D3','F4','A4'),('B2','D4','F4'),('E2','G#3','D4'),('E2','G#3','D4'),('A2','C4','E4'),('E2','G#3','D4')]
mel=[('E5',2),('D#5',.5),('E5',.5),('C5',2),('A4',1),('F5',2),('E5',1),('D5',3),('D5',2),('C5',.5),('D5',.5),('B4',2),('G4',1),('E5',2),('D5',1),('C5',3),('C5',1),('A4',1),('C5',1),('F5',2),('E5',1),('D5',1),('F5',1),('A5',1),('G#5',2),('F5',1),('E5',2),('D5',.5),('C5',.5),('B4',2),('G#4',1),('A4',3),('B4',1),('C5',1),('D5',1)]
b=np.zeros((2,int(R*q*96)))
for rep in(0,1):
    for i,c in enumerate(bars):
        t=(rep*48+i*3)*q; put(b,t,pluck(c[0],1.4),.55,.5)
        for k in(1,2):
            for j,n in enumerate(c[1:]): put(b,t+k*q+j*.012,pluck(n,.7),.24,.3+.4*j)
    t=rep*48*q
    for n,d in mel:
        put(b,t,reed(n,d*q*.97),.15 if rep==0 else .13,.5)
        if rep: put(b,t,box(n[:-1]+str(int(n[-1])+1),1.3),.1,.7)
        t+=d*q
save(b,'waltz')
# news: pulsing strings, drums, a four-note call
q=60/132; b=np.zeros((2,int(R*q*32))); pat=['D3','D3','F3','D3','A#2','A#2','C3','C3']
def saw(n,d):
    t=np.arange(int(R*d))/R; w=f(n); return sum(np.sin(2*np.pi*w*k*(1+x)*t)/k for k in range(1,12) for x in(0,.003))*np.exp(-t*7)*np.minimum(1,t*300)*.4
def drum():
    t=np.arange(int(R*.5))/R; return np.sin(2*np.pi*(52*t+9*(1-np.exp(-t*22))))*np.exp(-t*8)
def tick():
    t=np.arange(int(R*.07))/R; return np.diff(rng.uniform(-1,1,len(t)+1))*np.exp(-t*60)
for beat in range(32):
    n=pat[beat//4]
    for k in range(4):
        put(b,(beat+k/4)*q,saw(n,.3),.2 if k else .32,.35); put(b,(beat+k/4)*q,saw(n[:-1]+str(int(n[-1])+1),.25),.1,.7); put(b,(beat+k/4)*q,tick(),.07 if k%2 else .12,.6)
    put(b,beat*q,drum(),.8 if beat%2==0 else .5)
for i in(0,1):
    for n,s,d in[('D5',0,.5),('A5',.5,1.5),('G5',2,.5),('F5',2.5,1.5),('E5',4,.5),('F5',4.5,.5),('D5',5,3)]:
        for o in(0,-1): put(b,(i*16+s)*q,reed(n[:-1]+str(int(n[-1])+o),d*q),.12,.5)
save(b,'news')
