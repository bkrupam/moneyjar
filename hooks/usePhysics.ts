import { useEffect, useRef, useCallback } from 'react';
import Matter from 'matter-js';

const { Engine, World, Bodies, Body, Runner } = Matter;

export interface CoinBody {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
}

interface Options {
  width: number;
  height: number;
  coinWidth: number;
  coinHeight: number;
  onUpdate: (coins: CoinBody[]) => void;
  panelHeight: number; // height of the slide-to-collect panel (the "door")
}

export function usePhysics({ width, height, coinWidth, coinHeight, onUpdate, panelHeight }: Options) {
  const engineRef = useRef<Matter.Engine | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const coinsRef = useRef<Matter.Body[]>([]);
  const frameRef = useRef<number>(0);
  const floorRef = useRef<Matter.Body | null>(null);

  // Track how far the door/panel is slid open (0 = closed, 1 = fully open)
  const doorOpenRef = useRef(0);
  // Store panelHeight in a ref so the animation loop can read the latest value
  const panelHeightRef = useRef(panelHeight);
  useEffect(() => { panelHeightRef.current = panelHeight; }, [panelHeight]);

  useEffect(() => {
    if (width === 0 || height === 0) return;

    const engine = Engine.create({ gravity: { x: 0, y: 1.5 } });
    engineRef.current = engine;

    const wallOpts = { isStatic: true, friction: 0.3, restitution: 0.3 };
    const thickness = 50;

    // The floor = the "door". It sits at the TOP of the panel.
    // When the panel is present, the floor Y = height - panelHeight
    // The floor is screen-width wide and slides to the right when the user drags.
    const floorY = height - (panelHeightRef.current || 80);
    const floor = Bodies.rectangle(
      width / 2,                  // centered horizontally
      floorY + thickness / 2,    // top of the floor aligns with top of panel
      width,                     // exactly screen width
      thickness,
      wallOpts,
    );
    floorRef.current = floor;

    // Left wall — extends from top to floor level only
    const wallHeight = floorY;
    const leftWall = Bodies.rectangle(
      -thickness / 2, wallHeight / 2,
      thickness, wallHeight,
      wallOpts,
    );
    // Right wall — same
    const rightWall = Bodies.rectangle(
      width + thickness / 2, wallHeight / 2,
      thickness, wallHeight,
      wallOpts,
    );

    World.add(engine.world, [floor, leftWall, rightWall]);

    const runner = Runner.create();
    runnerRef.current = runner;
    Runner.run(runner, engine);

    const loop = () => {
      const ph = panelHeightRef.current || 80;
      const floorTopY = height - ph + thickness / 2;
      const openRatio = doorOpenRef.current;

      if (floorRef.current) {
        // Slide the floor to the right proportional to how far the panel is dragged.
        // At ratio 1, the floor is entirely off-screen to the right.
        const floorX = width / 2 + openRatio * (width + 100);
        Body.setPosition(floorRef.current, {
          x: floorX,
          y: floorTopY,
        });
      }

      const bodies = coinsRef.current;

      // Remove coins that have fallen well below the screen
      const toRemove: Matter.Body[] = [];
      const alive: Matter.Body[] = [];
      for (const b of bodies) {
        if (b.position.y > height + 400) {
          toRemove.push(b);
        } else {
          alive.push(b);
        }
      }
      if (toRemove.length > 0) {
        toRemove.forEach(b => World.remove(engine.world, b));
        coinsRef.current = alive;
      }

      const snapshot: CoinBody[] = alive.map(b => ({
        id: b.id,
        x: b.position.x,
        y: b.position.y,
        width: coinWidth,
        height: coinHeight,
        angle: b.angle,
      }));
      onUpdate(snapshot);
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameRef.current);
      Runner.stop(runner);
      World.clear(engine.world, false);
      Engine.clear(engine);
      engineRef.current = null;
      floorRef.current = null;
      coinsRef.current = [];
    };
  }, [width, height]);

  const dropCountRef = useRef(0);

  const addCoin = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;

    // Create a perfect grid of columns
    const cols = Math.max(1, Math.floor(width / coinWidth));
    const col = dropCountRef.current % cols;
    
    // Center the grid on the screen
    const totalGridWidth = cols * coinWidth;
    const offsetX = (width - totalGridWidth) / 2;
    const x = offsetX + (col * coinWidth) + (coinWidth / 2);
    
    dropCountRef.current += 1;

    const coin = Bodies.rectangle(
      x,
      -coinHeight - (Math.floor(dropCountRef.current / cols) * 2), // Stagger drops slightly vertically if they fall together
      coinWidth,
      coinHeight,
      { 
        restitution: 0.0, 
        friction: 1.0, 
        frictionAir: 0.04, 
        density: 0.01,
        inertia: Infinity, // Prevent rotation completely
      },
    );
    World.add(engine.world, coin);
    coinsRef.current.push(coin);
  }, [width, coinWidth, coinHeight]);

  const setGravity = useCallback((gx: number, gy: number) => {
    if (engineRef.current) {
      engineRef.current.gravity.x = gx;
      engineRef.current.gravity.y = gy;
    }
  }, []);

  const clearCoins = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    coinsRef.current.forEach(b => World.remove(engine.world, b));
    coinsRef.current = [];
    dropCountRef.current = 0;
    onUpdate([]);
  }, []);

  // Set how far the door is open (0 = closed, 1 = fully open)
  const setDoorOpen = useCallback((ratio: number) => {
    doorOpenRef.current = Math.max(0, Math.min(1, ratio));
  }, []);

  return { addCoin, setGravity, clearCoins, setDoorOpen };
}
