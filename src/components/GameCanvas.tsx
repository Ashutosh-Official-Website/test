import * as React from 'react';
import { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import { LevelData } from '../types';

interface GameCanvasProps {
    levelData: LevelData | null;
    onScore: (points: number) => void;
    onShot: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ levelData, onScore, onShot }) => {
    const sceneRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<Matter.Engine | null>(null);
    const renderRef = useRef<Matter.Render | null>(null);
    const runnerRef = useRef<Matter.Runner | null>(null);

    // References for game entities to manage state
    const birdRef = useRef<Matter.Body | null>(null);
    const slingRef = useRef<Matter.Constraint | null>(null);

    // Callback refs
    const onScoreRef = useRef(onScore);
    const onShotRef = useRef(onShot);

    useEffect(() => {
        onScoreRef.current = onScore;
        onShotRef.current = onShot;
    }, [onScore, onShot]);

    useEffect(() => {
        if (!sceneRef.current) return;

        const Engine = Matter.Engine;
        const Render = Matter.Render;
        const Runner = Matter.Runner;
        const Mouse = Matter.Mouse;

        // Create engine
        const engine = Engine.create();
        engineRef.current = engine;

        // Create renderer
        const render = Render.create({
            element: sceneRef.current,
            engine: engine,
            options: {
                width: sceneRef.current.clientWidth,
                height: sceneRef.current.clientHeight,
                wireframes: false,
                background: 'transparent',
                pixelRatio: window.devicePixelRatio,
            },
        });
        renderRef.current = render;

        // Mouse interaction
        const mouse = Mouse.create(render.canvas);
        render.mouse = mouse;

        // Run
        Render.run(render);
        const runner = Runner.create();
        runnerRef.current = runner;
        Runner.run(runner, engine);

        // Initial Event Setup
        // We strictly use onScoreRef.current inside here

        return () => {
            Render.stop(render);
            Runner.stop(runner);
            if (render.canvas) render.canvas.remove();
            Engine.clear(engine);
        };
    }, []);

    // Persistent Collision Event Listener
    useEffect(() => {
        if (!engineRef.current) return;
        const Events = Matter.Events;

        const handleCollision = (event: Matter.IEventCollision<Matter.Engine>) => {
            event.pairs.forEach((pair) => {
                const { bodyA, bodyB } = pair;
                const isEnemyA = bodyA.label === 'enemy';
                const isEnemyB = bodyB.label === 'enemy';

                if ((isEnemyA || isEnemyB) && (bodyA.speed > 3 || bodyB.speed > 3)) {
                    const enemy = isEnemyA ? bodyA : bodyB;
                    if (Matter.Composite.get(engineRef.current!.world, enemy.id, 'body')) {
                        Matter.Composite.remove(engineRef.current!.world, enemy);
                        onScoreRef.current(100);
                    }
                }
            });
        };

        Events.on(engineRef.current, 'collisionStart', handleCollision);
        return () => {
            if (engineRef.current) {
                Events.off(engineRef.current, 'collisionStart', handleCollision);
            }
        };
    }, []);

    // Level Loading and Reset
    useEffect(() => {
        if (!engineRef.current) return;
        const { world } = engineRef.current;
        const Bodies = Matter.Bodies;
        const Composite = Matter.Composite;
        const Constraint = Matter.Constraint;
        const MouseConstraint = Matter.MouseConstraint;

        // Clear world
        Composite.clear(world, false);

        // Re-add Ground
        const width = renderRef.current?.canvas.width || 800;
        const height = renderRef.current?.canvas.height || 600;

        const ground = Bodies.rectangle(width / 2, height, width, 60, {
            isStatic: true,
            render: { fillStyle: '#1e293b' },
            label: 'ground'
        });
        const wallLeft = Bodies.rectangle(0, height / 2, 20, height, { isStatic: true, render: { visible: false } });
        const wallRight = Bodies.rectangle(width, height / 2, 20, height, { isStatic: true, render: { visible: false } });
        Composite.add(world, [ground, wallLeft, wallRight]);

        // Setup Slingshot Position
        const slingX = 150;
        const slingY = height - 150;

        // Create Bird
        const bird = Bodies.circle(slingX, slingY, 20, {
            density: 0.004,
            restitution: 0.5,
            render: { fillStyle: '#ef4444' },
            label: 'bird'
        });
        birdRef.current = bird;

        // Create Elastic Constraint (The Sling)
        const sling = Constraint.create({
            pointA: { x: slingX, y: slingY },
            bodyB: bird,
            stiffness: 0.1,
            damping: 0.05,
            length: 2,
            render: { strokeStyle: '#cbd5e1', lineWidth: 3 }
        });
        slingRef.current = sling;

        // Initial Mouse Constraint
        const mouse = renderRef.current?.mouse;
        if (mouse) {
            const mouseConstraint = MouseConstraint.create(engineRef.current, {
                mouse: mouse,
                constraint: {
                    stiffness: 0.2,
                    render: { visible: false }
                }
            });

            // Handle Slingshot Release
            Matter.Events.on(mouseConstraint, 'enddrag', (e: any) => {
                if (e.body === birdRef.current) {
                    setTimeout(() => {
                        if (slingRef.current && engineRef.current) {
                            Composite.remove(engineRef.current.world, slingRef.current);
                            slingRef.current = null;
                            onShotRef.current();
                        }
                    }, 20);
                }
            });

            Composite.add(world, mouseConstraint);
        }

        Composite.add(world, [bird, sling]);

        // Load Level Entities
        if (levelData) {
            levelData.blocks.forEach(b => {
                const block = Bodies.rectangle(b.x, b.y, b.width, b.height, {
                    density: b.type === 'wood' ? 0.001 : b.type === 'stone' ? 0.005 : 0.002,
                    friction: 0.5,
                    restitution: 0.1,
                    render: {
                        fillStyle: b.type === 'wood' ? '#d97706' : b.type === 'stone' ? '#64748b' : '#38bdf8',
                        opacity: b.type === 'glass' ? 0.6 : 1
                    },
                    label: `block-${b.type}`
                });
                Composite.add(world, block);
            });

            levelData.enemies.forEach(e => {
                const enemy = Bodies.circle(e.x, e.y, e.radius, {
                    render: { fillStyle: '#22c55e' },
                    label: 'enemy'
                });
                Composite.add(world, enemy);
            });
        }

    }, [levelData, engineRef.current]);

    return (
        <div
            ref={sceneRef}
            className="w-full h-full bg-slate-900 shadow-inner"
            style={{ cursor: 'grab' }}
        />
    );
};

export default GameCanvas;
