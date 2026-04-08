import { createElement } from "./helpers/dom.js";

import { computeNewCaretPositionFromComponent, parseCurrentComponentFromCaretPosition } from "./helpers/caret-to-from-component.js";
import { allComponentOptionDescs, allComponents, allSharedOptionDescs, Component } from "./helpers/types.js";

class CrontabEditor {
    private static textFieldEditorIDAttributeName = 'crontab-editor-id';

    private id: string;

    // Externally-managed elements
    private textField: HTMLInputElement;
    private wrapperDiv: HTMLDivElement;

    // State
    private currentComponent: Component | null;
    private currentlyActiveButton: Element | null;

    // Internally-managed elements
    private helperPopover: HTMLDivElement;
    private readableTextSpan: HTMLSpanElement;
    private componentsWrapper: HTMLDivElement;
    private componentButtonsSpan: HTMLSpanElement;
    private componentOptionsTable: HTMLTableElement;

    constructor(
        textField: HTMLInputElement,
        wrapperDiv: HTMLDivElement,
    ) {
        this.id = crypto.randomUUID();

        // Check for textField's associated editor ID
        if (CrontabEditor.validateTextField(textField, this.id)) {
            // Store `textField`
            this.textField = textField;
            // Set `this.textField`'s editor ID attribute to tie the text field element to this instance of `CrontabEditor`
            this.textField.setAttribute(CrontabEditor.textFieldEditorIDAttributeName, this.id);
        } else {
            console.debug('Validation failed.')
            return;
        }

        this.wrapperDiv = wrapperDiv;
        this.currentComponent = null;
        this.currentlyActiveButton = null;

        this.prepTextEditor();
        this.build();
    }

    // MARK: Accessors

    get value(): string {
        return this.textField.value;
    }

    private get showingPopover(): boolean {
        return this.helperPopover.classList.contains('open');
    }

    // MARK: Open/Close Functions

    open() {
        this.helperPopover.classList.add('open');
        if (document.activeElement != this.textField) {
            this.textField.focus();
        }
    }

    close() {
        this.helperPopover.classList.remove('open');
        this.textField.blur();
    }

    /**
     * @returns If `true`, clear to continue set-up. If `false`, set-up should be skipped.
     */
    private static validateTextField(textField: HTMLInputElement, editorID: string): boolean {
        // Check textEditor type
        if (textField.getAttribute('type') != 'text') {
            console.warn(
                'Specified `<input>` element is not a `text` type of input. Skipping set-up.',
            );
            return false;
        }

        // Check for editor ID
        const existingTextFieldEditorID = textField.getAttribute(CrontabEditor.textFieldEditorIDAttributeName);
        if (existingTextFieldEditorID) {
            if (existingTextFieldEditorID == editorID) {
                console.warn(
                    'Specified `<input>` element is already tied to this `CrontabEditor` instance. Skipping set-up.',
                );
            } else {
                console.warn(
                    'Specified `<input>` element is already tied to a different `CrontabEditor` instance. Skipping set-up.',
                    existingTextFieldEditorID,
                );
            }
            return false;
        } else {
            return true;
        }
    }

    /**
     * Prepare `this.textField`, as well as set up other event listeners.
     */
    private prepTextEditor() {
        if (!this.textField.hasAttribute('title')) {
            this.textField.setAttribute('title', 'Crontab editor');
        }

        // Add `crontab-editor` class to textEditor for internal styling
        this.textField.classList.add('crontab-editor');

        // TODO: figure out why this pattern has an error
        this.textField.setAttribute(
            'pattern',
            "((((\d+,)+\d+|(\d+(\/|\-|#)\d+)|\d+L?|\*(\/\d+)?|L(\-\d+)?|\?|[A-Z]{3}(\-[A-Z]{3})?) ?){5,7})|(@(annually|yearly|monthly|weekly|daily|hourly|reboot))|(@every (\d+(ns|us|µs|ms|s|m|h))+)",
        );

        // Open the helper when the text field becomes focused
        this.textField.addEventListener('focus', (ev) => {
            this.open();
            // Use `textFieldSelectionChangeEvent()` as a means to automatically update the current component in the popover
            this.textFieldSelectionChangeEvent(ev);
        });

        // Add click event listener to the window to close the popover
        // if clicked anywhere that isn't the popover or the text field
        window.addEventListener('click', (ev) => {
            const target = ev.target as HTMLElement | null;
            if (this.wrapperDiv?.contains(target)) {
                this.textField.focus();
                return;
            }

            if (!this.wrapperDiv.contains(target) && target != this.textField) {
                this.close();
            }
        });

        // Listen for "escape" keydown to close the popover
        this.textField.addEventListener('keydown', (ev) => {
            if (this.showingPopover
                && /^esc(ape)?$/.test(ev.key.toLowerCase())) {
                this.close();
            }
        });

        // Reacting to input changes (content or selection changes)
        this.textField.addEventListener('input', (ev) => {
            this.textFieldInputEvent(ev);
        });
        this.textField.addEventListener('selectionchange', (ev) => {
            const target = ev.target as HTMLInputElement;
            // Only call function if text isn't actually selected
            if (target.selectionStart == target.selectionEnd) {
                this.textFieldSelectionChangeEvent(ev);
            }
        });
    }

    /** Build the helper popover. */
    private build() {
        const fragment = document.createDocumentFragment();

        // Create bones
        this.helperPopover = createElement(
            'div',
            'crontab-helper',
        );

        this.readableTextSpan = createElement(
            'span',
            'human-readable',
            'Human Readable',
        );
        this.helperPopover.append(this.readableTextSpan);

        this.componentsWrapper = createElement(
            'div',
            'crontab-components',
        );

        this.componentButtonsSpan = createElement(
            'span',
            'component-buttons',
        );
        this.componentsWrapper.append(this.componentButtonsSpan);

        this.componentOptionsTable = createElement(
            'table',
            'component-options',
        );
        this.componentsWrapper.append(this.componentOptionsTable);

        this.helperPopover.append(this.componentsWrapper);

        // Procedurally create content

        // Generate buttons for each component
        allComponents.forEach(c => {
            const btn = document.createElement('span');
            btn.classList.add('component');
            btn.setAttribute('key', c);
            btn.textContent = c;
            btn.addEventListener('mouseup', (event) => {
                this.componentButtonClicked(c, event.target as Element);
            });
            this.componentButtonsSpan.append(btn);
        });

        function createTBody(label: string, rows: Record<string, string>) {
            const tbody = document.createElement('tbody');
            tbody.classList.add(`${label}-options`);

            for (const [token, desc] of Object.entries(rows)) {
                const tr = document.createElement('tr');

                const th = document.createElement('th');
                th.textContent = token;
                const td = document.createElement('td');
                td.textContent = desc;

                tr.append(th, td);
                tbody.append(tr);
            }

            return tbody;
        }

        const optionHeaders: (Component | 'general')[] = ['general', ...allComponents];
        const sharedOptionsTBody = createTBody('shared', allSharedOptionDescs);
        this.componentOptionsTable.append(sharedOptionsTBody);

        optionHeaders.forEach(header => {
            const specifics = allComponentOptionDescs[header];
            const tbody = createTBody(header, specifics);
            this.componentOptionsTable.append(tbody);
        });

        fragment.append(this.helperPopover);
        this.wrapperDiv.append(fragment);
    }

    // MARK: Helper Popover Events

    private componentButtonClicked(
        componentName: Component,
        buttonClicked: Element,
    ) {
        if (componentName == this.currentComponent) {
            return;
        }

        // Update selected component
        this.updateSelectedComponent(componentName, buttonClicked);

        // Update cursor caret in text field
        const newCaretPosition = computeNewCaretPositionFromComponent(
            componentName,
            this.textField.value,
        );

        this.textField.selectionStart = newCaretPosition.start;
        this.textField.selectionEnd = newCaretPosition.end;
    }

    private updateSelectedComponent(
        componentName: Component,
        buttonClicked: Element,
    ) {
        if (!buttonClicked) {
            console.warn('`button` is null.');
            return;
        }

        if (componentName == this.currentComponent) {
            return;
        }

        // Update active button
        this.currentlyActiveButton?.classList.remove('active');
        buttonClicked.classList.add('active');

        // Show/Hide table sections
        const tbodyClassNameToHide = `${this.currentComponent ?? 'general'}-options`;
        const tbodyClassNameToShow = `${componentName}-options`;
        const tbodyToHide = this.componentOptionsTable.querySelector(`.${tbodyClassNameToHide}.active`);
        tbodyToHide?.classList.remove('active');
        const tbodyToShow = this.componentOptionsTable.querySelector(`.${tbodyClassNameToShow}`);
        tbodyToShow?.classList.add('active');

        this.currentComponent = componentName;
        this.currentlyActiveButton = buttonClicked;
    }

    // MARK: Text Field Events

    private textFieldInputEvent(event: InputEvent) {
        if (event.target != this.textField) {
            return;
        }

        console.info('input change:', (event.target as HTMLInputElement | null)?.value);
    }

    private textFieldSelectionChangeEvent(event: Event) {
        if (event.target != this.textField
            || !this.textField.selectionStart) {
            return;
        }

        const componentName = parseCurrentComponentFromCaretPosition(
            this.textField.selectionStart,
            this.textField.value,
        );

        if (!componentName || componentName == this.currentComponent) {
            return;
        }

        const matchingComponentButton = this.componentButtonsSpan.querySelector(`.component[key="${componentName}"]`);

        if (matchingComponentButton) {
            this.updateSelectedComponent(
                componentName,
                matchingComponentButton,
            );
        }
    }
}

export default CrontabEditor;
