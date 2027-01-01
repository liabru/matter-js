/* eslint-env es6 */
"use strict";

const Common = require('../src/core/Common');

describe('Common.extend', () => {
    afterEach(() => {
        delete Object.prototype.polluted;
    });

    test('does not pollute Object.prototype via __proto__', () => {
        Common.extend({}, JSON.parse('{"__proto__":{"polluted":true}}'));
        expect({}.polluted).toBeUndefined();
    });

    test('does not pollute Object.prototype via nested __proto__', () => {
        Common.extend({}, JSON.parse('{"a":{"__proto__":{"polluted":true}}}'));
        expect({}.polluted).toBeUndefined();
    });

    test('does not pollute Object.prototype via constructor.prototype', () => {
        Common.extend({ constructor: {} },
            JSON.parse('{"constructor":{"prototype":{"polluted":true}}}'));
        expect({}.polluted).toBeUndefined();
    });

    test('still extends plain objects deeply', () => {
        const result = Common.extend({ a: { b: 1 } }, { a: { c: 2 }, d: 3 });
        expect(result).toEqual({ a: { b: 1, c: 2 }, d: 3 });
    });
});
