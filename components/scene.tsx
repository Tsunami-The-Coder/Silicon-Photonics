'use client';

import { Component, Suspense, createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Edges, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { channels, parts, type PartId, type ViewMode } from '@/lib/content';
import type { PartPhoto } from '@/lib/part-photos';
import { PartPhotoCallout } from './part-photo';

type V3 = [number,number,number];
export type GuideFocus = 'assembly' | 'pic' | 'receive';
export type SceneProps = {
  mode:ViewMode; selected?:PartId; onSelect?:(id:PartId)=>void;
  explode?:number; lift?:number; hidden?:PartId[]; activeChannels?:boolean[];
  labels?:boolean; playing?:boolean; autoRotate?:boolean; resetToken?:number;
  top?:boolean; focus?:GuideFocus; reducedMotion?:boolean; photo?:PartPhoto;
};
const accent = '#b5a3f5';
const optical = '#8edfea';
const stageColor = '#111217';
const gold = '#d6ad70';
const inactiveChannel = '#383945';
const LabelLayer=createContext<RefObject<HTMLDivElement|null>|null>(null);

const PhotoLayer = createContext<RefObject<HTMLDivElement | null> | null>(null);

function projectAnchor(anchor: THREE.Group, camera: THREE.Camera, point: THREE.Vector3) {
  anchor.getWorldPosition(point).project(camera);
  return Math.abs(point.z) <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1;
}

function PhotoPoint({ at }: { at: V3 }) {
  const layer = useContext(PhotoLayer);
  const anchor = useRef<THREE.Group>(null);
  const point = useMemo(() => new THREE.Vector3(), []);
  const { camera, size } = useThree();
  useFrame(() => {
    const overlay = layer?.current;
    if (!overlay || !anchor.current) return;
    if (!projectAnchor(anchor.current, camera, point)) {
      delete overlay.dataset.projected;
      return;
    }

    // The percentage endpoints match the scene viewport and the CSS position of the circle.
    const x = `${(point.x * .5 + .5) * 100}%`;
    const y = `${(-point.y * .5 + .5) * 100}%`;
    const line = overlay.querySelector('line');
    const dot = overlay.querySelector('svg circle');
    line?.setAttribute('x1', x);
    line?.setAttribute('y1', y);
    dot?.setAttribute('cx', x);
    dot?.setAttribute('cy', y);
    // Match the CSS photo size on each layout without forcing a layout read per frame.
    const compact = size.width < 460;
    line?.setAttribute('x2', String(size.width - (compact ? 51 : 72)));
    line?.setAttribute('y2', String(compact ? 102 : 127));
    overlay.dataset.projected = 'true';
  });
  return <group ref={anchor} position={at} />;
}


function Slab({at=[0,0,0],size,color,selected=false,metal=.45,children}:{at?:V3;size:V3;color:string;selected?:boolean;metal?:number;children?:ReactNode}) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.4} metalness={metal}/>
    <Edges threshold={20} color={selected ? accent : '#9293a6'} opacity={selected ? 1 : .28} transparent/>{children}
  </mesh>;
}
function Label({at,id,children,selected,onSelect}:{at:V3;id:PartId;children:ReactNode;selected?:PartId;onSelect?:SceneProps['onSelect']}) {
  const layer=useContext(LabelLayer); const anchor=useRef<THREE.Group>(null); const element=useRef<HTMLElement|null>(null);
  const {camera,size}=useThree(); const position=useMemo(()=>new THREE.Vector3(),[]);
  useEffect(()=>{
    if(!layer?.current)return;
    const el=document.createElement(onSelect?'button':'span');
    el.className=`model-label ${selected===id?'selected':''}`;el.textContent=String(children);
    const click=()=>onSelect?.(id);el.addEventListener('click',click);layer.current.appendChild(el);element.current=el;
    return()=>{el.removeEventListener('click',click);el.remove();element.current=null;};
  },[layer,id,children,selected,onSelect]);
  useFrame(()=>{
    if(!anchor.current||!element.current)return;
    element.current.style.display=projectAnchor(anchor.current,camera,position)?'block':'none';
    element.current.style.left=`${(position.x*.5+.5)*size.width}px`;element.current.style.top=`${(-position.y*.5+.5)*size.height}px`;
  });
  return <group ref={anchor} position={at}/>;
}
function Clickable({id,onSelect,hidden,children}:{id:PartId;onSelect?:SceneProps['onSelect'];hidden?:PartId[];children:ReactNode}) {
  if (hidden?.includes(id)) return null;
  const interactive=!!onSelect;
  const over=(e:ThreeEvent<PointerEvent>)=>{if(interactive){e.stopPropagation();document.body.style.cursor='pointer';}};
  return <group onClick={e=>{if(interactive && e.delta <= 5){e.stopPropagation();onSelect(id);}}} onPointerOver={over} onPointerOut={()=>{if(interactive)document.body.style.cursor='auto';}}>{children}</group>;
}
function Contacts({at,cols=12,rows=10,spacing=.38,radius=.075}:{at:V3;cols?:number;rows?:number;spacing?:number;radius?:number}) {
  const ref=useRef<THREE.InstancedMesh>(null);
  useEffect(()=>{
    if(!ref.current)return;
    const matrix=new THREE.Matrix4();
    for(let x=0;x<cols;x++)for(let z=0;z<rows;z++){
      matrix.makeTranslation((x-(cols-1)/2)*spacing,0,(z-(rows-1)/2)*spacing);
      ref.current.setMatrixAt(x*rows+z,matrix);
    }
    ref.current.instanceMatrix.needsUpdate=true;
  },[cols,rows,spacing]);
  return <instancedMesh ref={ref} args={[undefined,undefined,cols*rows]} position={at} castShadow>
    <sphereGeometry args={[radius,8,6]}/><meshStandardMaterial color={gold} metalness={.9} roughness={.3}/>
  </instancedMesh>;
}
function Curve({points,color,radius=.035,opacity=1,animated=false,playing=true,channel=0}:{points:V3[];color:string;radius?:number;opacity?:number;animated?:boolean;playing?:boolean;channel?:number}) {
  const pointKey=points.flat().join(',');
  // Preserve geometry across camera/selection updates; rebuild only when the path changes.
  const curve=useMemo(()=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),[pointKey]);
  const geometry=useMemo(()=>new THREE.TubeGeometry(curve,48,radius,5,false),[curve,radius]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const ref=useRef<THREE.Group>(null); const t=useRef(0);
  useFrame((_,delta)=>{
    if(!ref.current)return;
    if(playing)t.current+=Math.min(delta,.05)*.12;
    ref.current.children.forEach((child,i)=>curve.getPoint((t.current+i/5+channel*.13)%1,child.position));
  });
  return <group>
    <mesh geometry={geometry}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.35} transparent opacity={opacity} roughness={.4}/></mesh>
    {animated&&<group ref={ref}>{Array.from({length:5},(_,i)=><mesh key={i}><sphereGeometry args={[radius*2.1,7,6]}/><meshBasicMaterial color={color}/></mesh>)}</group>}
  </group>;
}
function SurfaceText({text,at,size=.28,color='#e3e3eb'}:{text:string;at:V3;size?:number;color?:string}) {
  const tex=useMemo(()=>{
    const c=document.createElement('canvas');c.width=1024;c.height=128;
    const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.font='500 58px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,64);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  },[text,color]);
  useEffect(()=>()=>tex.dispose(),[tex]);
  return <mesh position={at} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[size*8,size]}/><meshBasicMaterial map={tex} transparent depthWrite={false}/></mesh>;
}
function PackageModel(props:SceneProps) {
  const {selected,onSelect,hidden,labels,playing,activeChannels=channels.map(()=>true),lift=0}=props;
  const e=props.explode??0;
  const raised=(id:PartId)=>selected===id?lift:0;
  const substrateY=raised('substrate'), interY=.55+e*1.9+raised('interposer'), dieY=1.15+e*4.4;
  const bumpY=.95+e*3.2+raised('bumps');
  const opticalY=dieY+raised('engine');
  const show=(id:PartId)=>!hidden?.includes(id);
  const photoPoints: Partial<Record<PartId, V3>> = {
    substrate: [0, substrateY + .24, 5.5], interposer: [6.5, interY + .19, 4.1],
    bumps: [0, bumpY + .075, 1.9], gpu: [0, dieY + raised('gpu') + .41, 0],
    engine: [5.5, opticalY + .23, 0], eic: [3.75, opticalY + raised('eic') + .24, 0],
    laser: [-11.8, 1.05, -3.8], fibers: [7, opticalY + .5, 4.4],
  };
  const photoPoint = props.photo && selected && show(selected) && (selected !== 'eic' || show('engine'))
    ? photoPoints[selected] : undefined;
  const tracePoints=useMemo(()=>Array.from({length:15},(_,i)=>{
    const z=-3.9+i*.55;
    return [[-6.6,0,z],[-4,0,z],[-3.5,0,z*.75],[-2.1,0,z*.75]] as V3[];
  }),[]);
  return <group>
    {photoPoint && <PhotoPoint at={photoPoint} />}
    <Clickable id="substrate" {...{onSelect,hidden}}><group position={[0,substrateY,0]}>
      <Slab size={[17,.48,11.5]} color="#373249" selected={selected==='substrate'}/>
      <Slab at={[0,-.28,0]} size={[16.8,.08,11.3]} color="#24212e"/>
      <Contacts at={[0,-.42,0]} cols={21} rows={14} spacing={.7} radius={.095}/>
      {[-1,1].map(s=><group key={s}>{Array.from({length:24},(_,i)=><Slab key={i} at={[s*8.15,.26,-5+i*.43]} size={[.3,.025,.13]} color={gold}/>)}</group>)}
      <SurfaceText text="3D VISUAL  /  CPO CONCEPT  /  REV.01" at={[0,.255,5.2]} size={.27}/>
    </group></Clickable>
    <Clickable id="interposer" {...{onSelect,hidden}}><group position={[0,interY,0]}>
      <Slab size={[14.5,.28,9.3]} color="#5b5969" selected={selected==='interposer'}/>
      <Slab at={[0,.16,0]} size={[14.3,.025,9.1]} color="#3d3d4c"/>
      {tracePoints.map((ps,i)=><group key={i}>{[-1,1].map(s=><Curve key={s} points={ps.map(([x,y,z])=>[x*s,y+.19,z])} color={i%3===0?gold:'#85869a'} radius={.018} opacity={.75}/>)}</group>)}
      {[-1,1].map(s=><group key={s}>{Array.from({length:12},(_,i)=><Slab key={i} at={[-3+i*.55,.2,s*3.8]} size={[.32,.1,.18]} color={i%3===0?'#ad956c':'#5b5e6d'}/>)}</group>)}
    </group></Clickable>
    <Clickable id="bumps" {...{onSelect,hidden}}><group position={[0,bumpY,0]}>
      <Contacts at={[0,0,0]} cols={13} rows={12} spacing={.38}/>
      {[-1,1].map(s=><Contacts key={s} at={[s*5.2,0,0]} cols={5} rows={11} spacing={.4}/>) }
    </group></Clickable>
    <Clickable id="gpu" {...{onSelect,hidden}}><group position={[0,dieY+raised('gpu'),0]}>
      <Slab size={[5.7,.48,5.8]} color="#a5a8b6" selected={selected==='gpu'}/>
      <Slab at={[0,.27,0]} size={[5.45,.07,5.55]} color="#8c8e9c"/>
      <Slab at={[0,.33,0]} size={[5.24,.06,5.32]} color="#242633"/>
      {Array.from({length:8},(_,i)=><group key={i}>{Array.from({length:8},(_,j)=><Slab at={[-2.2+i*.62,.38,-2.2+j*.62]} key={j} size={[.55,.018,.55]} color={(i+j)%3===0?'#646679':'#4d4e60'} />)}</group>)}
      <Slab at={[0,.405,0]} size={[3.4,.03,1.2]} color="#242433"/>
      <SurfaceText text="COMPUTE DIE" at={[0,.428,0]} size={.38}/>
    </group></Clickable>
    {show('engine')&&[-1,1].map(s=><group key={s} position={[0,dieY+raised('engine'),0]}>
      <Clickable id="engine" {...{onSelect,hidden}}><group position={[s*5.5,0,0]}>
        <Slab size={[2.25,.3,5.3]} color="#50416c" selected={selected==='engine'}/>
        <Slab at={[0,.16,0]} size={[2.05,.025,5.05]} color="#2e2a46"/>
        {channels.map((ch,i)=><group key={i}>
          <Curve points={[[-.65,.2,-2.3],[-.65,.2,0],[-.65,.2,2.3]]} color={ch.color} radius={.025} opacity={activeChannels[i]?.7:.12}/>
          <mesh position={[.1,.21,-1.5+i*.9]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.24,.035,6,24]}/><meshStandardMaterial color={ch.color} emissive={ch.color} emissiveIntensity={activeChannels[i]?.45:0}/></mesh>
          <Slab at={[.68,.23,-1.5+i*.9]} size={[.3,.07,.3]} color="#877399"/>
        </group>)}
        <SurfaceText text="PIC" at={[.25,.25,2.2]} size={.2}/>
      </group></Clickable>
      <Clickable id="eic" {...{onSelect,hidden}}><group position={[s*3.75,raised('eic'),0]}>
        <Slab size={[.9,.35,4.4]} color="#777a89" selected={selected==='eic'}/>
        <Slab at={[0,.2,0]} size={[.75,.06,4.2]} color="#434455"/>
        <SurfaceText text="EIC" at={[0,.24,0]} size={.13}/>
      </group></Clickable>
    </group>)}
    <Clickable id="laser" {...{onSelect,hidden}}><group position={[-11.8,.4,-3.8]}>
      <Slab size={[3.7,.8,2.5]} color="#6b6e7e" selected={selected==='laser'}/>
      <Slab at={[0,.48,0]} size={[3.4,.12,2.25]} color="#373846"/>
      {Array.from({length:9},(_,i)=><Slab key={i} at={[-1.4+i*.35,.65,0]} size={[.1,.25,2.1]} color="#606373"/>)}
      <Slab at={[1.9,.1,0]} size={[.3,.4,.6]} color={gold}/>
      <mesh position={[-1.4,.85,-.8]}><sphereGeometry args={[.08,8,8]}/><meshBasicMaterial color={optical}/></mesh>
    </group></Clickable>
    <Clickable id="fibers" {...{onSelect,hidden}}>
      <Curve points={[[-9.8,.5,-3.8],[-8,.8,-4.4],[-7,opticalY+.3,-4.4],[-5.9,opticalY+.2,-2.8]]} color={optical} radius={.095} opacity={.55}/>
      {channels.map((ch,i)=><group key={i}>
        <Curve points={[[-9.8,.5+i*.018,-3.8],[-8,1+i*.025,-4.4],[-7,opticalY+.3+i*.025,-4.4],[-5.9,opticalY+.2+i*.025,-2.8]]} color={activeChannels[i]?ch.color:inactiveChannel} radius={.018} animated={activeChannels[i]} playing={playing} channel={i}/>
      </group>)}
      {[-1,1].map(s=><group key={s}>
        <Curve points={[[s*5.5,opticalY+.1,2.8],[s*7,opticalY+.5,4.4],[s*10,1.1,5],[s*11.8,.8,5.8]]} color={optical} radius={.09} opacity={.55}/>
        {channels.map((ch,i)=><Curve key={i} points={s<0?[[s*5.5,opticalY+.15+i*.02,2.8],[s*7,opticalY+.5+i*.02,4.4],[s*10,1.1+i*.02,5],[s*11.8,.8+i*.02,5.8]]:[[s*11.8,.8+i*.02,5.8],[s*10,1.1+i*.02,5],[s*7,opticalY+.5+i*.02,4.4],[s*5.5,opticalY+.15+i*.02,2.8]]} color={activeChannels[i]?ch.color:inactiveChannel} radius={.018} animated={activeChannels[i]} playing={playing} channel={i}/>)}
        <Slab at={[s*12.2,.65,6.1]} size={[2,.8,1.4]} color="#414250"/>
        <SurfaceText text={s<0?'REMOTE RX':'REMOTE TX'} at={[s*12.2,1.07,6.1]} size={.18}/>
      </group>)}
    </Clickable>
    {labels&&<group>
      {show('gpu')&&<Label at={[0,dieY+raised('gpu')+1,0]} id="gpu" {...{selected,onSelect}}>COMPUTE DIE</Label>}
      {show('engine')&&<Label at={[5.5,opticalY+.5,-3.3]} id="engine" {...{selected,onSelect}}>OPTICAL ENGINE</Label>}
      {show('laser')&&<Label at={[-11.8,1.7,-4.1]} id="laser" {...{selected,onSelect}}>CW LASER SUPPLY</Label>}
      {show('interposer')&&<Label at={[6.5,interY+.25,4.1]} id="interposer" {...{selected,onSelect}}>ELECTRICAL INTERPOSER</Label>}
      {show('substrate')&&<Label at={[-5,substrateY+.1,5.7]} id="substrate" {...{selected,onSelect}}>PACKAGE SUBSTRATE</Label>}
    </group>}
  </group>;
}

function CircuitModel(props:SceneProps) {
  const {selected,onSelect,hidden,labels,playing,activeChannels=channels.map(()=>true),lift=0}=props;
  const e=props.explode??0;
  const top=.7+e*1.7;
  const raise=selected==='soi'?lift:0;
  const photoPoints: Partial<Record<PartId, V3>> = {
    soi: [0, .13 + e * .7, 5.4], waveguide: [-5, top + .035, 2.3],
    ring: [-1.7, top + .065, -1.26], receiveFilter: [1.1, top + .065, 3.05],
    wdm: [4.6, top + .16, -2], detector: [1.95, top + .17, 4.5],
  };
  const photoPoint = props.photo && selected && !hidden?.includes(selected) ? photoPoints[selected] : undefined;
  return <group position={[0,raise,0]}>
    {photoPoint && <PhotoPoint at={photoPoint} />}
    <Clickable id="soi" {...{onSelect,hidden}}><group>
      <Slab at={[0,-.4,0]} size={[18,.6,12]} color="#4d4e5d" selected={selected==='soi'}/>
      <Slab at={[0,.02+e*.7,0]} size={[17.9,.2,11.9]} color="#c9cbd8" metal={.08}/>
      <Slab at={[0,top-.23,0]} size={[17.8,.12,11.8]} color="#363146"/>
      <SurfaceText text="SILICON HANDLE" at={[0,-.085,5.5]} size={.29}/>
      <SurfaceText text="BURIED OXIDE / SiO2" at={[0,.14+e*.7,5.2]} size={.28} color="#282935"/>
    </group></Clickable>
    <group position={[0,top,0]}>
      <Clickable id="waveguide" {...{onSelect,hidden}}>
        <Slab at={[-1,0,-2]} size={[13,.07,.2]} color="#74a1ad" selected={selected==='waveguide'}/>
        <Slab at={[-1,0,2.3]} size={[13,.07,.2]} color="#74a1ad" selected={selected==='waveguide'}/>
      </Clickable>
      {channels.map((ch,i)=>{
        const x=-4.5+i*2.8;
        return <group key={i}>
          <Clickable id="ring" {...{onSelect,hidden}}><group position={[x,0,-1.26]}>
            <mesh rotation={[-Math.PI/2,0,0]} castShadow><torusGeometry args={[.62,.065,8,48]}/><meshStandardMaterial color={ch.color} emissive={ch.color} emissiveIntensity={selected==='ring' ? .8 : activeChannels[i] ? .35 : .04} metalness={.45}/></mesh>
            <mesh rotation={[-Math.PI/2,0,0]} position={[0,.03,0]}><torusGeometry args={[.85,.045,6,40,Math.PI*1.55]}/><meshStandardMaterial color={gold} metalness={.9} roughness={.3}/></mesh>
            <Slab at={[0,.05,1.35]} size={[1.1,.18,.55]} color="#777a89" selected={selected==='ring'}/>
            <Curve points={[[0,.1,.85],[0,.1,1.1]]} color={gold} radius={.035}/>
          </group></Clickable>
          <Clickable id="receiveFilter" {...{onSelect,hidden}}><group position={[x,0,3.05]}>
            <mesh rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.62,.065,8,48]}/><meshStandardMaterial color={ch.color} emissive={ch.color} emissiveIntensity={selected==='receiveFilter' ? .8 : activeChannels[i] ? .35 : 0}/></mesh>
            <Curve points={[[-.48,0,.76],[.62,0,.76],[.85,0,1.42]]} color="#74a1ad" radius={.036}/>
          </group></Clickable>
          <Clickable id="detector" {...{onSelect,hidden}}><group position={[x+.85,0,4.5]}>
            <Slab size={[.65,.22,.6]} color="#8c73b9" selected={selected==='detector'}/>
            <Slab at={[0,.14,0]} size={[.45,.07,.42]} color={activeChannels[i]?ch.color:inactiveChannel}/>
            <Curve points={[[0,.12,.25],[0,.12,.52],[0,.12,.75]]} color={gold} radius={.034}/>
            <Slab at={[0,.03,1]} size={[1.1,.15,.55]} color="#777a89"/>
            <SurfaceText text="TIA" at={[0,.12,1]} size={.19}/>
          </group></Clickable>
          <Clickable id="wdm" {...{onSelect,hidden}}>
            <Curve points={[[-8.8,.13+i*.035,-2],[-4,.13+i*.035,-2],[1,.13+i*.035,-2],[8.8,.13+i*.035,-2]]} color={activeChannels[i]?ch.color:inactiveChannel} radius={.022} animated={activeChannels[i]} playing={playing} channel={i}/>
            <Curve points={[[8.8,.13+i*.035,2.3],[x+1,.13+i*.035,2.3],[x,.13+i*.035,2.3],[x-.62,.13+i*.035,3.05],[x,.13+i*.035,3.67],[x+.65,.13+i*.035,3.72],[x+.85,.13+i*.035,4.5]]} color={activeChannels[i]?ch.color:inactiveChannel} radius={.023} animated={activeChannels[i]} playing={playing} channel={i}/>
          </Clickable>
          <SurfaceText text={`${ch.name} / ${ch.wavelength} nm`} at={[x,.02,-3.2]} size={.19} color={ch.color}/>
        </group>;
      })}
      <SurfaceText text="TX  /  CARRIER IN  >>>  MODULATED DATA OUT" at={[0,.04,-4.5]} size={.35}/>
      <SurfaceText text="RX  /  FILTERS  ←  REMOTE TX" at={[0,.04,1.25]} size={.31}/>
      <SurfaceText text="ILLUSTRATIVE WAVELENGTHS / MICRON FEATURES ENLARGED" at={[0,.04,-5.3]} size={.22}/>
      {labels&&<group>
        {!hidden?.includes('ring')&&<Label at={[-5,.8,-1.1]} id="ring" {...{selected,onSelect}}>TX MICRORING + DRIVER</Label>}
        {!hidden?.includes('wdm')&&<Label at={[5.4,.9,-2.4]} id="wdm" {...{selected,onSelect}}>SHARED WDM BUS → FIBER</Label>}
        {!hidden?.includes('waveguide')&&<Label at={[-6,.8,2.2]} id="waveguide" {...{selected,onSelect}}>RX WAVEGUIDE ← REMOTE TX</Label>}
        {!hidden?.includes('receiveFilter')&&<Label at={[.7,.7,3.05]} id="receiveFilter" {...{selected,onSelect}}>RX RING FILTER</Label>}
        {!hidden?.includes('detector')&&<Label at={[3.5,.8,4.8]} id="detector" {...{selected,onSelect}}>Ge DETECTOR → ELECTRICAL TIA</Label>}
      </group>}
    </group>
    {labels&&!hidden?.includes('soi')&&<Label at={[1,-.3,6.5]} id="soi" {...{selected,onSelect}}>SOI STACK · THICKNESS EXAGGERATED</Label>}
  </group>;
}

function CameraRig({ mode, top, resetToken, autoRotate, focus, reducedMotion }: SceneProps) {
  const controls=useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size }=useThree();
  const target=useRef(new THREE.Vector3(0,1.5,0));
  const destination=useRef(new THREE.Vector3(22,21,26));
  const transitioning=useRef(true);
  useEffect(() => {
    const origin: V3 = mode === 'package' ? [0, 1.5, 0] : [0, .5, 0];
    const angle: V3 = mode === 'package' ? [18, 18, 27] : [14, 17, 21];
    if (focus === 'assembly') {
      origin[0] = 3;
      angle.splice(0, 3, 15, 15, 21);
    } else if (focus === 'pic') {
      origin[2] = -1.7;
      angle.splice(0, 3, 11, 16, 17);
    } else if (focus === 'receive') {
      origin[2] = 3.25;
      angle.splice(0, 3, 8, 17, 16);
    }
    if (top) angle.splice(0, 3, .1, 34, .1);
    const portraitScale = Math.max(1, 1.05 * size.height / Math.max(1, size.width));
    target.current.set(...origin);
    destination.current.set(...angle).multiplyScalar(portraitScale).add(target.current);
    transitioning.current = true;
  }, [mode, top, resetToken, focus, size.height, size.width]);
  useFrame((_,delta)=>{
    if(transitioning.current&&controls.current){
      const a=reducedMotion?1:1-Math.exp(-6*delta);
      camera.position.lerp(destination.current,a);controls.current.target.lerp(target.current,a);
      if(camera.position.distanceTo(destination.current)<.02 && controls.current.target.distanceTo(target.current)<.02)transitioning.current=false;
      controls.current.update();
    }
  });
  return <OrbitControls ref={controls} makeDefault minDistance={10} maxDistance={65} maxPolarAngle={Math.PI*.49} enableDamping autoRotate={autoRotate&&!reducedMotion} autoRotateSpeed={.45} onStart={()=>{transitioning.current=false;}}/>;
}

function World(props:SceneProps) {
  const { mode } = props;
  return <>
    <ambientLight intensity={.85}/><hemisphereLight args={['#e3e6fb','#252236',.95]}/>
    <directionalLight position={[8,22,10]} intensity={2.45} color="#f5f3ff" castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-25} shadow-camera-right={25} shadow-camera-top={25} shadow-camera-bottom={-25} shadow-bias={-.001}/>
    <directionalLight position={[-15,10,-12]} intensity={1.45} color={accent}/>
    <group position={[0,mode==='circuit'?.2:0,0]}>{mode==='package'?<PackageModel {...props}/>:<CircuitModel {...props}/>}</group>
    <mesh position={[0,-1.1,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[180,180]}/><meshStandardMaterial color={stageColor} roughness={.82}/></mesh>
    <gridHelper args={[100,50,'#363247','#242432']} position={[0,-1.08,0]}/>
    <fog attach="fog" args={[stageColor,53,115]}/>
    <CameraRig {...props} mode={mode}/>
  </>;
}
export function SceneFallback() {
  return <div className="scene-fallback"><div className="fallback-stack"><i/><i/><i/></div><strong>Explore the architecture</strong><p>The 3D view needs WebGL. Select components in the inspector to read their explanations.</p><span>GPU → DRIVER → MODULATOR → FIBER → Ge DETECTOR → TIA</span></div>;
}
class SceneBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<SceneFallback/>:this.props.children;}
}
export default function Scene(props:SceneProps) {
  const [ready,setReady]=useState(false);
  const labelLayer=useRef<HTMLDivElement>(null);
  const photoLayer=useRef<HTMLDivElement>(null);
  return <SceneBoundary><div className="three-stage" aria-label={`${props.mode==='circuit'?'Magnified photonic circuit':'Co-packaged optics assembly'}; illustrative and not to scale`}>
    {!ready&&<div className="scene-loading"><span/>Preparing the 3D view</div>}
    <Canvas shadows={{type:THREE.PCFShadowMap}} camera={{position:[23,21,27],fov:40,near:.1,far:180}} dpr={[1,1.5]} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}} fallback={<SceneFallback/>} onCreated={({gl})=>{gl.setClearColor(stageColor,0);setReady(true);}}>
      <LabelLayer.Provider value={labelLayer}><PhotoLayer.Provider value={photoLayer}><Suspense fallback={null}><World {...props}/></Suspense></PhotoLayer.Provider></LabelLayer.Provider>
    </Canvas>
    <div ref={labelLayer} className="scene-label-layer"/>
    {ready && props.photo && props.selected && !props.hidden?.includes(props.selected)
      && (props.selected !== 'eic' || !props.hidden?.includes('engine')) && (
        <PartPhotoCallout key={props.selected} overlay={photoLayer} photo={props.photo} title={parts[props.selected].name} />
      )}
  </div></SceneBoundary>;
}
