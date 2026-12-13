"use strict";

const { Bodies, Composite, Engine, Events } = require('../src/module/main');

function settledStack() {
    const engine = Engine.create({ enableSleeping: true });
    const floor = Bodies.rectangle(0, 70, 240, 20, { isStatic: true });
    const base = Bodies.rectangle(0, 40, 40, 40);
    const supports = Composite.create();
    const middle = Bodies.rectangle(0, 0, 40, 40);
    const top = Bodies.rectangle(0, -40, 40, 40);
    const other = Bodies.rectangle(80, 40, 40, 40);

    Composite.add(supports, base);
    Composite.add(engine.world, [floor, supports, middle, top, other]);

    for (let i = 0; i < 300; i++) {
        Engine.update(engine);
    }

    for (const body of [base, middle, top, other]) {
        expect(body.isSleeping).toBe(true);
    }

    return { engine, floor, supports, base, middle, top, other };
}

test('removing a sleeping support wakes the stack but not a neighbour on the same floor', () => {
    const { engine, supports, base, middle, top, other } = settledStack();
    const initialY = top.position.y;
    let wakes = 0;

    Events.on(top, 'sleepEnd', () => { wakes += 1; });
    Composite.remove(supports, base);
    Engine.update(engine);

    expect(middle.isSleeping).toBe(false);
    expect(top.isSleeping).toBe(false);
    expect(other.isSleeping).toBe(true);
    expect(wakes).toBe(1);

    Engine.update(engine);
    expect(top.position.y).toBeGreaterThan(initialY);
});

test('clearing a nested composite wakes the stack above it', () => {
    const { engine, supports, middle, top, other } = settledStack();

    Composite.clear(supports, false);
    Engine.update(engine);

    expect(middle.isSleeping).toBe(false);
    expect(top.isSleeping).toBe(false);
    expect(other.isSleeping).toBe(true);
});

test('moving a support between composites in the same world leaves the stack asleep', () => {
    const { engine, supports, base, middle, top } = settledStack();

    Composite.move(supports, base, engine.world);
    Engine.update(engine);

    expect(middle.isSleeping).toBe(true);
    expect(top.isSleeping).toBe(true);
});

test('replacing a static support wakes its contacts even when the body count stays the same', () => {
    const { engine, floor, top, other } = settledStack();

    Composite.remove(engine.world, floor);
    Composite.add(engine.world, Bodies.rectangle(0, 200, 240, 20, { isStatic: true }));
    Engine.update(engine);

    expect(top.isSleeping).toBe(false);
    expect(other.isSleeping).toBe(false);
});

test('removing a sensor does not wake sleeping bodies', () => {
    const { engine, other } = settledStack();
    const sensor = Bodies.rectangle(80, 40, 60, 60, { isSensor: true });

    Composite.add(engine.world, sensor);
    Engine.update(engine);
    expect(engine.pairs.list.some(pair => pair.isSensor)).toBe(true);

    Composite.remove(engine.world, sensor);
    Engine.update(engine);
    expect(other.isSleeping).toBe(true);
});
