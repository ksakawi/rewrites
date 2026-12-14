function simplify(dimensions: string[]): boolean {
    let neg = false

    while (true) {
        let changed = false

        for (let i = 0; i < dimensions.length - 1; i++) {
            if (dimensions[i] == dimensions[i + 1]) {
                dimensions.splice(i, 2)
                changed = true
                i -= 2
            }

            if (dimensions[i]! > dimensions[i + 1]!) {
                ;[dimensions[i], dimensions[i + 1]] = [dimensions[i + 1]!, dimensions[i]!]
                neg = !neg
                changed = true
            }
        }

        if (!changed) break
    }

    return neg
}

const NAMED: Record<string, string> = {
    __proto__: null!,
    "": "1",
    xy: "k",
    yz: "j",
    xz: "-i",
    xyz: "q",
}

function prod(a: string, b: string): string {
    const r = [...a, ...b]
    const neg = simplify(r)
    const textRaw = r.join("")
    const text = textRaw in NAMED ? NAMED[textRaw]! : textRaw
    if (text.startsWith("-") && neg) return text.slice(1)
    return (neg ? "-" : "") + text
}

const SOURCE = ["", "x", "y", "z", "xy", "yz", "zx", "xyz"]

for (const l of SOURCE) {
    for (const r of SOURCE) {
        const lr = prod(l, r)
        console.write(lr + "\t")
    }
    console.log()
}
