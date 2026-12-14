export function powerSet<T>(source: T[]): T[][] {
    if (source.length == 0) return [[]]

    const head = source[0]!
    const tail = powerSet(source.slice(1))

    return [...tail, ...tail.map((entry) => [head, ...entry])]
}
