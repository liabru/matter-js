"use strict";

const Matter = require("../src/module/main");
const Composite = Matter.Composite;

test("remove clears the direct child's parent", () => {
    const parent = Composite.create(), child = Composite.create();
    Composite.add(parent, child);
    expect(child.parent).toBe(parent);
    expect(Composite.remove(parent, child)).toBe(parent);
    expect(Composite.allComposites(parent)).toEqual([]);
    expect(child.parent).toBeNull();
});

test("deep remove clears only the removed child's parent", () => {
    const parent = Composite.create(), child = Composite.create(), grandchild = Composite.create();
    Composite.add(parent, child);
    Composite.add(child, grandchild);
    expect(Composite.remove(parent, grandchild, true)).toBe(parent);
    expect(Composite.allComposites(parent)).toEqual([child]);
    expect(grandchild.parent).toBeNull();
    expect(child.parent).toBe(parent);
});

test.each([false, true])("clear with deep=%s preserves expected nested membership and parent pointers", deep => {
    const parent = Composite.create(), child = Composite.create(), grandchild = Composite.create();
    Composite.add(parent, child);
    Composite.add(child, grandchild);
    expect(Composite.clear(parent, false, deep)).toBe(parent);
    expect(child.parent).toBeNull();
    expect(Composite.allComposites(parent)).toEqual([]);
    expect(grandchild.parent).toBe(deep ? null : child);
    expect(Composite.allComposites(child)).toEqual(deep ? [] : [grandchild]);
});

test("move removes the old parent and sets the new parent", () => {
    const parent = Composite.create(), child = Composite.create(), other = Composite.create();
    Composite.add(parent, child);
    Composite.move(parent, [child], other);
    expect(child.parent).toBe(other);
    expect(Composite.allComposites(parent)).toEqual([]);
    expect(Composite.allComposites(other)).toEqual([child]);
});

test("changes to a detached child do not modify its former parent", () => {
    const parent = Composite.create(), child = Composite.create(), grandchild = Composite.create();
    Composite.add(parent, child);
    Composite.remove(parent, child);
    Composite.setModified(parent, false, false, true);
    Composite.add(child, grandchild);
    expect(parent.isModified).toBe(false);
    expect(child.isModified).toBe(true);
});

test.each([false, true])("clear with keepStatic and deep=%s preserves existing body semantics", deep => {
    const parent = Composite.create(), child = Composite.create();
    const sta = Matter.Bodies.rectangle(0, 0, 10, 10, { isStatic: true });
    const dyn = Matter.Bodies.rectangle(0, 0, 10, 10);
    const childStatic = Matter.Bodies.rectangle(0, 0, 10, 10, { isStatic: true });
    const childDynamic = Matter.Bodies.rectangle(0, 0, 10, 10);
    Composite.add(parent, [sta, dyn, child]);
    Composite.add(child, [childStatic, childDynamic]);
    expect(Composite.clear(parent, true, deep)).toBe(parent);
    expect(parent.bodies).toEqual([sta]);
    expect(child.parent).toBeNull();
    expect(child.bodies).toEqual(deep ? [childStatic] : [childStatic, childDynamic]);
});
