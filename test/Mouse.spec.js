/* eslint-env es6 */
"use strict";

const Matter = require("../src/module/main");

describe("MouseConstraint input", () => {
    const createScene = () => {
        global.document = { documentElement: {} };
        global.window = { pageXOffset: 0, pageYOffset: 0 };
        const listeners = {};
        const element = {
            clientWidth: 100,
            clientHeight: 100,
            getAttribute: () => null,
            getBoundingClientRect: () => ({ left: 0, top: 0 }),
            addEventListener: (name, handler) => { listeners[name] = handler; }
        };
        const dispatch = (name, fields) => listeners[name]({ pageX: 50, pageY: 50, ...fields });
        const mouse = Matter.Mouse.create(element);
        const engine = Matter.Engine.create({ gravity: { x: 0, y: 0 } });
        const body = Matter.Bodies.rectangle(50, 50, 20, 20);
        const constraint = Matter.MouseConstraint.create(engine, { mouse });
        Matter.Composite.add(engine.world, [body, constraint]);
        return { dispatch, mouse, engine, body, constraint };
    };

    afterEach(() => {
        delete global.document;
        delete global.window;
    });

    test.each([0, 2])("released outside canvas with buttons=%i does not drag on re-entry", buttons => {
        const { dispatch, mouse, engine, body, constraint } = createScene();
        const enddrag = jest.fn();
        Matter.Events.on(constraint, "enddrag", enddrag);

        dispatch("mousedown", { button: 0, buttons: 1 });
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBe(body);

        dispatch("mousemove", { buttons: 1 });
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBe(body);

        // No mouseup reaches this element while the pointer is outside.
        dispatch("mousemove", { buttons });
        expect(mouse.button).toBe(-1);
        expect(mouse.sourceEvents.mouseup).toBeNull();
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBeNull();
        expect(enddrag).toHaveBeenCalledTimes(1);

        dispatch("mousemove", { buttons });
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBeNull();
        expect(enddrag).toHaveBeenCalledTimes(1);

        dispatch("mousedown", { button: 0, buttons: 1 });
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBe(body);
        dispatch("mouseup", { button: 0, buttons: 0 });
        Matter.Engine.update(engine, 16);
        expect(constraint.body).toBeNull();
    });
});
