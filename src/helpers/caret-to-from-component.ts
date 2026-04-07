import { allComponents, Component } from "./types.js";

/**
 * @return The label text of the button to be selected
 */
export function parseCurrentComponentFromCaretPosition(
    position: number,
    content: string,
): Component | undefined {
    // get component index from the position and string
    // counts how many spaces appear before the current position
    const componentIndex = content
        .slice(0, position)
        .match(/ +/g)?.length ?? 0;

    // get label name from component index
    const component = allComponents[componentIndex];
    // console.debug('component:', component, componentIndex);

    return component;
}

/**
 * @param component The label text of the button selected
 * @param content The current content of the text field.
 * @return The new position of the caret.
 */
export function computeNewCaretPositionFromComponent(
    component: Component,
    content: string,
): { start: number, end: number } {
    const index = allComponents.findIndex(c => c == component);

    const matches = Array.from(content.matchAll(/ /g), (m) => m);
    const prevMatch = matches.at(index - 1);
    return {
        start: prevMatch && index > 0 // index being above 0 logically guarantees that prevMatch exists
            ? prevMatch.index + prevMatch.length
            : 0,
        end: matches.at(index)?.index ?? content.length,
    };
}
