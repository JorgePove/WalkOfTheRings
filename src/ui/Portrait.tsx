import { useId, type ReactNode } from 'react';
import type { CastId } from '../domain/story';

/** Retratos de la Comunidad y de otros personajes de la historia. Dibujos propios, con rasgos genéricos: no imitan a los actores de las películas. */

const INK = '#2a211c';
const SKIN = '#eebd94';
const SKIN_SHADE = '#cf9468';

const Eyes = ({ y = 29, gap = 4.3, color = INK }: { y?: number; gap?: number; color?: string }) => (
  <g fill={color}>
    <ellipse cx={32 - gap} cy={y} rx={1.35} ry={1.6} />
    <ellipse cx={32 + gap} cy={y} rx={1.35} ry={1.6} />
  </g>
);

const Shoulders = ({ fill, wide = 0 }: { fill: string; wide?: number }) => <path d={`M${8 - wide} 66C${9 - wide} 50 ${19 - wide} 45 32 45S${55 + wide} 50 ${56 + wide} 66Z`} fill={fill} />;

const Neck = () => <path d="M27.5 36h9v9c0 4-9 4-9 0Z" fill={SKIN_SHADE} />;

/** Rizos alrededor de la cabeza. */
function Curls({ color, light, long = false }: { color: string; light: string; long?: boolean }) {
  const turns = long ? [168, 190, 212, 236, 260, 284, 308, 330, 352, 12] : [184, 206, 230, 255, 281, 306, 330, 354];
  return (
    <g>
      {turns.map((deg) => {
        const a = (deg * Math.PI) / 180;
        return <circle key={deg} cx={32 + Math.cos(a) * 10.6} cy={26.5 + Math.sin(a) * 10.4} r={5.1} fill={color} />;
      })}
      <path d="M23 24C24 15 40 15 41 24C37 20.5 34 22.5 32 20.6C29.5 22.6 26 20.6 23 24Z" fill={color} />
      {[218, 250, 282, 312].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return <circle key={deg} cx={31 + Math.cos(a) * 11.4} cy={25 + Math.sin(a) * 11.2} r={2} fill={light} />;
      })}
    </g>
  );
}

/** Hobbit: cara redonda, orejas en punta y rizos. */
function Hobbit({ coat, hair, hairLight, long, children }: { coat: string; hair: string; hairLight: string; long?: boolean; children?: ReactNode }) {
  return (
    <>
      <Shoulders fill={coat} />
      <Neck />
      {children}
      <path d="M22.4 27 16.6 22.6 18.4 31.6 23 33ZM41.6 27 47.4 22.6 45.6 31.6 41 33Z" fill={SKIN_SHADE} />
      <ellipse cx={32} cy={29} rx={10.4} ry={10.9} fill={SKIN} />
      <ellipse cx={25.6} cy={33} rx={2.1} ry={1.4} fill="#e59a78" opacity={0.75} />
      <ellipse cx={38.4} cy={33} rx={2.1} ry={1.4} fill="#e59a78" opacity={0.75} />
      <Eyes y={29.4} />
      <path d="M28.8 34.6c1.9 1.7 4.5 1.7 6.4 0" fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />
      <Curls color={hair} light={hairLight} long={long} />
    </>
  );
}

const ART: Record<CastId, { ground: string; far: string; art: ReactNode }> = {
  frodo: {
    ground: '#b6c98d',
    far: '#93ad6c',
    art: (
      <>
        <g transform="translate(15.5 5.5) scale(.86)">
          <Hobbit coat="#8d6238" hair="#b0803f" hairLight="#cda057">
            <path d="M19 50 24 66M45 50 40 66" stroke="#5b3d22" strokeWidth={3.4} />
          </Hobbit>
        </g>
        <g transform="translate(-8.5 7) scale(.94)">
          <Hobbit coat="#55694a" hair="#3f2b20" hairLight="#63452f" long>
            <path d="M22 47C27 53 37 53 42 47L40 45H24Z" fill="#43543b" />
            <path d="M32 47.6 35.4 51.4 32 57 28.6 51.4Z" fill="#a9cf8b" stroke="#e6efd9" strokeWidth={0.8} />
          </Hobbit>
        </g>
      </>
    ),
  },
  gandalf: {
    ground: '#b9c6c8',
    far: '#9fb0b3',
    art: (
      <>
        <path d="M19 24C14 38 15 52 18 60H46C49 52 50 38 45 24Z" fill="#b8bfc1" />
        <Shoulders fill="#6d767d" />
        <ellipse cx={32} cy={30} rx={9.8} ry={11} fill={SKIN} />
        <path d="M21.6 31C20 45 26 58 32 63C38 58 44 45 42.4 31C40 36 37 36.6 32 36.6S24 36 21.6 31Z" fill="#e4e7e6" />
        <path d="M32 35.4C28.4 33.4 24.6 35.4 22.6 40C27 39.6 30.4 39.6 32 37.4C33.6 39.6 37 39.6 41.4 40C39.4 35.4 35.6 33.4 32 35.4Z" fill="#cfd5d5" />
        <path d="M32 28.6 34.2 34.2C33 35.2 31 35.2 29.8 34.2Z" fill={SKIN_SHADE} />
        <Eyes y={29.2} />
        <path d="M25 26.6 30 27.4M39 26.6 34 27.4" stroke="#dfe3e2" strokeWidth={2} strokeLinecap="round" />
        <path d="M18.5 23.4C25.5 20 27.6 9 37.6 1.4C36.6 8.6 39.6 17.4 45.5 23.4Z" fill="#7d8890" />
        <path d="M37.6 1.4C36.6 8.6 39.6 17.4 45.5 23.4H35C34 15 34.6 8 37.6 1.4Z" fill="#69747c" />
        <ellipse cx={32} cy={23.6} rx={20} ry={4.3} fill="#5d676f" />
        <path d="M21.4 21.8C27 24.4 37 24.4 42.8 21.8" fill="none" stroke="#474f56" strokeWidth={2} />
      </>
    ),
  },
  aragorn: {
    ground: '#9db3a2',
    far: '#7f9986',
    art: (
      <>
        <path d="M11 66C9 46 18 37 32 37S55 46 53 66Z" fill="#33443a" />
        <path d="M19.6 25C16.4 38 17.4 47 20.6 51H43.4C46.6 47 47.6 38 44.4 25Z" fill="#2f241d" />
        <Shoulders fill="#3f5446" />
        <Neck />
        <path d="M25.5 45.6 32 56 38.5 45.6C35 47.6 29 47.6 25.5 45.6Z" fill="#6b4a33" />
        <ellipse cx={32} cy={29} rx={9.8} ry={11.8} fill={SKIN} />
        <path d="M22.3 30C22.6 40.4 28 41.8 32 41.8S41.4 40.4 41.7 30C39.8 34.6 36.4 35.6 32 35.6S24.2 34.6 22.3 30Z" fill="#5a4334" opacity={0.86} />
        <path d="M29.4 37.4c1.6.8 3.6.8 5.2 0" fill="none" stroke={SKIN} strokeWidth={1.2} strokeLinecap="round" />
        <Eyes y={28.4} />
        <path d="M25.4 25.8 29.8 26.4M38.6 25.8 34.2 26.4" stroke="#2f241d" strokeWidth={1.5} strokeLinecap="round" />
        <path d="M20.4 34C16.6 13 30 13.4 33 16.4C41 13.6 47 18 43.6 34C43.8 26 40 21.4 34.6 20C30 23.4 21.6 23 20.4 34Z" fill="#3b2d24" />
        <path d="m32 51.6 1.3 2.9 3.1.3-2.4 2 .8 3.1-2.8-1.7-2.8 1.7.8-3.1-2.4-2 3.1-.3Z" fill="#e8ecea" />
      </>
    ),
  },
  legolas: {
    ground: '#c4d8a8',
    far: '#a6c088',
    art: (
      <>
        <path d="M49 14 45.6 48M53.6 16.4 47.6 49" stroke="#7a5634" strokeWidth={1.7} />
        <path d="m47.4 9.6 3.6 1-1.2 7.4-3.4-.6ZM52.4 11.4l3.4 1.4-2 7.2-3.2-1Z" fill="#f3efe0" />
        <path d="M19.4 23C15 39 15.6 53 17 62H47C48.4 53 49 39 44.6 23Z" fill="#d9b968" />
        <Shoulders fill="#587c51" />
        <Neck />
        <path d="M24.6 45.8 32 58 39.4 45.8C36 48 28 48 24.6 45.8Z" fill="#a9c391" />
        <path d="M23.4 28 15.4 17.6 25 23ZM40.6 28 48.6 17.6 39 23Z" fill={SKIN} />
        <ellipse cx={32} cy={29} rx={9.4} ry={11.8} fill="#f3cba6" />
        <Eyes y={28.6} color="#2d4a63" />
        <path d="M25.6 25.8 29.8 25.8M38.4 25.8 34.2 25.8" stroke="#c39f52" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M29.6 36c1.6.9 3.2.9 4.8 0" fill="none" stroke="#a8674a" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M22 31C17.6 11 46.4 11 42 31C41.4 24 37.6 19.6 32 17.6C26.4 19.6 22.6 24 22 31Z" fill="#efd792" />
        <path d="M22 29C20.4 38 21 48 22 56M42 29C43.6 38 43 48 42 56" fill="none" stroke="#efd792" strokeWidth={3} strokeLinecap="round" />
      </>
    ),
  },
  gimli: {
    ground: '#dcb48c',
    far: '#c3946a',
    art: (
      <>
        <Shoulders fill="#5d4030" wide={5} />
        <path d="M5 58C9 49 15 47 20 47L16 60ZM59 58C55 49 49 47 44 47L48 60Z" fill="#8d9398" />
        <path d="M17.4 28C13.6 46 21 60 32 65C43 60 50.4 46 46.6 28C43 34 38 35 32 35S21 34 17.4 28Z" fill="#a94c25" />
        <ellipse cx={32} cy={28.6} rx={10.6} ry={9.8} fill="#eab089" />
        <path d="M32 33.4C27.4 30.6 20.8 33.4 18.6 40.4C24.4 40.6 30 39.8 32 36.4C34 39.8 39.6 40.6 45.4 40.4C43.2 33.4 36.6 30.6 32 33.4Z" fill="#c9672f" />
        <path d="M24.4 41.6C23 48 24.6 54 26 57.4M39.6 41.6C41 48 39.4 54 38 57.4" fill="none" stroke="#c9672f" strokeWidth={4.6} strokeLinecap="round" />
        <path d="M22.8 48.4h5M36.2 48.4h5" stroke="#e8c25f" strokeWidth={2.8} />
        <ellipse cx={32} cy={31} rx={3.1} ry={2.7} fill="#dc9068" />
        <Eyes y={28.6} gap={4.9} />
        <path d="M17.6 25.6C15.6 5.6 48.4 5.6 46.4 25.6Z" fill="#8d9398" />
        <path d="M32 10.4C41 10.4 47.4 15 46.4 25.6H34.4Z" fill="#727a80" />
        <path d="M16.4 21.8H47.6V26.8H16.4ZM30 9.4H34V22H30Z" fill="#d6a544" />
        <path d="M30.7 26.4H33.3V31.4H30.7Z" fill="#8d9398" />
        <g fill="#8a5f1d">
          <circle cx={21} cy={24.3} r={1.1} />
          <circle cx={27} cy={24.3} r={1.1} />
          <circle cx={37} cy={24.3} r={1.1} />
          <circle cx={43} cy={24.3} r={1.1} />
        </g>
      </>
    ),
  },
  merry: {
    ground: '#ecd598',
    far: '#d6ba72',
    art: (
      <Hobbit coat="#7a5637" hair="#b98645" hairLight="#d8a962">
        <path d="M23.6 46 32 66 40.4 46C36 49 28 49 23.6 46Z" fill="#dba63a" />
        <path d="M27.4 45.4 32 53 36.6 45.4C34 47 30 47 27.4 45.4Z" fill="#f6efdf" />
        <g fill="#7a5637">
          <circle cx={32} cy={56.4} r={1.1} />
          <circle cx={32} cy={61} r={1.1} />
        </g>
      </Hobbit>
    ),
  },
  pippin: {
    ground: '#b5cbd6',
    far: '#93b0be',
    art: (
      <Hobbit coat="#4c6a7f" hair="#74492b" hairLight="#976440" long>
        <path d="M21 45.6C26 52.6 38 52.6 43 45.6L41 41.6C36 45.6 28 45.6 23 41.6Z" fill="#e3e4dc" />
        <path d="M36.4 48 42 62 36.6 63.4 32.6 49.6Z" fill="#cfd1c8" />
      </Hobbit>
    ),
  },
  boromir: {
    ground: '#d9b6a2',
    far: '#c0957f',
    art: (
      <>
        <path d="M20.2 24C17.6 36 18.4 43.4 21.4 47.4H42.6C45.6 43.4 46.4 36 43.8 24Z" fill="#7d5835" />
        <Shoulders fill="#7a312c" wide={1} />
        <Neck />
        <path d="M11 58C14 48 22 44.6 27 45L32 50 37 45C42 44.6 50 48 53 58C47 53.6 40 52.6 32 56C24 52.6 17 53.6 11 58Z" fill="#4a382b" />
        <ellipse cx={32} cy={29} rx={10} ry={11.8} fill={SKIN} />
        <path d="M22 28.6C22 41 27.6 43.4 32 43.4S42 41 42 28.6C40.4 33.4 36.4 34.2 32 34.2S23.6 33.4 22 28.6Z" fill="#8f663c" />
        <path d="M29 37.2c1.9 1 4.1 1 6 0" fill="none" stroke={SKIN} strokeWidth={1.4} strokeLinecap="round" />
        <Eyes y={28.2} />
        <path d="M25.2 25.6 29.8 26M38.8 25.6 34.2 26" stroke="#6d4c2c" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M21 32C17 12 47 12 43 32C42.6 25.4 38.6 21.6 32 17.8C25.4 21.6 21.4 25.4 21 32Z" fill="#9a7045" />
        <path d="M23 61.4C31 65 40 62.6 45.6 54.6" fill="none" stroke="#f1e8d2" strokeWidth={4.4} strokeLinecap="round" />
        <path d="m43.8 57 3.4-4.4M29 63.2l1.4-4" stroke="#b98c3c" strokeWidth={2.6} strokeLinecap="round" />
      </>
    ),
  },
  arwen: {
    ground: '#b9c3e2',
    far: '#98a6cf',
    art: (
      <>
        <path d="M18 26C12.6 40 13 54 15 66H49C51 54 51.4 40 46 26Z" fill="#2c2434" />
        <Shoulders fill="#5a4b8c" />
        <path d="M27.6 35h8.8v10.6L32 52l-4.4-6.4Z" fill="#dba884" />
        <path d="M22.6 46.4 32 57 41.4 46.4C39 45.4 37.6 45.2 36.4 45L32 51.4 27.6 45C26.4 45.2 25 45.4 22.6 46.4Z" fill="#c9cfe8" />
        <path d="M23.6 28.4 16.8 20 24.8 23.6ZM40.4 28.4 47.2 20 39.2 23.6Z" fill="#f0c6a2" />
        <ellipse cx={32} cy={29} rx={9.2} ry={11.6} fill="#f6d2b0" />
        <Eyes y={28.8} color="#34486b" />
        <path d="M25.8 25.8 29.8 25.4M38.2 25.8 34.2 25.4" stroke="#3a2d3c" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M29.8 35.8c1.5 1.1 2.9 1.1 4.4 0" fill="none" stroke="#b0564f" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M21.6 35C16 10.6 48 10.6 42.4 35C42.6 27 39.4 20.6 32 17.4C24.6 20.6 21.4 27 21.6 35Z" fill="#3b3046" />
        <path d="M21.4 30C18.6 40 19.6 51 21 60M42.6 30C45.4 40 44.4 51 43 60" fill="none" stroke="#3b3046" strokeWidth={4} strokeLinecap="round" />
        <path d="M23.4 23.4C28 20.2 36 20.2 40.6 23.4" fill="none" stroke="#e6ebf5" strokeWidth={1.3} />
        <path d="m32 53.4 1.1 2.7 2.7 1.1-2.7 1.1L32 61l-1.1-2.7-2.7-1.1 2.7-1.1Z" fill="#ffffff" />
      </>
    ),
  },
  galadriel: {
    ground: '#f2e6b6',
    far: '#dfcc8b',
    art: (
      <>
        <circle cx={32} cy={29} r={23} fill="#fff8dc" opacity={0.75} />
        <path d="M18.6 24C12 36 14.6 42 12.6 50C12 56 13.4 61 15 66H49C50.6 61 52 56 51.4 50C49.4 42 52 36 45.4 24Z" fill="#d9ad4c" />
        <Shoulders fill="#fdfaf0" />
        <path d="M27.6 35h8.8v10C36.4 49 27.6 49 27.6 45Z" fill="#dfae88" />
        <path d="M23.4 28.4 16.8 20.4 24.6 23.8ZM40.6 28.4 47.2 20.4 39.4 23.8Z" fill="#f3cba6" />
        <ellipse cx={32} cy={29} rx={9.2} ry={11.8} fill="#f8d8b8" />
        <Eyes y={28.8} color="#3a5f86" />
        <path d="M25.8 25.6 29.8 25.4M38.2 25.6 34.2 25.4" stroke="#b98f3c" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M29.8 35.8c1.5 1 2.9 1 4.4 0" fill="none" stroke="#b5695a" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M21.4 34C15.4 10 48.6 10 42.6 34C42.4 26.4 39 20.6 32 17.4C25 20.6 21.6 26.4 21.4 34Z" fill="#f0cd74" />
        <path d="M21.2 30C16.4 38 22.6 44 18.4 52C17.4 55 18.4 59 19.4 62M42.8 30C47.6 38 41.4 44 45.6 52C46.6 55 45.6 59 44.6 62" fill="none" stroke="#f0cd74" strokeWidth={4.4} strokeLinecap="round" />
        <path d="M23.4 23.4C28 20 36 20 40.6 23.4" fill="none" stroke="#fff6d6" strokeWidth={1.5} />
        <circle cx={32} cy={21} r={1.5} fill="#ffffff" />
      </>
    ),
  },
  saruman: {
    ground: '#c7c1d0',
    far: '#a8a1b5',
    art: (
      <>
        <path d="M51 14V66" stroke="#26242a" strokeWidth={2.4} />
        <path d="M51 5 54.4 14H47.6ZM45.6 8 49 15.4M56.4 8 53 15.4" stroke="#26242a" strokeWidth={1.8} fill="#f4f2ec" strokeLinejoin="round" />
        <path d="M19.4 22C15 38 15.4 53 17 63H47C48.6 53 49 38 44.6 22Z" fill="#f2f0ea" />
        <Shoulders fill="#fbfaf5" />
        <ellipse cx={32} cy={28.6} rx={9.6} ry={11.6} fill="#e8bd98" />
        <path d="M22 30C21 46 27 60 32 66C37 60 43 46 42 30C40 35 37 35.4 32 35.4S24 35 22 30Z" fill="#f7f5ef" />
        <path d="M29 40C28.4 48 30 56 32 61C34 56 35.6 48 35 40" fill="none" stroke="#5b5860" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M32 34.6C28.6 33 25.2 34.6 23.4 38.4C27.2 38.4 30.6 38 32 36.2C33.4 38 36.8 38.4 40.6 38.4C38.8 34.6 35.4 33 32 34.6Z" fill="#44414a" />
        <path d="M32 27 34 32.8C33 33.8 31 33.8 30 32.8Z" fill="#c98f68" />
        <Eyes y={28} />
        <path d="M24.8 24.6 30.2 26.4M39.2 24.6 33.8 26.4" stroke="#3a3740" strokeWidth={2} strokeLinecap="round" />
        <path d="M20.8 33C16 10.4 48 10.4 43.2 33C43 25 39 19.6 32 17C25 19.6 21 25 20.8 33Z" fill="#ffffff" />
        <path d="M21 28C18.4 38 18.8 48 20 57M43 28C45.6 38 45.2 48 44 57" fill="none" stroke="#ffffff" strokeWidth={3.6} strokeLinecap="round" />
        <path d="M23.6 24C21.4 30 21.4 36 21.8 41M40.4 24C42.6 30 42.6 36 42.2 41" fill="none" stroke="#6b6872" strokeWidth={1.4} strokeLinecap="round" />
      </>
    ),
  },
  barbol: {
    ground: '#bcd19b',
    far: '#98b475',
    art: (
      <>
        <path d="M22 20 13 9M24 17 21 5M33 15 35 3M40 17 46 6M43 21 53 12" stroke="#5c4730" strokeWidth={3} strokeLinecap="round" />
        <g fill="#6f9443">
          <circle cx={12} cy={8} r={5} />
          <circle cx={21} cy={4} r={5} />
          <circle cx={35} cy={2} r={5} />
          <circle cx={47} cy={5} r={5} />
          <circle cx={54} cy={11} r={5} />
        </g>
        <path d="M19 18C22 13 42 13 45 18C47 32 46 48 52 66H12C18 48 17 32 19 18Z" fill="#80623f" />
        <path d="M36 14C41 14.6 44 16 45 18C47 32 46 48 52 66H39C41 48 40 30 36 14Z" fill="#6a5033" />
        <path d="M24 17C23 21 24 23 23 25M31 15C31 19 30 21 31 24M38 16C38 20 39 22 38 25M20 34C21 42 19 50 17 60M44 34C43 42 45 50 47 60" fill="none" stroke="#543f29" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M22 25.6C25 23.4 28 23.8 30 25.8M42 25.6C39 23.4 36 23.8 34 25.8" fill="none" stroke="#4a3723" strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={26.4} cy={29.4} r={3} fill="#f0c04a" />
        <circle cx={37.6} cy={29.4} r={3} fill="#f0c04a" />
        <circle cx={26.4} cy={29.4} r={1.3} fill={INK} />
        <circle cx={37.6} cy={29.4} r={1.3} fill={INK} />
        <path d="M31 28C30 34 29 37 29.6 39.4C31 40.8 33.4 40.8 34.4 39.4C35 37 33.6 34 33 28Z" fill="#94754d" />
        <path d="M25 43.4C29 45.4 35 45.4 39 43.4" fill="none" stroke="#3f2f1e" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M23 45C24 54 27 62 32 68C37 62 40 54 41 45C37.6 48.6 26.4 48.6 23 45Z" fill="#7d9a4c" />
        <path d="M27 49C28 55 29.6 60 32 64M32 50V60M37 49C36 55 34.4 60 32 64" fill="none" stroke="#5f7a36" strokeWidth={1.3} strokeLinecap="round" />
      </>
    ),
  },
  gollum: {
    ground: '#a3b8b0',
    far: '#83998f',
    art: (
      <>
        <path d="M16 66C17 54 23 49 32 49S47 54 48 66Z" fill="#b5ab85" />
        <path d="M28 38h8v12h-8Z" fill="#a0966f" />
        <path d="M20.6 28C13.6 21.4 11.6 24.4 13.4 30C15 34.4 18.4 36 21.6 35.4ZM43.4 28C50.4 21.4 52.4 24.4 50.6 30C49 34.4 45.6 36 42.4 35.4Z" fill="#b5ab85" />
        <path d="M32 11.6C43 11.6 46.4 20 45 28.6C44 35 38.4 42.6 32 42.6S20 35 19 28.6C17.6 20 21 11.6 32 11.6Z" fill="#d2c9a4" />
        <path d="M27 38.2C30 36.6 34 36.6 37 38.2" fill="none" stroke="#7a6f4c" strokeWidth={1.5} strokeLinecap="round" />
        <path d="M31 31.6 29.8 34.4M33 31.6 34.2 34.4" stroke="#8d825c" strokeWidth={1.3} strokeLinecap="round" />
        <circle cx={26} cy={27} r={4.9} fill="#eef3ee" />
        <circle cx={38} cy={27} r={4.9} fill="#eef3ee" />
        <circle cx={26.6} cy={27.4} r={3} fill="#7fb3bd" />
        <circle cx={37.4} cy={27.4} r={3} fill="#7fb3bd" />
        <circle cx={26.6} cy={27.4} r={1.5} fill={INK} />
        <circle cx={37.4} cy={27.4} r={1.5} fill={INK} />
        <path d="M20.6 22.4C23 20.6 27 20.4 29.6 22.2M43.4 22.4C41 20.6 37 20.4 34.4 22.2" fill="none" stroke="#a39a74" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M24 13.4C20 18 18.6 23 19 32M28.4 12C24 14 21.6 17 20.4 21M36 11.8C40 13 42.4 16 43.8 20.4M40 13.4C44 18 45.4 23 45 31M32 11.4C31 13 30.6 15 31 17.4" fill="none" stroke="#4d4433" strokeWidth={1.1} strokeLinecap="round" />
      </>
    ),
  },
  nazgul: {
    ground: '#8b90a0',
    far: '#6b7080',
    art: (
      <>
        <path d="M4 66C5 52 14 45 32 45S59 52 60 66Z" fill="#1d1b22" />
        <path d="M32 5C44 7 50.6 19 50 33C49.8 41 52 47 55 52C46 57 18 57 9 52C12 47 14.2 41 14 33C13.4 19 20 7 32 5Z" fill="#2b2832" />
        <path d="M32 5C44 7 50.6 19 50 33C49.8 41 52 47 55 52C50 54.6 44 55.6 38 56C44 44 45 20 32 5Z" fill="#211f27" />
        <path d="M32 13C41 16 44 25 43 34C42.4 41 38 47 32 49C26 47 21.6 41 21 34C20 25 23 16 32 13Z" fill="#0b0a0e" />
        <path d="M32 13C41 16 44 25 43 34C42.4 41 38 47 32 49" fill="none" stroke="#3f3b49" strokeWidth={1.4} />
        <path d="M32 13C23 16 20 25 21 34C21.6 41 26 47 32 49" fill="none" stroke="#4d4959" strokeWidth={1.4} />
        <path d="M20 54C19 58 18.6 62 18.6 66M44 54C45 58 45.4 62 45.4 66M32 52V66" stroke="#111015" strokeWidth={1.6} strokeLinecap="round" />
      </>
    ),
  },
};

/** Gandalf después de Moria: sin sombrero y de blanco. */
const GANDALF_WHITE = (
  <>
    <path d="M19 22C13.4 38 14.6 52 17 62H47C49.4 52 50.6 38 45 22Z" fill="#eef1ee" />
    <Shoulders fill="#fdfdf9" />
    <path d="M24 46 32 66 40 46Z" fill="#dfe7e6" />
    <ellipse cx={32} cy={29} rx={9.8} ry={11.4} fill={SKIN} />
    <path d="M21.6 30C20 44 26 56 32 61C38 56 44 44 42.4 30C40 35 37 35.6 32 35.6S24 35 21.6 30Z" fill="#fafbf8" />
    <path d="M32 34.4C28.4 32.4 24.6 34.4 22.6 39C27 38.6 30.4 38.6 32 36.4C33.6 38.6 37 38.6 41.4 39C39.4 34.4 35.6 32.4 32 34.4Z" fill="#dce3e2" />
    <path d="M32 27.6 34.2 33.2C33 34.2 31 34.2 29.8 33.2Z" fill={SKIN_SHADE} />
    <Eyes y={28.4} />
    <path d="M25 25.6 30 26.2M39 25.6 34 26.2" stroke="#eef1ee" strokeWidth={2} strokeLinecap="round" />
    <path d="M21.4 31C16.6 11 47.4 11 42.6 31C42.4 24.6 38.4 20 32 17.4C25.6 20 21.6 24.6 21.4 31Z" fill="#ffffff" />
  </>
);

/** Retrato en medallón. `white` solo cambia a Gandalf, que desde Fangorn viste de blanco. */
export function Portrait({ who, white: late = false, size = 40 }: { who: CastId; white?: boolean; size?: number }) {
  const clip = useId();
  const white = late && who === 'gandalf';
  const { ground, far, art } = ART[who];
  return (
    <svg className="portrait" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <clipPath id={clip}>
        <circle cx={32} cy={32} r={32} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width={64} height={64} fill={white ? '#a9c3c6' : ground} />
        <path d="M0 47C12 38 24 45 36 41S56 36 64 42V64H0Z" fill={white ? '#8fafb3' : far} />
        {white ? GANDALF_WHITE : art}
      </g>
    </svg>
  );
}
