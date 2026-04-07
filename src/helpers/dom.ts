export function createElement<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    classNames: string|string[],
    content?: string,
): HTMLElementTagNameMap[K] {
    const e = window.document.createElement(tag);

    const classList = typeof classNames == 'string'
        ? [classNames]
        : classNames;
    e.classList.add(...classNames);

    if (content !== undefined) {
        e.textContent = content;
    }

    return e;
}
