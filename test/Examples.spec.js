/* eslint-env es6 */
"use strict";

jest.setTimeout(2 * 60 * 1000);

const fs = require('fs');

const {
    requireUncached,
    comparisonReport, 
    logReport, 
    toMatchExtrinsics, 
    toMatchIntrinsics,
    getArg,
    prepareGlobals
} = require('./TestTools');

const Example = requireUncached('../examples/index');
const MatterBuild = requireUncached('../build/matter');
const { versionSatisfies } = requireUncached('../src/core/Plugin');
const Worker = require('jest-worker').Worker;

const testComparison = getArg('compare', null) === 'true';
const saveComparison = getArg('save', null) === 'true';
const specificExamples = getArg('examples', null, (val) => val.split(','));
const repeats = getArg('repeats', 1, parseFloat);
const updates = getArg('updates', 150, parseFloat);
const benchmark = getArg('benchmark', null) === 'true';

const excludeExamples = ['svg', 'terrain'];
const excludeJitter = ['stack', 'circleStack', 'restitution', 'staticFriction', 'friction', 'newtonsCradle', 'catapult'];

const examples = (specificExamples || Object.keys(Example)).filter(key => {
    const excluded = excludeExamples.includes(key);
    const buildVersion = MatterBuild.version;
    const exampleFor = Example[key].for;
    const supported = versionSatisfies(buildVersion, exampleFor);
    return !excluded && supported;
});

const captureExamples = async useDev => {
    const worker = new Worker(require.resolve('./ExampleWorker'), {
        enableWorkerThreads: true,
        numWorkers: benchmark ? 1 : undefined
    });

    const completeRuns = await Promise.all(examples.map(name => worker.runExample({
        name,
        useDev,
        updates: updates,
        repeats: benchmark ? Math.max(repeats, 3) : repeats,
        stableSort: false,
        jitter: excludeJitter.includes(name) ? 0 : 1e-10
    })));

    await worker.end();

    const capture = {};

    for (const completeRun of completeRuns) {
        capture[completeRun.name] = completeRun;
    }

    return capture;
};

const capturesDev = captureExamples(true);
const capturesBuild = captureExamples(false);

afterAll(async () => {
    // Report experimental capture comparison.
    const dev = await capturesDev;
    const build = await capturesBuild;

    const buildSize = fs.statSync('./build/matter.min.js').size;
    const devSize = fs.statSync('./build/matter.dev.min.js').size;

    console.log(
        'Examples ran against previous release and current build\n\n'
        + logReport(build, `release`) + '\n'
        + logReport(dev, `current`) + '\n'
        + comparisonReport(dev, build, devSize, buildSize, MatterBuild.version, saveComparison, benchmark)
    );
});

describe(`Integration checks (${examples.length})`, () => {
    test(`Examples run without throwing`, async () => {
        const dev = await capturesDev;
        const build = await capturesBuild;
        expect(Object.keys(dev)).toEqual(examples);
        expect(Object.keys(build)).toEqual(examples);
    });
});

describe('Chamfered rectangles', () => {
    const Bodies = require('../src/factory/Bodies');
    const Collision = require('../src/collision/Collision');

    test('Straight edges stay level at low, automatic and explicit quality', () => {
        for (const [quality, count] of [[1, 2], [-1, 3], [4, 4]]) {
            const body = Bodies.rectangle(0, 0, 100, 40, { chamfer: { radius: 5, quality } });
            const vertices = body.vertices;
            expect(vertices).toHaveLength(4 * count);

            for (let i = 0; i < 4; i++) {
                const start = vertices[(i + 1) * count - 1];
                const end = vertices[((i + 1) * count) % vertices.length];
                const axis = i % 2 === 0 ? 'y' : 'x';
                expect(start[axis]).toBeCloseTo(end[axis], 10);
            }
        }
    });

    test('Meeting chamfers retain distinct vertices and valid collision axes', () => {
        const body = Bodies.rectangle(0, 0, 80, 40, { chamfer: { radius: 20, quality: 4 } });
        const box = Bodies.rectangle(0, 0, 10, 10);
        expect(body.vertices).toHaveLength(16);
        expect(Collision.collides(body, box)).not.toBeNull();
        for (const axis of body.axes) {
            expect(axis.x * axis.x + axis.y * axis.y).toBeCloseTo(1, 10);
        }
    });
});

// Experimental regression comparison checks.
if (testComparison) {
    describe(`Regression checks (${examples.length})`, () => {
        expect.extend(toMatchExtrinsics);
        expect.extend(toMatchIntrinsics);

        test(`Examples match intrinsic properties with release build`, async () => {
            const dev = await capturesDev;
            const build = await capturesBuild;
            // compare mass, inertia, friction etc.
            expect(dev).toMatchIntrinsics(build);
        });

        test(`Examples match extrinsic positions and velocities with release build`, async () => {
            const dev = await capturesDev;
            const build = await capturesBuild;
            // compare position, linear and angular velocity
            expect(dev).toMatchExtrinsics(build);
        });
    });
}