/* eslint-env es6 */
"use strict";

const Matter = require("../src/module/main");

const physicalProperties = body => ["mass", "inertia", "density", "inverseMass", "inverseInertia", "friction", "restitution"]
    .map(key => body[key]);

const expectStatic = body => {
    expect(body.isStatic).toBe(true);
    expect(body.mass).toBe(Infinity);
    expect(body.inertia).toBe(Infinity);
    expect(body.inverseMass).toBe(0);
    expect(body.inverseInertia).toBe(0);
};

const expectFalls = body => {
    const engine = Matter.Engine.create();
    const y = body.position.y;
    Matter.Composite.add(engine.world, body);
    Matter.Engine.update(engine, 1000 / 60);
    expect(Number.isFinite(body.position.y)).toBe(true);
    expect(body.position.y).toBeGreaterThan(y);
};

test.each([{}, { mass: 42 }, { inertia: 200 }, { mass: 42, inertia: 200, friction: 0.35, restitution: 0.6 }])(
    "initially static body restores dynamic properties (%j)", options => {
        const dynamic = Matter.Bodies.rectangle(0, 0, 20, 30, options);
        const body = Matter.Bodies.rectangle(0, 0, 20, 30, { ...options, isStatic: true });
        expectStatic(body);

        Matter.Body.setStatic(body, true);
        Matter.Body.setStatic(body, false);
        expect(body.isStatic).toBe(false);
        expect(physicalProperties(body)).toEqual(physicalProperties(dynamic));
        expectFalls(body);
    }
);

test("dynamic body retains properties through repeated static toggles", () => {
    const body = Matter.Bodies.rectangle(0, 0, 20, 30, { friction: 0.35, restitution: 0.6 });
    const original = physicalProperties(body);
    Matter.Body.setStatic(body, true);
    Matter.Body.setStatic(body, true);
    Matter.Body.setStatic(body, false);
    expect(physicalProperties(body)).toEqual(original);
});

const compoundCases = [false, true].flatMap(explicit =>
    [false, true].flatMap(first =>
        [false, true].flatMap(second => [false, true].map(parent => [explicit, first, second, parent]))));

test.each(compoundCases)(
    "compound with explicit mass=%s, static first=%s second=%s parent=%s uses dynamic properties",
    (explicit, first, second, parent) => {
        const createCompound = (firstStatic, secondStatic, parentStatic) => Matter.Body.create({
            parts: [
                Matter.Bodies.rectangle(-20, 0, 20, 30, {
                    ...(explicit ? { mass: 42, inertia: 200, friction: 0.35, restitution: 0.6 } : {}),
                    isStatic: firstStatic
                }),
                Matter.Bodies.rectangle(20, 0, 30, 40, {
                    ...(explicit ? { mass: 12 } : {}),
                    isStatic: secondStatic
                })
            ],
            isStatic: parentStatic
        });
        const dynamic = createCompound(false, false, false);
        const body = createCompound(first, second, parent);

        if (parent) {
            body.parts.forEach(expectStatic);
            Matter.Body.setStatic(body, true);
            Matter.Body.setStatic(body, false);
        }

        expect(body.parts.every(part => !part.isStatic)).toBe(true);
        expect(body.parts.map(physicalProperties)).toEqual(dynamic.parts.map(physicalProperties));
        expect(body.position).toEqual(dynamic.position);

        Matter.Body.setStatic(body, true);
        Matter.Body.setStatic(body, false);
        expect(body.parts.map(physicalProperties)).toEqual(dynamic.parts.map(physicalProperties));
        expectFalls(body);
    }
);
