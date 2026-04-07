// MARK: Component

/** Component of a crontab string. */
export type Component = 'minute'
    | 'hour'
    | 'day'
    | 'month'
    | 'weekday';

/** Ordered list of all component names to be added to the interface. */
export const allComponents: Component[] = [
    'minute',
    'hour',
    'day',
    'month',
    'weekday',
];

// MARK: Options

export type SharedOptions = '*'
    | ','
    | '-'
    | '/';

/** Mapping of all helper text shared between all comoonents to be added to the interface. */
export const allSharedOptionDescs = {
    "*": "any value",
    ",": "value list separator",
    "-": "range of values",
    "/": "step values",
};

/** Mapping of all component helper text to be added to the interface. */
export const allComponentOptionDescs = {
    "general": {
        "@yearly": "(non-standard)",
        "@annually": "(non-standard)",
        "@monthly": "(non-standard)",
        "@weekly": "(non-standard)",
        "@daily": "(non-standard)",
        "@hourly": "(non-standard)",
        "@reboot": "(non-standard)",
    },
    "minute": {
        "0-59": "allowed values",
    },
    "hour": {
        "0-23": "allowed values",
    },
    "day": {
        "1-31": "allowed values",
    },
    "month": {
        "1-12": "allowed values",
        "JAN-DEC": "alternative single values",
    },
    "weekday": {
        "0-6": "allowed values",
        "SUN-SAT": "alternative single values",
        "7": "sunday (non-standard)",
    }
};
