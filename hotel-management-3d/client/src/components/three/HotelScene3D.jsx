import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Float, Sparkles, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

const STATUS_META = {
  available: { color: '#10B981', emissive: '#059669', label: 'Available' },
  reserved: { color: '#F59E0B', emissive: '#D97706', label: 'Reserved' },
  occupied: { color: '#38BDF8', emissive: '#0284C7', label: 'Occupied' },
  maintenance: { color: '#F43F5E', emissive: '#E11D48', label: 'Maintenance' }
};

function PalmTree({ position }) {
  const crownRef = useRef();
  useFrame((state) => {
    if (crownRef.current) {
      crownRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1 + position[0]) * 0.04;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.13, 1.7, 10]} />
        <meshStandardMaterial color="#5C4033" roughness={0.9} />
      </mesh>
      <group ref={crownRef} position={[0, 1.7, 0]}>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const angle = (idx / 6) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.35, 0.05, Math.sin(angle) * 0.35]}
              rotation={[0.45, -angle, 0]}
            >
              <coneGeometry args={[0.16, 0.85, 5]} />
              <meshStandardMaterial color="#15803D" roughness={0.65} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function RooftopPool({ yPos, isNight }) {
  const waterRef = useRef();
  const beaconRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (waterRef.current) {
      waterRef.current.position.y = yPos + 0.14 + Math.sin(t * 2.2) * 0.015;
    }
    if (beaconRef.current) {
      beaconRef.current.rotation.y = t * 0.7;
    }
  });

  return (
    <group>
      {/* Roof deck slab */}
      <RoundedBox args={[8.6, 0.25, 5.2]} radius={0.08} position={[0, yPos, 0]} receiveShadow castShadow>
        <meshStandardMaterial color="#1E293B" metalness={0.4} roughness={0.4} />
      </RoundedBox>

      {/* Infinity pool basin */}
      <mesh position={[-1.4, yPos + 0.12, 0.2]}>
        <boxGeometry args={[4.4, 0.16, 2.8]} />
        <meshStandardMaterial color="#0F172A" metalness={0.3} roughness={0.3} />
      </mesh>

      {/* Animated glowing pool water */}
      <mesh ref={waterRef} position={[-1.4, yPos + 0.15, 0.2]}>
        <boxGeometry args={[4.2, 0.08, 2.6]} />
        <meshStandardMaterial
          color="#06B6D4"
          emissive="#0891B2"
          emissiveIntensity={isNight ? 0.85 : 0.35}
          roughness={0.1}
          metalness={0.7}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* Rooftop Sky Lounge Pavilion */}
      <group position={[2.2, yPos + 0.65, -0.3]}>
        <RoundedBox args={[2.6, 1.0, 2.4]} radius={0.08}>
          <meshStandardMaterial
            color="#334155"
            metalness={0.6}
            roughness={0.25}
            transparent
            opacity={0.75}
          />
        </RoundedBox>
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[2.85, 0.1, 2.65]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
        </mesh>
        <pointLight position={[0, 0.2, 0]} color="#FDE68A" intensity={isNight ? 3.5 : 1.0} distance={6} />
      </group>

      {/* Rotating golden crown beacon */}
      <group ref={beaconRef} position={[0, yPos + 1.45, 0]}>
        <mesh rotation={[Math.PI / 4, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#D4AF37"
            emissiveIntensity={isNight ? 1.5 : 0.6}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
      </group>
    </group>
  );
}

function RoomPod({ room, position, isSelected, isDimmed, onSelect, isNight }) {
  const groupRef = useRef();
  const [hovered, setHovered] = useState(false);
  const meta = STATUS_META[room.status] || STATUS_META.available;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetY = position[1] + (hovered || isSelected ? 0.14 : 0);
    const targetScale = hovered || isSelected ? 1.055 : 1;
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 8);
    groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 8);
  });

  const podWidth = room.type === 'Penthouse' ? 3.5 : room.type === 'Suite' ? 2.05 : 1.75;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(room);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Room architectural shell */}
      <RoundedBox args={[podWidth, 0.92, 1.85]} radius={0.07} castShadow receiveShadow>
        <meshStandardMaterial
          color={isSelected ? '#1E293B' : '#0F172A'}
          metalness={0.55}
          roughness={0.28}
          transparent
          opacity={isDimmed ? 0.25 : 0.96}
        />
      </RoundedBox>

      {/* Front glowing glass window */}
      <mesh position={[0, 0, 0.94]}>
        <boxGeometry args={[podWidth - 0.18, 0.7, 0.04]} />
        <meshStandardMaterial
          color={meta.color}
          emissive={meta.emissive}
          emissiveIntensity={
            isDimmed ? 0.1 : isSelected || hovered ? 1.8 : isNight ? 1.05 : 0.55
          }
          roughness={0.15}
          metalness={0.4}
          transparent
          opacity={isDimmed ? 0.25 : 0.88}
        />
      </mesh>

      {/* Rear glowing window */}
      <mesh position={[0, 0, -0.94]}>
        <boxGeometry args={[podWidth - 0.28, 0.62, 0.04]} />
        <meshStandardMaterial
          color={meta.color}
          emissive={meta.emissive}
          emissiveIntensity={isDimmed ? 0.08 : isNight ? 0.75 : 0.3}
          transparent
          opacity={isDimmed ? 0.2 : 0.75}
        />
      </mesh>

      {/* Selected golden highlight ring */}
      {(isSelected || hovered) && (
        <mesh position={[0, -0.5, 0]}>
          <boxGeometry args={[podWidth + 0.14, 0.06, 1.98]} />
          <meshStandardMaterial color="#FACC15" emissive="#D4AF37" emissiveIntensity={1.4} />
        </mesh>
      )}

      {/* Floating 3D label when hovered or selected */}
      {(hovered || isSelected) && (
        <Html position={[0, 0.85, 0]} center distanceFactor={11} zIndexRange={[20, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-xl border border-amber-400/40 bg-slate-950/90 px-3 py-1.5 text-xs shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2 font-semibold text-white">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              <span>Room {room.room_number}</span>
              <span className="text-amber-300">${room.price_per_night}/nt</span>
            </div>
            <div className="text-[11px] text-slate-300">
              {room.name} · {meta.label}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function TowerScene({ rooms, selectedRoom, onSelectRoom, activeFloor, isNight }) {
  const lobbyRingRef = useRef();

  useFrame((state) => {
    if (lobbyRingRef.current) {
      lobbyRingRef.current.rotation.y = state.clock.elapsedTime * 0.45;
    }
  });

  // Group rooms by floor dynamically so CRUD additions/deletions render immediately
  const floorsMap = useMemo(() => {
    const map = new Map();
    for (const r of rooms) {
      const f = Number(r.floor) || 1;
      if (!map.has(f)) map.set(f, []);
      map.get(f).push(r);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [rooms]);

  const maxFloor = floorsMap.length ? floorsMap[floorsMap.length - 1][0] : 4;
  const roofY = 1.6 + maxFloor * 1.45;

  return (
    <group position={[0, -2.5, 0]}>
      {/* Ground Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[12, 48]} />
        <meshStandardMaterial
          color={isNight ? '#0B1120' : '#1E293B'}
          metalness={0.35}
          roughness={0.6}
        />
      </mesh>

      {/* Illuminated Plaza Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[5.4, 5.55, 64]} />
        <meshStandardMaterial color="#D4AF37" emissive="#D4AF37" emissiveIntensity={isNight ? 1.2 : 0.4} />
      </mesh>

      {/* Grand Lobby Atrium (Floor 0) */}
      <group position={[0, 0.75, 0]}>
        <RoundedBox args={[8.8, 1.45, 5.2]} radius={0.1} castShadow receiveShadow>
          <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.3} />
        </RoundedBox>
        {/* Warm golden lobby glass facade */}
        <mesh position={[0, 0, 2.62]}>
          <boxGeometry args={[6.4, 1.05, 0.05]} />
          <meshStandardMaterial
            color="#FDE68A"
            emissive="#F59E0B"
            emissiveIntensity={isNight ? 1.15 : 0.5}
            transparent
            opacity={0.78}
          />
        </mesh>
        {/* Revolving entrance canopy */}
        <mesh position={[0, 0.58, 2.95]}>
          <boxGeometry args={[3.4, 0.12, 1.1]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Animated lobby chandelier core */}
        <mesh ref={lobbyRingRef} position={[0, 0.1, 1.8]}>
          <torusGeometry args={[0.42, 0.04, 12, 32]} />
          <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Architectural Floors & Dynamic Room Pods */}
      {floorsMap.map(([floorNum, floorRooms]) => {
        const floorY = 1.6 + (floorNum - 1) * 1.45;
        const count = floorRooms.length;
        const isFloorDimmed = activeFloor !== 'all' && Number(activeFloor) !== floorNum;

        return (
          <group key={floorNum}>
            {/* Floor structural slab */}
            <RoundedBox args={[8.6, 0.16, 4.9]} radius={0.05} position={[0, floorY - 0.54, 0]} receiveShadow>
              <meshStandardMaterial
                color="#1E293B"
                metalness={0.5}
                roughness={0.35}
                transparent
                opacity={isFloorDimmed ? 0.35 : 1}
              />
            </RoundedBox>

            {/* Gold trim edge */}
            <mesh position={[0, floorY - 0.54, 2.46]}>
              <boxGeometry args={[8.55, 0.04, 0.03]} />
              <meshStandardMaterial color="#D4AF37" emissive="#D4AF37" emissiveIntensity={0.4} />
            </mesh>

            {/* Room Pods arranged across West-East wing */}
            {floorRooms.map((room, idx) => {
              const spacing = count <= 2 ? 3.9 : 2.02;
              const xOffset = (idx - (count - 1) / 2) * spacing;
              const zOffset = idx % 2 === 0 ? 1.1 : -1.1;
              return (
                <RoomPod
                  key={room.id}
                  room={room}
                  position={[xOffset, floorY + 0.02, zOffset]}
                  isSelected={selectedRoom?.id === room.id}
                  isDimmed={isFloorDimmed}
                  onSelect={onSelectRoom}
                  isNight={isNight}
                />
              );
            })}
          </group>
        );
      })}

      {/* Rooftop Pool & Crown */}
      <RooftopPool yPos={roofY - 0.38} isNight={isNight} />

      {/* Courtyard Palm Trees */}
      <PalmTree position={[-5.4, 0, 3.2]} />
      <PalmTree position={[5.4, 0, 3.2]} />
      <PalmTree position={[-5.6, 0, -2.9]} />
      <PalmTree position={[5.6, 0, -2.9]} />

      {/* Ambient Floating Gold Particles */}
      <Sparkles
        count={48}
        scale={[12, 8, 9]}
        position={[0, 4.2, 0]}
        size={2.2}
        speed={0.35}
        color="#FDE047"
      />
    </group>
  );
}

function RoomInteriorDiorama({ room, isNight }) {
  const chandelierRef = useRef();
  const screenRef = useRef();
  const meta = STATUS_META[room?.status] || STATUS_META.available;
  const isLuxuryTier = room?.type === 'Suite' || room?.type === 'Penthouse';
  const accent = isLuxuryTier ? '#D4AF37' : '#38BDF8';

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (chandelierRef.current) {
      chandelierRef.current.rotation.y = t * 0.35;
      chandelierRef.current.position.y = 2.15 + Math.sin(t * 1.4) * 0.03;
    }
    if (screenRef.current) {
      screenRef.current.material.emissiveIntensity = 0.65 + Math.sin(t * 2.5) * 0.18;
    }
  });

  return (
    <group position={[0, -1.1, 0]}>
      {/* Hardwood / Marble Floor */}
      <RoundedBox args={[6.4, 0.22, 5.4]} radius={0.06} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial color={isLuxuryTier ? '#1E1B18' : '#1E293B'} roughness={0.35} metalness={0.25} />
      </RoundedBox>

      {/* Plush Area Rug */}
      <mesh position={[0, 0.125, 0.35]}>
        <boxGeometry args={[3.8, 0.03, 2.8]} />
        <meshStandardMaterial color={isLuxuryTier ? '#3B2F2F' : '#334155'} roughness={0.95} />
      </mesh>

      {/* Back & Left Architectural Cutaway Walls */}
      <mesh position={[0, 1.45, -2.6]} receiveShadow>
        <boxGeometry args={[6.4, 2.7, 0.16]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh position={[-3.12, 1.45, 0]} receiveShadow>
        <boxGeometry args={[0.16, 2.7, 5.4]} />
        <meshStandardMaterial color="#111827" roughness={0.6} />
      </mesh>

      {/* Panoramic Right-Side Glass Window */}
      <mesh position={[3.12, 1.45, 0]}>
        <boxGeometry args={[0.08, 2.4, 4.8]} />
        <meshStandardMaterial
          color={isNight ? '#0EA5E9' : '#BAE6FD'}
          emissive={isNight ? '#0369A1' : '#38BDF8'}
          emissiveIntensity={isNight ? 0.45 : 0.25}
          transparent
          opacity={0.35}
          metalness={0.8}
          roughness={0.1}
        />
      </mesh>

      {/* King / Queen Bed Assembly */}
      <group position={[-0.7, 0.15, -1.25]}>
        {/* Bed Frame */}
        <RoundedBox args={[2.3, 0.36, 2.2]} radius={0.05} position={[0, 0.18, 0]} castShadow>
          <meshStandardMaterial color="#27272A" roughness={0.5} />
        </RoundedBox>
        {/* Mattress */}
        <RoundedBox args={[2.1, 0.28, 2.0]} radius={0.06} position={[0, 0.44, 0.04]} castShadow>
          <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
        </RoundedBox>
        {/* Luxury Throw Blanket */}
        <RoundedBox args={[2.12, 0.12, 0.9]} radius={0.04} position={[0, 0.54, 0.56]}>
          <meshStandardMaterial color={accent} roughness={0.6} metalness={0.2} />
        </RoundedBox>
        {/* Pillows */}
        <RoundedBox args={[0.82, 0.16, 0.44]} radius={0.06} position={[-0.5, 0.63, -0.65]}>
          <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
        </RoundedBox>
        <RoundedBox args={[0.82, 0.16, 0.44]} radius={0.06} position={[0.5, 0.63, -0.65]}>
          <meshStandardMaterial color="#E2E8F0" roughness={0.8} />
        </RoundedBox>
        {/* Tufted Headboard */}
        <RoundedBox args={[2.45, 1.15, 0.16]} radius={0.05} position={[0, 0.75, -1.12]}>
          <meshStandardMaterial color={isLuxuryTier ? '#451A03' : '#1E293B'} roughness={0.5} />
        </RoundedBox>
      </group>

      {/* Left & Right Nightstands + Glowing Warm Lamps */}
      {[-2.15, 0.75].map((xPos, i) => (
        <group key={i} position={[xPos, 0.15, -2.05]}>
          <RoundedBox args={[0.55, 0.5, 0.5]} radius={0.04} position={[0, 0.25, 0]}>
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 0.26, 16]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F59E0B"
              emissiveIntensity={isNight ? 1.5 : 0.7}
            />
          </mesh>
          <pointLight position={[0, 0.85, 0]} color="#FDE68A" intensity={isNight ? 1.8 : 0.6} distance={4} />
        </group>
      ))}

      {/* Wall Smart TV with Animated Ambient Glow */}
      <group position={[-0.7, 1.5, -2.48]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.65, 0.92, 0.06]} />
          <meshStandardMaterial color="#020617" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh ref={screenRef} position={[0, 0, 0.04]}>
          <planeGeometry args={[1.52, 0.8]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* Lounge Armchair & Coffee Table */}
      <group position={[1.95, 0.15, 0.8]}>
        <RoundedBox args={[0.85, 0.42, 0.85]} radius={0.08} position={[0, 0.24, 0]}>
          <meshStandardMaterial color={accent} roughness={0.65} />
        </RoundedBox>
        <RoundedBox args={[0.85, 0.55, 0.22]} radius={0.08} position={[0, 0.55, 0.34]}>
          <meshStandardMaterial color={accent} roughness={0.65} />
        </RoundedBox>
        {/* Coffee Table */}
        <mesh position={[-1.05, 0.32, 0.2]}>
          <cylinderGeometry args={[0.45, 0.45, 0.06, 24]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.05, 0.16, 0.2]}>
          <cylinderGeometry args={[0.06, 0.14, 0.32, 16]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Animated Floating Golden Chandelier */}
      <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.12}>
        <group ref={chandelierRef} position={[0, 2.2, 0]}>
          <mesh>
            <torusGeometry args={[0.62, 0.035, 16, 40]} />
            <meshStandardMaterial color="#FDE047" emissive="#D4AF37" emissiveIntensity={1.5} metalness={0.9} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.38, 0.025, 16, 32]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={1.2} />
          </mesh>
          <pointLight position={[0, -0.2, 0]} color="#FEF3C7" intensity={isNight ? 2.5 : 1.2} distance={7} />
        </group>
      </Float>

      {/* Status Badge floating in 3D space */}
      <Html position={[1.9, 2.25, -1.6]} center>
        <div className="pointer-events-none rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 text-xs shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
            Room {room?.room_number} · {room?.type}
          </div>
          <div className="text-[11px] text-amber-300">${room?.price_per_night} / night</div>
        </div>
      </Html>

      <Sparkles count={24} scale={[6, 3, 5]} position={[0, 1.4, 0]} size={1.6} speed={0.25} color="#FDE047" />
    </group>
  );
}

export default function HotelScene3D({
  rooms = [],
  selectedRoom = null,
  onSelectRoom = () => {},
  heightClass = 'h-[480px]',
  initialViewMode = 'tower'
}) {
  const [viewMode, setViewMode] = useState(initialViewMode);
  const [activeFloor, setActiveFloor] = useState('all');
  const [isNight, setIsNight] = useState(true);

  const floors = useMemo(() => {
    const set = new Set(rooms.map((r) => Number(r.floor)));
    return Array.from(set).sort((a, b) => a - b);
  }, [rooms]);

  const activeRoom = selectedRoom || rooms[0] || null;

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050811] ${heightClass}`}>
      {/* Top Overlay Controls */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setViewMode('tower')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'tower'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            3D Hotel Tower
          </button>
          <button
            type="button"
            onClick={() => setViewMode('interior')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'interior'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            3D Room Interior
          </button>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {viewMode === 'tower' && (
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/80 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setActiveFloor('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  activeFloor === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All Floors
              </button>
              {floors.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setActiveFloor(f)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    activeFloor === f ? 'bg-amber-400/25 text-amber-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  F{f}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsNight((prev) => !prev)}
            className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-400/40 hover:text-amber-200"
          >
            {isNight ? '🌙 Night Ambience' : '☀️ Daylight Mode'}
          </button>
        </div>
      </div>

      {/* Three.js Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: viewMode === 'tower' ? [10.5, 6.2, 12.5] : [4.8, 3.2, 5.2],
          fov: 42
        }}
      >
        <color attach="background" args={[isNight ? '#050811' : '#0F172A']} />
        <fog attach="fog" args={[isNight ? '#050811' : '#0F172A', 18, 42]} />

        <ambientLight intensity={isNight ? 0.55 : 1.05} />
        <directionalLight
          position={[8, 14, 10]}
          intensity={isNight ? 1.15 : 2.1}
          color={isNight ? '#93C5FD' : '#FFFBEB'}
          castShadow
        />
        <pointLight position={[-8, 6, -6]} intensity={0.8} color="#D4AF37" />

        {viewMode === 'tower' ? (
          <TowerScene
            rooms={rooms}
            selectedRoom={activeRoom}
            onSelectRoom={onSelectRoom}
            activeFloor={activeFloor}
            isNight={isNight}
          />
        ) : (
          <RoomInteriorDiorama room={activeRoom} isNight={isNight} />
        )}

        <OrbitControls
          enablePan={false}
          minDistance={viewMode === 'tower' ? 7 : 3.5}
          maxDistance={viewMode === 'tower' ? 23 : 10}
          maxPolarAngle={Math.PI / 2 - 0.05}
          autoRotate={viewMode === 'tower'}
          autoRotateSpeed={0.45}
        />
      </Canvas>

      {/* Bottom Legend Bar */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
          {Object.entries(STATUS_META).map(([key, item]) => (
            <span key={key} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
        <div className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-md">
          Drag to orbit · Scroll to zoom · Click any 3D room to inspect
        </div>
      </div>
    </div>
  );
}
