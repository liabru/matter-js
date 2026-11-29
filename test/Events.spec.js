const Events = require('../src/core/Events');
const Bodies = require('../src/factory/Bodies');

describe('Events.off before the first subscription', () => {
    test.each([undefined, null])('ignores named cleanup when events is %s', events => {
        const object = { events };
        const callback = jest.fn();

        expect(() => Events.off(object, 'update')).not.toThrow();
        expect(() => Events.off(object, 'update', callback)).not.toThrow();
        expect(() => Events.off(object, callback)).not.toThrow();

        Events.on(object, 'update', callback);
        Events.trigger(object, 'update');
        expect(callback).toHaveBeenCalledTimes(1);
    });

    test('allows cleanup on a newly created body', () => {
        const body = Bodies.rectangle(0, 0, 40, 40);

        expect(body.events).toBeNull();
        expect(() => Events.off(body, 'sleepStart sleepEnd')).not.toThrow();
        expect(() => Events.off(body, jest.fn())).not.toThrow();
    });

    test('keeps unrelated subscriptions when removing a callback', () => {
        const object = {};
        const removed = jest.fn();
        const retained = jest.fn();

        Events.on(object, 'update other', removed);
        Events.on(object, 'update', retained);
        Events.off(object, removed);
        Events.trigger(object, 'update other');

        expect(removed).not.toHaveBeenCalled();
        expect(retained).toHaveBeenCalledTimes(1);
    });
});
