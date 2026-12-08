/* Regression tests for Body.scale on compound bodies.
 *
 * Body.scale used to sum only each part's own inertia, dropping the
 * parallel axis term, so a compound body's inertia came out too small
 * after scaling (even a no-op scale of 1 corrupted it). The total must
 * match Body._totalProperties, which applies the parallel axis term
 * (see the fix for #1357 in the same function family).
 */
"use strict";

const Matter = require('../src/module/main');
const Bodies = Matter.Bodies;
const Body = Matter.Body;

describe('Body.scale', () => {
    test('compound body inertia matches _totalProperties after scaling', () => {
        const partA = Bodies.rectangle(0, -40, 40, 40);
        const partB = Bodies.rectangle(0, 40, 40, 40);
        const body = Body.create({ parts: [partA, partB] });

        Body.scale(body, 2, 2);

        const expected = Body._totalProperties(body);
        expect(body.inertia).toBeCloseTo(expected.inertia, 6);
        expect(body.mass).toBeCloseTo(expected.mass, 6);
        expect(body.area).toBeCloseTo(expected.area, 6);
        expect(body.position.x).toBeCloseTo(expected.centre.x, 6);
        expect(body.position.y).toBeCloseTo(expected.centre.y, 6);
    });

    test('compound body inertia is unchanged by a no-op scale', () => {
        const partA = Bodies.rectangle(0, -40, 40, 40);
        const partB = Bodies.rectangle(0, 40, 40, 40);
        const body = Body.create({ parts: [partA, partB] });
        const before = body.inertia;

        Body.scale(body, 1, 1);

        expect(body.inertia).toBeCloseTo(before, 6);
    });

    test('compound body inertia matches reference for non-uniform scale about a point', () => {
        const partA = Bodies.rectangle(-60, 0, 30, 30);
        const partB = Bodies.circle(50, 30, 20);
        const partC = Bodies.rectangle(10, -50, 60, 20);
        const body = Body.create({ parts: [partA, partB, partC] });

        Body.scale(body, 0.5, 2, { x: 10, y: -20 });

        const expected = Body._totalProperties(body);
        expect(body.inertia).toBeCloseTo(expected.inertia, 6);
    });

    test('single body scale is unaffected', () => {
        const body = Bodies.rectangle(0, 0, 40, 40);

        Body.scale(body, 2, 2);

        const expected = Body._totalProperties(body);
        expect(body.inertia).toBeCloseTo(expected.inertia, 6);
    });
});
